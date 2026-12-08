-- =============================================================
-- Sol Estudio Hab — Migración 0024: preparar la segunda clave
-- No cambia ningún permiso: agrega las dos funciones que usa la 0025.
-- Va ANTES de publicar la web (el menú de administrador usa es_cuenta_admin).
-- =============================================================

begin;

-- ¿La cuenta es de un administrador? Solo dice quién es, no da permiso a nada.
create or replace function public.es_cuenta_admin()
returns boolean
language sql stable
security definer
set search_path = public
as $$
  select exists (select 1 from admins where id = auth.uid());
$$;

-- ¿La sesión escribió el código del autenticador hace menos de 1 hora?
-- El mismo plazo está en src/lib/segundaClave.ts.
create or replace function public.segunda_clave_vigente(claims jsonb)
returns boolean
language sql stable
set search_path = public
as $$
  select coalesce(claims ->> 'aal' = 'aal2', false)
     and exists (
       select 1
       from jsonb_array_elements(
         case when jsonb_typeof(claims -> 'amr') = 'array' then claims -> 'amr' else '[]'::jsonb end
       ) as metodo
       where metodo ->> 'method' = 'totp'
         and (metodo ->> 'timestamp')::numeric > extract(epoch from now()) - 3600
     );
$$;

commit;
