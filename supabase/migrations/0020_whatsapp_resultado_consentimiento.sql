-- =============================================================
-- Sol Estudio Hab — Migración 0020: WhatsApp (resultado de envío y autorización)
--
-- 1) Cada envío guarda su resultado. La fila de `notificaciones` se sigue creando
--    ANTES de enviar (es el candado contra duplicados); después se marca como
--    'enviado' o 'fallido' con el motivo.
-- 2) Meta exige la autorización del destinatario: solo se envía WhatsApp a quien
--    tiene `acepta_whatsapp`.
-- =============================================================

alter table public.notificaciones
  add column resultado text check (resultado in ('enviado', 'fallido')),
  add column detalle_error text;

-- Los registros de WhatsApp anteriores nunca salieron: no había credenciales de Meta.
update public.notificaciones
set resultado = 'fallido', detalle_error = 'No enviado: WhatsApp no estaba configurado.'
where canal = 'whatsapp' and resultado is null;

alter table public.huespedes
  add column acepta_whatsapp boolean not null default false,
  add column acepta_whatsapp_en timestamptz;

-- La fecha de la autorización la pone la base de datos (no la puede falsear el cliente).
create or replace function public.fechar_autorizacion_whatsapp()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    new.acepta_whatsapp_en := case when new.acepta_whatsapp then now() end;
  elsif new.acepta_whatsapp is distinct from old.acepta_whatsapp then
    new.acepta_whatsapp_en := case when new.acepta_whatsapp then now() end;
  else
    new.acepta_whatsapp_en := old.acepta_whatsapp_en;
  end if;
  return new;
end;
$$;

create trigger huespedes_fechar_autorizacion_whatsapp
  before insert or update on public.huespedes
  for each row execute function public.fechar_autorizacion_whatsapp();

-- El alta automática recoge la autorización marcada en el registro.
create or replace function public.manejar_nuevo_usuario()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.raw_user_meta_data ? 'nombres'
     and new.raw_user_meta_data ? 'numero_habitacion'
     and new.raw_user_meta_data ? 'fecha_ingreso'
     and new.raw_user_meta_data ? 'meses_acuerdo'
  then
    insert into public.huespedes (id, correo, nombres, numero_habitacion, numero_whatsapp, acepta_whatsapp)
    values (
      new.id,
      new.email,
      new.raw_user_meta_data ->> 'nombres',
      new.raw_user_meta_data ->> 'numero_habitacion',
      new.raw_user_meta_data ->> 'numero_whatsapp',
      coalesce(new.raw_user_meta_data ->> 'acepta_whatsapp', '') = 'true'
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
