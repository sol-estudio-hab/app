import { HABITACIONES } from './habitaciones'

export const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

export const CATEGORIAS_GASTO = [
  { id: 'internet', etiqueta: 'Internet' },
  { id: 'agua', etiqueta: 'Agua' },
  { id: 'gas', etiqueta: 'Gas (40 L)' },
  { id: 'aseo', etiqueta: 'Aseo' },
  { id: 'luz', etiqueta: 'Luz' },
  { id: 'varios', etiqueta: 'Varios' },
  { id: 'mantenimiento', etiqueta: 'Mantenimiento' },
] as const

export type CategoriaGasto = (typeof CATEGORIAS_GASTO)[number]['id']

/** La 301 se usa para pruebas: no cuenta como unidad arrendable en los indicadores. */
export const HABITACIONES_KPI: readonly string[] = HABITACIONES.filter((h) => h !== '301')

export interface IngresoManual {
  habitacion: string
  mes: string // YYYY-MM
  valor: number
  nota: string | null
}

export interface Gasto {
  mes: string // YYYY-MM
  categoria: CategoriaGasto
  valor: number
  nota: string | null
}

export interface ComprobanteVerificado {
  habitacion: string
  mes: string // YYYY-MM
  /** Valor mensual del acuerdo; null si el admin aún no lo ha asignado. */
  valor: number | null
}

export type Sigla = 'TO' | 'RDR' | 'ALOS' | 'IEO' | 'CMU' | 'REM' | 'NOI' | 'ROI' | 'ROI año' | 'Pback'

/** Primer año de operación de Sol Estudio Hab. */
export const PRIMER_ANIO = 2022

export type ValoresKpi = Record<Sigla, number | null>

export interface ParametrosAnio {
  anio: number
  unidades: number
  habitaciones_ocupadas: number | null
  estadias: number | null
  renovaciones: number | null
  porcentaje_admin: number
  varios_es_operativo: boolean
  /** Totales de un año sin detalle mensual. Con los tres presentes, mandan sobre las tablas. */
  cierre_ingreso_total: number | null
  cierre_pagos_operativos: number | null
  cierre_meses_ocupados: number | null
  nota: string | null
}

/** Datos de todo el proyecto, no de un año. */
export interface Proyecto {
  /** Se invirtió una sola vez. */
  inversion_inicial: number | null
  /** Primer año cuyo ingreso neto cuenta para recuperarla (null = desde el primer año de operación). */
  acumular_desde: number | null
}

export interface DatosKpi {
  proyecto: Proyecto
  ingresos: IngresoManual[]
  gastos: Gasto[]
  comprobantes: ComprobanteVerificado[]
  parametros: ParametrosAnio[]
}

export interface CeldaIngreso {
  valor: number
  origen: 'digitado' | 'comprobante'
  conComprobante: boolean
  /** Hay comprobante verificado pero el acuerdo no tiene valor mensual. */
  faltaValor: boolean
  nota: string | null
}

export function claveMes(anio: number, indiceMes: number): string {
  return `${anio}-${String(indiceMes + 1).padStart(2, '0')}`
}

/** Tabla habitación × 12 meses de un año. null = habitación sin ingreso ese mes. */
export function matrizIngresos(
  anio: number,
  ingresos: IngresoManual[],
  comprobantes: ComprobanteVerificado[],
  habitaciones: readonly string[] = HABITACIONES_KPI,
): { habitacion: string; celdas: (CeldaIngreso | null)[] }[] {
  return habitaciones.map((habitacion) => ({
    habitacion,
    celdas: MESES.map((_, i) => {
      const mes = claveMes(anio, i)
      const digitado = ingresos.find((x) => x.habitacion === habitacion && x.mes === mes)
      const soportes = comprobantes.filter((x) => x.habitacion === habitacion && x.mes === mes)
      const conComprobante = soportes.length > 0
      if (digitado) {
        return { valor: digitado.valor, origen: 'digitado', conComprobante, faltaValor: false, nota: digitado.nota }
      }
      if (!conComprobante) return null
      return {
        valor: soportes.reduce((suma, x) => suma + (x.valor ?? 0), 0),
        origen: 'comprobante',
        conComprobante,
        faltaValor: soportes.some((x) => x.valor === null),
        nota: null,
      }
    }),
  }))
}

export function estaOcupado(celda: CeldaIngreso | null): boolean {
  return celda !== null && (celda.valor > 0 || celda.faltaValor)
}

