import { describe, expect, it } from 'vitest'
import {
  estadoKpi,
  leerPesos,
  matrizIngresos,
  parametrosDeAnio,
  resumenAnio,
  type DatosKpi,
  type ParametrosAnio,
} from './kpis'

// Cifras inventadas: el repositorio es público.
const parametros: ParametrosAnio = {
  anio: 2030,
  unidades: 11,
  habitaciones_ocupadas: 4,
  estadias: 2,
  renovaciones: 3,
  porcentaje_admin: 10,
  varios_es_operativo: false,
  cierre_ingreso_total: null,
  cierre_pagos_operativos: null,
  cierre_meses_ocupados: null,
  nota: null,
}

const datos: DatosKpi = {
  proyecto: { inversion_inicial: 110_000_000, acumular_desde: 2029 },
  ingresos: [
    { habitacion: '101', mes: '2030-01', valor: 600_000, nota: null },
    { habitacion: '101', mes: '2030-02', valor: 400_000, nota: 'abono' },
  ],
  gastos: [
    { mes: '2030-01', categoria: 'agua', valor: 100_000, nota: null },
    { mes: '2030-01', categoria: 'varios', valor: 50_000, nota: 'administración' },
  ],
  comprobantes: [],
  parametros: [parametros],
}

describe('matrizIngresos', () => {
  it('el valor digitado manda sobre el comprobante, que sigue quedando marcado', () => {
    const [fila] = matrizIngresos(2030, datos.ingresos, [{ habitacion: '101', mes: '2030-01', valor: 999 }], ['101'])
    expect(fila.celdas[0]).toMatchObject({ valor: 600_000, origen: 'digitado', conComprobante: true })
  })

  it('sin valor digitado usa el comprobante y avisa si el acuerdo no tiene valor', () => {
    const [fila] = matrizIngresos(
      2030,
      [],
      [
        { habitacion: '101', mes: '2030-03', valor: 500_000 },
        { habitacion: '101', mes: '2030-04', valor: null },
      ],
      ['101'],
    )
    expect(fila.celdas[2]).toMatchObject({ valor: 500_000, origen: 'comprobante', faltaValor: false })
    expect(fila.celdas[3]).toMatchObject({ valor: 0, faltaValor: true })
    expect(fila.celdas[4]).toBeNull()
  })
})

describe('resumenAnio', () => {
  const r = resumenAnio(2030, datos)

  it('separa pagos operativos, administración e ingreso neto', () => {
    expect(r.ingresoTotal).toBe(1_000_000)
    expect(r.pagosRegistrados).toBe(150_000)
    expect(r.pagosOperativos).toBe(100_000)
    expect(r.administracion).toBe(90_000)
    expect(r.totalPagos).toBe(190_000)
    expect(r.ingresoNeto).toBe(810_000)
  })

  it('calcula los indicadores del año', () => {
    expect(r.kpis.TO).toBeCloseTo(2 / 132)
    expect(r.kpis.RDR).toBe(0.75)
    expect(r.kpis.ALOS).toBe(1)
    expect(r.kpis.IEO).toBeCloseTo(100_000 / 810_000)
    expect(r.kpis.CMU).toBeCloseTo(100_000 / 11)
    expect(r.kpis.REM).toBeCloseTo(300_000)
    expect(r.kpis.NOI).toBe(900_000)
  })

  it('puede contar los varios como gasto operativo', () => {
    const con = resumenAnio(2030, { ...datos, parametros: [{ ...parametros, varios_es_operativo: true }] })
    expect(con.pagosOperativos).toBe(150_000)
  })

  it('un año cerrado se calcula con sus totales, aunque se digiten celdas sueltas', () => {
    const cierre = {
      ...parametros,
      cierre_ingreso_total: 20_000_000,
      cierre_pagos_operativos: 2_000_000,
      cierre_meses_ocupados: 66,
    }
    const cerrado = resumenAnio(2030, { ...datos, parametros: [cierre] })
    expect(cerrado.cerrado).toBe(true)
    expect(cerrado.kpis.TO).toBe(0.5)
    expect(cerrado.kpis.NOI).toBe(18_000_000)
    expect(cerrado.ingresoNeto).toBe(16_200_000)
    expect(estadoKpi('NOI', cerrado)).toBe('sano')
  })

  it('si los pagos superan al ingreso no se cobra administración', () => {
    const perdida = resumenAnio(2030, {
      ...datos,
      parametros: [{ ...parametros, cierre_ingreso_total: 100, cierre_pagos_operativos: 500, cierre_meses_ocupados: 1 }],
    })
    expect(perdida.administracion).toBe(0)
    expect(perdida.ingresoNeto).toBe(-400)
  })

  it('un año vacío queda sin datos, no en cero', () => {
    const vacio = resumenAnio(2031, datos)
    expect(vacio.kpis.TO).toBeNull()
    expect(estadoKpi('TO', vacio)).toBe('sin-dato')
  })

  it('un ingreso neto negativo no se considera eficiente', () => {
    const malo = resumenAnio(2030, { ...datos, ingresos: [] })
    expect(estadoKpi('IEO', malo)).toBe('alerta')
  })
})

describe('ROI y payback', () => {
  const cierre = (anio: number, ingreso: number): ParametrosAnio => ({
    ...parametros,
    anio,
    porcentaje_admin: 0,
    cierre_ingreso_total: ingreso,
    cierre_pagos_operativos: 0,
    cierre_meses_ocupados: 10,
  })
  const historia: DatosKpi = {
    ...datos,
    ingresos: [],
    gastos: [],
    parametros: [cierre(2028, 999_000_000), cierre(2029, 11_000_000), cierre(2030, 22_000_000)],
  }

  it('el ROI suma desde el año indicado y la inversión cuenta una sola vez', () => {
    const r = resumenAnio(2030, historia)
    expect(r.netoAcumulado).toBe(33_000_000)
    expect(r.porRecuperar).toBe(77_000_000)
    expect(r.kpis.ROI).toBeCloseTo(-0.7)
    expect(estadoKpi('ROI', r)).toBe('alerta')
  })

  it('un año anterior al inicio de la suma no tiene ROI', () => {
    expect(resumenAnio(2028, historia).kpis.ROI).toBeNull()
  })

  it('el ROI del año no suma los años anteriores', () => {
    const r = resumenAnio(2030, historia)
    expect(r.kpis['ROI año']).toBeCloseTo(0.2)
    expect(estadoKpi('ROI año', r)).toBe('sano')
  })

  it('el payback usa solo el ingreso neto de ese año', () => {
    const r = resumenAnio(2030, historia)
    expect(r.kpis.Pback).toBe(5)
    expect(estadoKpi('Pback', r)).toBe('sano')
  })

  it('sin ganancia no hay payback', () => {
    const r = resumenAnio(2030, { ...historia, parametros: [cierre(2030, 0)] })
    expect(r.kpis.Pback).toBeNull()
  })
})

describe('parametrosDeAnio', () => {
  it('un año nuevo hereda las unidades, pero no las estadías', () => {
    expect(parametrosDeAnio(2031, [parametros])).toMatchObject({
      unidades: 11,
      estadias: null,
    })
  })
})

describe('leerPesos', () => {
  it('ignora puntos, comas y el signo de pesos', () => {
    expect(leerPesos('$ 390.000')).toBe(390_000)
    expect(leerPesos('')).toBeNull()
  })
})
