-- Los avisos (correo, WhatsApp, push y app) pasan de las 8:00 a las 7:00 a.m. de
-- Colombia (America/Bogota, UTC-5): 12:00 UTC.
--
-- Solo cambia el horario: cada tarea conserva su comando y sus claves, así que este
-- archivo no tiene marcadores y se aplica directo. El respaldo semanal de comprobantes
-- no envía avisos y no se toca.
--
-- No lo apliques entre las 7:00 y las 8:00 a.m. de Colombia: ese día no saldrían los avisos.

select cron.alter_job(job_id := jobid, schedule := '0 12 * * *')
from cron.job where jobname = 'recordatorios-pago-diario';

select cron.alter_job(job_id := jobid, schedule := '0 12 * * 2,4,6')
from cron.job where jobname = 'aviso-basura-mar-jue-sab';

select cron.alter_job(job_id := jobid, schedule := '0 12 */2 * *')
from cron.job where jobname = 'resumen-mora-admin-cada-2-dias';