/** Parámetros del año; si no están guardados, hereda unidades y reglas del año anterior más cercano. */
export function parametrosDeAnio(anio: number, parametros: ParametrosAnio[]): ParametrosAnio {
  const propio = parametros.find((p) => p.anio === anio)
  if (propio) return propio
  const previo = parametros.filter((p) => p.anio < anio).sort((a, b) => b.anio - a.anio)[0]
  return {
    anio,
    unidades: previo?.unidades ?? HABITACIONES_KPI.length,
    habitaciones_ocupadas: null,
    estadias: null,
    renovaciones: null,
    porcentaje_admin: previo?.porcentaje_admin ?? 10,
    varios_es_operativo: previo?.varios_es_operativo ?? false,
    cierre_ingreso_total: null,
    cierre_pagos_operativos: null,
    cierre_meses_ocupados: null,
    nota: null,
  }
}

export interface ResumenAnio {
  anio: number
  /** true: el año se calcula con los totales del cierre, no con las tablas mensuales. */
  cerrado: boolean
  hayDatos: boolean
  ingresoTotal: number
  pagosOperativos: number
  /** Todo lo registrado en la tabla de pagos, incluidos los "varios". */
  pagosRegistrados: number
  administracion: number
  totalPagos: number
  ingresoNeto: number
  mesesTotales: number
  mesesOcupados: number
  comprobantesSinValor: number
  /** Ingreso neto sumado desde `acumular_desde` hasta este año; null si el año queda fuera o sin datos. */
  netoAcumulado: number | null
  /** Lo que falta para recuperar la inversión (0 si ya se recuperó). */
  porRecuperar: number | null
  kpis: ValoresKpi
}

function dividir(a: number, b: number | null): number | null {
  return b ? a / b : null
}

/** Ingresos, pagos y ocupación de un año, sin indicadores. */
function cifrasAnio(anio: number, datos: DatosKpi) {
  const p = parametrosDeAnio(anio, datos.parametros)
  const celdas = matrizIngresos(anio, datos.ingresos, datos.comprobantes).flatMap((f) => f.celdas)
  const gastos = datos.gastos.filter((g) => g.mes.startsWith(`${anio}-`))

  const cerrado =
    p.cierre_ingreso_total !== null && p.cierre_pagos_operativos !== null && p.cierre_meses_ocupados !== null
  const pagosRegistrados = gastos.reduce((suma, g) => suma + g.valor, 0)
  const ingresoTotal = cerrado ? p.cierre_ingreso_total! : celdas.reduce((suma, c) => suma + (c?.valor ?? 0), 0)
  const mesesOcupados = cerrado ? p.cierre_meses_ocupados! : celdas.filter(estaOcupado).length
  const pagosOperativos = cerrado
    ? p.cierre_pagos_operativos!
    : gastos
        .filter((g) => p.varios_es_operativo || g.categoria !== 'varios')
        .reduce((suma, g) => suma + g.valor, 0)
  const administracion = Math.round((Math.max(0, ingresoTotal - pagosOperativos) * p.porcentaje_admin) / 100)
  const totalPagos = pagosOperativos + administracion
  const ingresoNeto = ingresoTotal - totalPagos
  const mesesTotales = p.unidades * 12
  const hayDatos = cerrado || mesesOcupados > 0 || gastos.length > 0

  return {
    anio,
    cerrado,
    hayDatos,
    ingresoTotal,
    pagosOperativos,
    pagosRegistrados,
    administracion,
    totalPagos,
    ingresoNeto,
    mesesTotales,
    mesesOcupados,
    comprobantesSinValor: cerrado ? 0 : celdas.filter((c) => c?.faltaValor).length,
  }
}

export function resumenAnio(anio: number, datos: DatosKpi): ResumenAnio {
  const p = parametrosDeAnio(anio, datos.parametros)
  const cifras = cifrasAnio(anio, datos)
  const { hayDatos, mesesOcupados, mesesTotales, pagosOperativos, ingresoTotal, ingresoNeto } = cifras
  const inversion = datos.proyecto.inversion_inicial
  const desde = datos.proyecto.acumular_desde ?? PRIMER_ANIO

  let netoAcumulado: number | null = null
  if (hayDatos && anio >= desde) {
    netoAcumulado = ingresoNeto
    for (let a = desde; a < anio; a++) {
      const previo = cifrasAnio(a, datos)
      if (previo.hayDatos) netoAcumulado += previo.ingresoNeto
    }
  }

  return {
    ...cifras,
    netoAcumulado,
    porRecuperar: inversion === null || netoAcumulado === null ? null : Math.max(0, inversion - netoAcumulado),
    kpis: {
      TO: hayDatos ? dividir(mesesOcupados, mesesTotales) : null,
      RDR: p.renovaciones === null ? null : dividir(p.renovaciones, p.habitaciones_ocupadas),
      ALOS: hayDatos ? dividir(mesesOcupados, p.estadias) : null,
      IEO: hayDatos ? dividir(pagosOperativos, ingresoNeto) : null,
      CMU: hayDatos ? dividir(pagosOperativos, p.unidades) : null,
      REM: inversion === null ? null : dividir(inversion * 0.03, p.unidades),
      NOI: hayDatos ? ingresoTotal - pagosOperativos : null,
      ROI: netoAcumulado === null || !inversion ? null : (netoAcumulado - inversion) / inversion,
      'ROI año': hayDatos && inversion ? ingresoNeto / inversion : null,
      // Con ingreso neto negativo o cero la inversión no se recupera.
      Pback: hayDatos && inversion !== null && ingresoNeto > 0 ? inversion / ingresoNeto : null,
    },
  }
}

