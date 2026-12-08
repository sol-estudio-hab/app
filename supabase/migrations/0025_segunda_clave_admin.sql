-- =============================================================
-- Sol Estudio Hab — Migración 0025: segunda clave para el administrador
-- Desde aquí, tener la contraseña no basta: todas las políticas, el
-- Storage y las funciones que usan es_admin() exigen además el código del
-- autenticador (vigente 1 hora).
--
-- APLICAR SOLO DESPUÉS de que el administrador haya registrado su
-- autenticador en la app (ver README, "Segunda clave del administrador").
--
-- Reversa:
--   create or replace function public.es_admin() returns boolean
--   language sql stable security definer set search_path = public
--   as $$ select public.es_cuenta_admin(); $$;
-- =============================================================

create or replace function public.es_admin()
returns boolean
language sql stable
security definer
set search_path = public
as $$
  select public.es_cuenta_admin() and public.segunda_clave_vigente(auth.jwt());
$$;
