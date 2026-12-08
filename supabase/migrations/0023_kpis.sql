-- =============================================================
-- Sol Estudio Hab — Migración 0023: KPIs (ingresos, pagos del negocio y parámetros por año)
--
-- Todo es privado del administrador. Los ingresos de un mes salen de dos fuentes:
--   1) un valor digitado por habitación y mes (histórico, efectivo, correcciones), que manda; y
--   2) si no hay valor digitado, los comprobantes VERIFICADOS de ese mes, por el valor mensual
--      que el admin le asigne a cada acuerdo.
-- Este repositorio es público: aquí NO van cifras del negocio, solo la estructura.
-- =============================================================

begin;

create table public.ingresos_manuales (
  habitacion text not null,
  mes char(7) not null check (mes ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  valor integer not null check (valor >= 0),
  nota text,
  primary key (habitacion, mes)
);

create table public.gastos (
  mes char(7) not null check (mes ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  categoria text not null
    check (categoria in ('internet', 'agua', 'gas', 'aseo', 'luz', 'varios', 'mantenimiento')),
  valor integer not null check (valor >= 0),
  nota text,
  primary key (mes, categoria)
);

-- Va aparte de `acuerdos` porque el huésped puede crear su propio acuerdo y no debe fijar el valor.
create table public.acuerdos_valor (
  acuerdo_id uuid primary key references public.acuerdos (id) on delete cascade,
  valor_mensual integer not null check (valor_mensual > 0)
);

-- Datos de todo el proyecto: una sola fila.
create table public.kpi_proyecto (
  id boolean primary key default true check (id),
  inversion_inicial bigint check (inversion_inicial > 0),
  -- Primer año cuyo ingreso neto se suma para recuperar la inversión (ROI).
  acumular_desde integer check (acumular_desde between 2018 and 2100)
);

create table public.kpi_anual (
  anio integer primary key check (anio between 2018 and 2100),
  unidades integer not null default 11 check (unidades > 0),
  habitaciones_ocupadas integer check (habitaciones_ocupadas >= 0),
  estadias integer check (estadias >= 0),
  renovaciones integer check (renovaciones >= 0),
  porcentaje_admin numeric(5, 2) not null default 10 check (porcentaje_admin between 0 and 100),
  varios_es_operativo boolean not null default false,
  -- Años anteriores sin detalle mensual: totales del cierre. Si están los tres, los indicadores
  -- se calculan con ellos (mismas fórmulas) en vez de las tablas mensuales.
  cierre_ingreso_total bigint check (cierre_ingreso_total >= 0),
  cierre_pagos_operativos bigint check (cierre_pagos_operativos >= 0),
  cierre_meses_ocupados integer check (cierre_meses_ocupados >= 0),
  nota text
);

alter table public.ingresos_manuales enable row level security;
alter table public.gastos enable row level security;
alter table public.acuerdos_valor enable row level security;
alter table public.kpi_anual enable row level security;
alter table public.kpi_proyecto enable row level security;

create policy ingresos_manuales_admin on public.ingresos_manuales
  for all using (public.es_admin()) with check (public.es_admin());
create policy gastos_admin on public.gastos
  for all using (public.es_admin()) with check (public.es_admin());
create policy acuerdos_valor_admin on public.acuerdos_valor
  for all using (public.es_admin()) with check (public.es_admin());
create policy kpi_anual_admin on public.kpi_anual
  for all using (public.es_admin()) with check (public.es_admin());
create policy kpi_proyecto_admin on public.kpi_proyecto
  for all using (public.es_admin()) with check (public.es_admin());

commit;