export type EstadoKpi = 'sano' | 'alerta' | 'referencia' | 'sin-dato'

export function estadoKpi(sigla: Sigla, resumen: ResumenAnio): EstadoKpi {
  const valor = resumen.kpis[sigla]
  if (valor === null) return 'sin-dato'
  const si = (cumple: boolean): EstadoKpi => (cumple ? 'sano' : 'alerta')
  switch (sigla) {
    case 'TO':
      return si(valor >= 0.95)
    case 'RDR':
      return si(valor > 0.8)
    case 'ALOS':
      return si(valor > 5)
    case 'IEO':
      // Negativo significa que el ingreso neto fue negativo.
      return si(valor >= 0 && valor < 0.5)
    case 'CMU':
      return resumen.kpis.REM === null ? 'sin-dato' : si(valor <= resumen.kpis.REM)
    case 'NOI':
      return si(valor > resumen.totalPagos)
    case 'REM':
      return 'referencia'
    case 'ROI':
    case 'ROI año':
      return si(valor > 0.13)
    case 'Pback':
      return si(valor < 10)
  }
}

export interface Indicador {
  sigla: Sigla
  nombre: string
  sano: string
  formula: string
  que: string
  sirve: string
}

export const INDICADORES: Indicador[] = [
  {
    sigla: 'TO',
    nombre: 'Tasa de ocupación',
    sano: '95% – 100%',
    formula: 'Meses ocupados ÷ meses disponibles del año',
    que: 'De todos los meses que podías arrendar (unidades × 12), cuántos estuvieron arrendados.',
    sirve: 'Muestra si la casa se llena de forma constante. Si baja, conviene revisar cuándo y cómo se buscan los nuevos huéspedes antes de tocar el precio.',
  },
  {
    sigla: 'RDR',
    nombre: 'Ratio de renovación',
    sano: 'Más de 80%',
    formula: 'Renovaciones ÷ habitaciones ocupadas',
    que: 'Qué parte de las habitaciones ocupadas renovó el acuerdo.',
    sirve: 'Muestra si lo que se ofrece coincide con lo que vive el huésped. Si baja, revisa el perfil y el filtro de ingreso.',
  },
  {
    sigla: 'ALOS',
    nombre: 'Promedio de la estadía',
    sano: 'Más de 5 meses',
    formula: 'Meses ocupados ÷ número de estadías',
    que: 'Cuántos meses se queda en promedio cada persona. Si alguien se va y entra otra, son dos estadías.',
    sirve: 'Mide estabilidad frente a rotación: entre más larga la estadía, menos vacíos y menos gestión.',
  },
  {
    sigla: 'IEO',
    nombre: 'Índice de eficiencia operativa',
    sano: 'Menos de 50%',
    formula: 'Pagos operativos ÷ ingreso neto',
    que: 'Cuánto se gasta en operar por cada peso que queda de ganancia.',
    sirve: 'Señala cuándo sostener el negocio está costando demasiado y conviene simplificar.',
  },
  {
    sigla: 'CMU',
    nombre: 'Costo de mantenimiento por unidad',
    sano: 'Hasta el REM',
    formula: 'Pagos operativos ÷ unidades (al año)',
    que: 'Lo que cuesta al año operar y mantener cada habitación.',
    sirve: 'Ayuda a detectar desgaste o mal uso. Se compara contra el REM, que es el tope razonable.',
  },
  {
    sigla: 'REM',
    nombre: 'Rango de estimación de mantenimiento',
    sano: '1% – 3%',
    formula: '3% de la inversión inicial ÷ unidades (al año)',
    que: 'El tope razonable de mantenimiento al año por habitación, tomando el 3% del valor invertido.',
    sirve: 'Es la vara con la que se mide el CMU. La inversión no se descuenta de ningún año: solo sirve de base.',
  },
  {
    sigla: 'NOI',
    nombre: 'Ingresos operativos netos',
    sano: 'Más que el total de pagos',
    formula: 'Ingreso total − pagos operativos',
    que: 'El dinero que deja la operación antes de la administración.',
    sirve: 'Confirma si el negocio se sostiene solo y cuánto hay para reservar o reinvertir.',
  },
  {
    sigla: 'ROI',
    nombre: 'Retorno de inversión acumulado',
    sano: 'Más de 13%',
    formula: '(Ingreso neto acumulado − inversión) ÷ inversión',
    que: 'Cuánto has ganado frente a lo que invertiste, sumando los años. La inversión cuenta una sola vez.',
    sirve: 'Es negativo mientras no se haya recuperado la inversión; en 0% ya se recuperó y de ahí en adelante es ganancia.',
  },
  {
    sigla: 'ROI año',
    nombre: 'Retorno de inversión del año',
    sano: 'Más de 13%',
    formula: '(Ingresos − egresos del año) ÷ inversión',
    que: 'Qué parte de la inversión se ganó solo en este año, sin sumar los años anteriores. Los egresos son los pagos operativos más la administración.',
    sirve: 'Permite comparar qué tan rentable fue un año frente a otro. En el año en curso cambia a medida que se registran ingresos y pagos.',
  },
  {
    sigla: 'Pback',
    nombre: 'Payback (recuperación)',
    sano: 'Menos de 10 años',
    formula: 'Inversión ÷ ingreso neto del año',
    que: 'En cuántos años se recuperaría toda la inversión si cada año se ganara lo mismo que este.',
    sirve: 'Permite comparar el ritmo de recuperación de un año con otro. En el año en curso cambia a medida que se registran pagos.',
  },
]

