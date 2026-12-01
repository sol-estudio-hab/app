-- =============================================================
-- Sol Estudio Hab — Migración 0021: aceptación de políticas y consentimiento obligatorio
--
-- 1) Se guarda qué versión de las políticas aceptó cada huésped y cuándo (la fecha la pone
--    la base de datos, no el cliente).
-- 2) El registro propio EXIGE aceptar las políticas y autorizar las notificaciones: el
--    alta falla si no vienen. Las altas hechas por la administración (crear-huesped-admin)
--    llevan la marca `creado_por_admin`; esos huéspedes aceptan en su primer ingreso.
--
-- Orden de despliegue: función crear-huesped-admin → esta migración → web.
-- =============================================================

alter table public.huespedes
  add column version_politicas text,
  add column acepta_politicas_en timestamptz,
  add column origen_alta text check (origen_alta in ('registro', 'admin'));

-- La fecha de la aceptación cambia solo cuando cambia la versión aceptada.
create or replace function public.fechar_aceptacion_politicas()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.acepta_politicas_en := case when new.version_politicas is not null then now() end;
  elsif new.version_politicas is distinct from old.version_politicas then
    new.acepta_politicas_en := case when new.version_politicas is not null then now() end;
  else
    new.acepta_politicas_en := old.acepta_politicas_en;
  end if;
  return new;
end;
$$;

create trigger huespedes_fechar_aceptacion_politicas
  before insert or update on public.huespedes
  for each row execute function public.fechar_aceptacion_politicas();

-- El alta automática recoge y exige las autorizaciones del registro propio.
create or replace function public.manejar_nuevo_usuario()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  por_admin boolean;
  acepta_politicas boolean;
  acepta_notificaciones boolean;
begin
  if new.raw_user_meta_data ? 'nombres'
     and new.raw_user_meta_data ? 'numero_habitacion'
     and new.raw_user_meta_data ? 'fecha_ingreso'
     and new.raw_user_meta_data ? 'meses_acuerdo'
  then
    por_admin := coalesce(new.raw_user_meta_data ->> 'creado_por_admin', '') = 'true';
    acepta_politicas := coalesce(new.raw_user_meta_data ->> 'acepta_politicas', '') = 'true';
    acepta_notificaciones := coalesce(new.raw_user_meta_data ->> 'acepta_whatsapp', '') = 'true';

    if not por_admin and not (acepta_politicas and acepta_notificaciones) then
      raise exception 'Debes aceptar las políticas, el tratamiento de datos personales y las notificaciones para crear la cuenta.';
    end if;

    insert into public.huespedes (
      id, correo, nombres, numero_habitacion, numero_whatsapp, acepta_whatsapp, version_politicas, origen_alta
    )
    values (
      new.id,
      new.email,
      new.raw_user_meta_data ->> 'nombres',
      new.raw_user_meta_data ->> 'numero_habitacion',
      new.raw_user_meta_data ->> 'numero_whatsapp',
      acepta_notificaciones,
      case when acepta_politicas then nullif(new.raw_user_meta_data ->> 'version_politicas', '') end,
      case when por_admin then 'admin' else 'registro' end
    );

    insert into public.acuerdos (huesped_id, fecha_ingreso, meses_acuerdo)
    values (
      new.id,
      (new.raw_user_meta_data ->> 'fecha_ingreso')::date,
      (new.raw_user_meta_data ->> 'meses_acuerdo')::integer
    );
  end if;

  return new;
end;
$$;
