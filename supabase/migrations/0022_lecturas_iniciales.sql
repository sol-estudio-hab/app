-- =============================================================
-- Sol Estudio Hab — Migración 0022: lectura de información al iniciar un acuerdo
--
-- Cada acuerdo nuevo exige que el huésped lea y confirme los documentos activos del catálogo
-- en sus primeros 5 días. La confirmación queda guardada por acuerdo (con el título y el enlace
-- tal como estaban al leer). Mientras falte alguna, la app muestra una franja superior y un cron
-- avisa por correo, push, WhatsApp y el centro de notificaciones.
--
-- Los acuerdos que ya existen NO se exigen (requiere_lecturas = false); los nuevos sí.
-- Sin documentos activos en el catálogo no se exige ni se avisa nada.
-- =============================================================

-- ---------- Catálogo de documentos por leer (lo administra el admin) ----------
create table public.lecturas_documentos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (length(btrim(titulo)) > 0),
  descripcion text,
  -- Enlace a Drive u otra página (http/https), o una ruta de la app que empiece por "/".
  url text not null check (url ~ '^(https?://|/)'),
  orden integer not null default 0,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);

-- ---------- Lecturas confirmadas, por acuerdo ----------
create table public.acuerdo_lecturas (
  id uuid primary key default gen_random_uuid(),
  acuerdo_id uuid not null references public.acuerdos (id) on delete cascade,
  documento_id uuid not null references public.lecturas_documentos (id) on delete restrict,
  titulo text not null,
  url text not null,
  leido_en timestamptz not null default now(),
  unique (acuerdo_id, documento_id)
);

create index acuerdo_lecturas_acuerdo on public.acuerdo_lecturas (acuerdo_id);

-- El título y el enlace los pone la base de datos desde el catálogo: el cliente no puede falsearlos.
create or replace function public.completar_lectura()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  select d.titulo, d.url into new.titulo, new.url
  from public.lecturas_documentos d
  where d.id = new.documento_id;
  return new;
end;
$$;

create trigger acuerdo_lecturas_completar
  before insert on public.acuerdo_lecturas
  for each row execute function public.completar_lectura();

-- ---------- Qué acuerdos exigen la lectura ----------
-- Los existentes quedan en false; el valor por defecto pasa a true para los nuevos.
alter table public.acuerdos add column requiere_lecturas boolean not null default false;
alter table public.acuerdos alter column requiere_lecturas set default true;

-- ---------- Row Level Security ----------
alter table public.lecturas_documentos enable row level security;
alter table public.acuerdo_lecturas enable row level security;

-- Catálogo: cualquier cuenta con sesión ve los activos; solo el admin los administra.
create policy lecturas_documentos_select on public.lecturas_documentos
  for select using (public.es_admin() or (auth.uid() is not null and activo));
create policy lecturas_documentos_admin on public.lecturas_documentos
  for all using (public.es_admin()) with check (public.es_admin());

-- Lecturas: el huésped ve y registra las de su acuerdo activo (no puede editarlas ni borrarlas).
create policy acuerdo_lecturas_select on public.acuerdo_lecturas
  for select using (
    public.es_admin()
    or exists (select 1 from public.acuerdos a where a.id = acuerdo_id and a.huesped_id = auth.uid())
  );
create policy acuerdo_lecturas_insert on public.acuerdo_lecturas
  for insert with check (
    exists (
      select 1 from public.acuerdos a
      where a.id = acuerdo_id and a.huesped_id = auth.uid() and a.estado = 'activo'
    )
    and exists (select 1 from public.lecturas_documentos d where d.id = documento_id and d.activo)
  );
-- El admin puede borrar una lectura (para pedirla de nuevo).
create policy acuerdo_lecturas_borrar_admin on public.acuerdo_lecturas
  for delete using (public.es_admin());

-- ---------- Tipo de notificación ----------
alter type tipo_notificacion add value if not exists 'lectura_pendiente';