/** La operación del indicador con las cifras del año; null si faltan datos. */
export function calculoKpi(sigla: Sigla, resumen: ResumenAnio, datos: DatosKpi): string | null {
  if (resumen.kpis[sigla] === null) return null
  const p = parametrosDeAnio(resumen.anio, datos.parametros)
  const inversion = formatoPesos(datos.proyecto.inversion_inicial ?? 0)
  const operativos = formatoPesos(resumen.pagosOperativos)
  const neto = formatoPesos(resumen.ingresoNeto)
  const operacion: Record<Sigla, string> = {
    TO: `${resumen.mesesOcupados} meses ocupados ÷ ${resumen.mesesTotales} meses disponibles`,
    RDR: `${p.renovaciones} renovaciones ÷ ${p.habitaciones_ocupadas} habitaciones ocupadas`,
    ALOS: `${resumen.mesesOcupados} meses ocupados ÷ ${p.estadias} estadías`,
    IEO: `${operativos} de pagos operativos ÷ ${neto} de ingreso neto`,
    CMU: `${operativos} de pagos operativos ÷ ${p.unidades} unidades`,
    REM: `3% de ${inversion} ÷ ${p.unidades} unidades`,
    NOI: `${formatoPesos(resumen.ingresoTotal)} de ingreso total − ${operativos} de pagos operativos`,
    ROI: `(${formatoPesos(resumen.netoAcumulado ?? 0)} acumulado − ${inversion}) ÷ ${inversion}`,
    'ROI año': `(${formatoPesos(resumen.ingresoTotal)} de ingresos − ${formatoPesos(resumen.totalPagos)} de egresos) ÷ ${inversion}`,
    Pback: `${inversion} de inversión ÷ ${neto} de ingreso neto del año`,
  }
  return `${operacion[sigla]} = ${formatoKpi(sigla, resumen.kpis[sigla])}`
}

const PESOS = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })

export function formatoPesos(valor: number): string {
  return `${valor < 0 ? '−' : ''}$ ${PESOS.format(Math.abs(valor))}`
}

export function formatoMiles(valor: number): string {
  return PESOS.format(valor)
}

export function formatoKpi(sigla: Sigla, valor: number | null): string {
  if (valor === null) return '—'
  if (sigla === 'TO' || sigla === 'RDR' || sigla === 'IEO' || sigla === 'ROI' || sigla === 'ROI año') return `${Math.round(valor * 100)}%`
  if (sigla === 'ALOS' || sigla === 'Pback') {
    const unidad = sigla === 'ALOS' ? 'meses' : 'años'
    return `${valor.toLocaleString('es-CO', { maximumFractionDigits: 1 })} ${unidad}`
  }
  return formatoPesos(Math.round(valor))
}

/** Acepta "390000", "390.000" o "$ 390,000". Devuelve null si no hay ningún número. */
export function leerPesos(texto: string): number | null {
  const digitos = texto.replace(/\D/g, '')
  return digitos ? Number(digitos) : null
}
