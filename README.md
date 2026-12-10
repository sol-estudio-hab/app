# Sol Estudio Hab — Pagos

Aplicación PWA (web + instalable en Android) para gestionar los pagos de arriendo
de los huéspedes de las habitaciones de **Sol Estudio Hab**.

El plan de trabajo completo, la arquitectura y las reglas de negocio están en
[PLAN-DE-TRABAJO.md](PLAN-DE-TRABAJO.md).

## Stack

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS 4 + `vite-plugin-pwa`
- **Backend:** Supabase (PostgreSQL + Auth + RLS + Storage + Edge Functions)
- **Correo:** Resend/SendGrid (Fase 3) · **Push:** Web Push/FCM (Fase 4)

## Configuración local

1. Instalar dependencias:

   ```bash
   npm install
   ```

2. Crear el archivo de entorno a partir del ejemplo y completar con las
   credenciales del proyecto Supabase (Project Settings → API):

   ```bash
   copy .env.example .env
   ```

   > `.env` nunca se sube al repositorio.

3. Aplicar las migraciones de la carpeta [supabase/migrations](supabase/migrations)
   al proyecto Supabase (SQL Editor o CLI de Supabase, en orden numérico).

4. Configurar Supabase Auth (Authentication → URL Configuration):
   - **Site URL:** `http://localhost:5173` en desarrollo (cambiar al dominio real en producción).
   - **Redirect URLs:** agregar `http://localhost:5173/**` (y el dominio de producción) para que
     funcionen los enlaces de confirmación de correo y de restablecer contraseña.
   - "Confirm email" viene activado por defecto: el huésped debe confirmar su correo antes de
     poder iniciar sesión.

5. Dar de alta al administrador (no se hace desde el formulario de registro, para no crearle un
   perfil de huésped): crear el usuario desde Authentication → Users → Add user, copiar su UID y
   ejecutar en el SQL Editor. En este proyecto el correo administrador es siempre
   `aguasclaras713@gmail.com`:

   ```sql
   insert into public.admins (id, correo, nombres)
   values ('<uid-del-usuario>', 'aguasclaras713@gmail.com', 'Administrador Sol Estudio Hab');
   ```

6. Ejecutar en desarrollo:

   ```bash
   npm run dev
   ```

## Correo propio con Resend (quita el límite de 2-3 correos/hora y habilita el correo al admin)

Mientras no se configure un proveedor SMTP propio, Supabase usa un servidor de correo compartido
limitado a **2-3 correos por hora** para los correos de Auth (confirmación de cuenta, recuperar
contraseña) — suficiente para una demo puntual, pero se agota enseguida con pruebas repetidas.
[Resend](https://resend.com) resuelve esto de forma permanente y además es el proveedor que usa la
Edge Function que le avisa al administrador cuando un huésped sube un comprobante.

1. **Crear una cuenta en Resend** y obtener una API key (Dashboard → API Keys → Create API Key).
   El plan gratuito alcanza para este proyecto (3.000 correos/mes).

2. **Remitente:**
   - *Rápido para pruebas:* el remitente de pruebas `onboarding@resend.dev` — **pero Resend solo
     permite enviar con este remitente al correo con el que se creó la cuenta de Resend.** Si la
     cuenta de Resend se crea con `aguasclaras713@gmail.com`, se podrá probar el envío del correo
     al administrador, pero **no** llegarán los correos de confirmación/recuperación al huésped de
     prueba (`ing.luisgomez@gmail.com`) hasta verificar un dominio propio.
   - *Recomendado (para poder enviar a cualquier correo, incluidos ambos de prueba):* verificar un
     dominio propio en Resend (Domains → Add Domain) y agregar los registros DNS (SPF/DKIM) que
     indique en el proveedor del dominio. Tarda entre minutos y horas en verificarse.

3. **Configurar el SMTP de Supabase Auth** (esto quita el límite de 2-3 correos/hora):
   Project Settings → Authentication → SMTP Settings → activar "Enable Custom SMTP":
   - Host: `smtp.resend.com` · Puerto: `465`
   - Username: `resend` · Password: la API key de Resend
   - Sender email: el remitente del paso 2 · Sender name: `Sol Estudio Hab`

4. **Desplegar la Edge Function que notifica al administrador** (requiere la
   [CLI de Supabase](https://supabase.com/docs/guides/cli)):

   ```bash
   supabase login
   supabase link --project-ref <ref-del-proyecto>
   supabase functions deploy notificar-pago-admin
   supabase secrets set RESEND_API_KEY=<tu-api-key> CORREO_REMITENTE=<correo-del-paso-2>
   ```

5. En el dashboard de Supabase: **Database → Webhooks → Create a new hook**
   - Tabla: `pagos` · Eventos: `Insert` y `Update` · Tipo: `Supabase Edge Function`
   - Función: `notificar-pago-admin` (la función internamente ignora los cambios que no sean una
     carga de comprobante, no hace falta configurar condiciones).

Sin el webhook del paso 5, los pagos se siguen registrando con normalidad — solo no se envía el
correo automático al administrador. Sin los pasos 1-3, el registro/login de huéspedes sigue
funcionando, solo con el límite de 2-3 correos/hora del servidor compartido de Supabase.

## Contratos (el admin carga, el huésped recibe correo automático)

El admin carga el contrato de cada huésped desde el detalle de huésped (`/admin/huespedes/:id`,
sección "Contratos"); se guarda el historial completo, ningún contrato reemplaza al anterior. El
huésped los ve (solo lectura) en Mi Perfil, sección "Mis contratos".

Al cargarse un contrato, se le avisan **dos correos separados** al huésped (para no mezclar
temas): uno con el contrato adjunto, y otro con el **reglamento de convivencia** — un documento
único para todos, que el admin sube/reemplaza desde el Panel administrador (tarjeta "Reglamento de
convivencia"). Si todavía no se ha subido el reglamento, ese segundo correo simplemente se omite.

El correo del contrato incluye un botón **"Confirmar que leí y acepto"**. Al hacer clic (sin
necesidad de iniciar sesión), el huésped queda registrado como confirmado (`contratos.confirmado_leido`
/ `confirmado_en`) y se les avisa por correo a **todos los administradores** registrados en la
tabla `admins` (incluye `aguasclaras713@gmail.com`). Es idempotente: si el huésped hace clic de
nuevo, no se reenvía el aviso, solo muestra la fecha en que ya había confirmado. El panel admin
(detalle de huésped, sección "Contratos") muestra si cada contrato ya fue confirmado o no.

1. **Desplegar las Edge Functions:**

   ```bash
   supabase functions deploy notificar-contrato-huesped
   supabase functions deploy confirmar-contrato --no-verify-jwt
   ```

   `--no-verify-jwt` es obligatorio en `confirmar-contrato`: es un enlace público que se abre
   directo desde el correo, sin token de sesión de la app. Ninguna necesita secrets nuevos —
   reutilizan `RESEND_API_KEY` y `CORREO_REMITENTE` ya configurados.

2. En el dashboard de Supabase: **Database → Webhooks → Create a new hook**
   - Tabla: `contratos` · Evento: `Insert` · Tipo: `Supabase Edge Function`
   - Función: `notificar-contrato-huesped`

Sin el webhook del paso 2, la carga de contratos sigue funcionando con normalidad (el admin y el
huésped los ven igual en la app) — solo no se envía el correo automático ni el botón de
confirmación.

## Firma de contratos por enlace

Sistema sencillo de firma de PDFs (tipo Adobe Sign, mínimo) para que estudiantes y responsables firmen
el acuerdo desde el celular. El admin sube el PDF, define los firmantes y dibuja dónde firma cada uno;
cada firmante recibe **su propio enlace** (`/firmar?t=<token>`), lee el PDF, dibuja su firma y la envía.
El PDF final acumula las firmas (el segundo firmante parte del PDF ya firmado por el primero).

**Admin** (menú "Firmas", `/admin/firmas`):
- *Nuevo contrato*: título, habitación, PDF (máx. 10 MB), firmantes (responsable / estudiante), y
  casillas de firma dibujadas arrastrando sobre el PDF. Al crear, muestra los enlaces con
  "Copiar enlace" y "Copiar mensaje de WhatsApp" ("Hola {nombre}, firma tu acuerdo de arrendamiento de
  la habitación {room} aquí: {enlace}").
- *Lista*: estado (pendiente / firma parcial / completado), quién firmó y cuándo, enlaces de los que
  faltan, descarga del PDF firmado (o con las firmas hasta ahora), y eliminar.

**Firmante** (`/firmar?t=…`, sin cuenta): ve el título, su nombre y rol y el PDF con sus casillas en
dorado; toca "Firmar" y elige cómo dar su firma: **Dibujar** (con el dedo o el mouse) o **Subir imagen**
(foto o escaneo de su firma; se le quita el fondo y las sombras para que quede como una firma dibujada).
Luego Aplicar, acepta "He leído el acuerdo y acepto firmarlo" y envía. Las dos opciones están disponibles
para todos los firmantes. Si el enlace ya se usó dice "Este documento ya fue firmado" y ofrece su copia.

**Seguridad**: el navegador del firmante nunca toca las tablas ni el bucket (RLS solo para admin). Todo
pasa por dos Edge Functions públicas con el token (UUID impredecible, uno por firmante):
[firma-sesion](supabase/functions/firma-sesion) (datos + URL temporal de 15 min al PDF) y
[firma-enviar](supabase/functions/firma-enviar) (reclama el token de forma atómica y **estampa la firma
en el servidor** con `pdf-lib` sobre las casillas guardadas, así que no se puede subir un PDF alterado;
si dos firmantes envían a la vez, un control de versión evita que se pisen). Se guarda la IP y la fecha.

### Firma del arrendador, vínculo con el huésped y copia por correo

- **Arrendador (propietario):** es un rol más de firmante: puede firmar con su enlace igual que los demás
  (dibujando o subiendo imagen) o el admin puede cargar su firma desde **Firmas → "Cargar firma
  (imagen)"** (dibujada o subida), que se estampa en **el mismo recuadro** que se dibujó para el
  arrendador. En ese panel del admin la última firma usada se recuerda en el navegador para no repetirla
  en cada contrato. Lo hace la función `firma-admin` (solo administradores).
- **Vínculo con el huésped (sin copias):** al crear el contrato se puede elegir un huésped existente;
  si no, al completarse las firmas se busca el huésped con estadía vigente en esa habitación (solo si el
  correo del estudiante coincide, para no vincular a otra persona). Cuando están **todas** las firmas, el
  contrato aparece en la sección **Contratos** del huésped (admin y "Mi perfil") apuntando al **mismo PDF**
  (fila de `contratos` con `bucket = 'firmas'` y `firma_contrato_id`); no se duplica el archivo. En la lista
  de Firmas se puede vincular a mano a un huésped.
- **Copia por correo:** al completarse, si el huésped ya tiene su estadía (acuerdo activo) en el sistema, se
  envía solo a los correos de los firmantes + el huésped + los administradores. Asunto:
  `Acuerdo Firmado Leonel H105 21 Sep 26 - 20 May 27` (primer nombre del **estudiante en Firmas**, habitación
  del contrato, inicio y fin del acuerdo). **Si todavía no existe la estadía, no se envía** y queda pendiente:
  el admin la envía con **"Enviar copia por correo"** desde Firmas o desde el detalle del huésped (sección
  Contratos) — `firma-copia`. Se puede reenviar.

### Puesta en marcha

1. Migraciones `0018_firmas.sql` (tablas `firma_contratos`, `firma_firmantes`, `firma_campos` y bucket
   privado `firmas`) y `0019_firmas_vinculo_huesped.sql` (vínculo con el huésped y envío de la copia):

   ```bash
   npx supabase@latest db query --file supabase/migrations/0018_firmas.sql --linked
   npx supabase@latest db query --file supabase/migrations/0019_firmas_vinculo_huesped.sql --linked
   ```

2. Desplegar las funciones. Las del firmante van **sin** verificación de JWT (no tiene sesión; el token es la
   credencial); las del admin **con** JWT (valor por defecto). No necesitan secrets nuevos:

   ```bash
   supabase functions deploy firma-sesion --no-verify-jwt
   supabase functions deploy firma-enviar --no-verify-jwt
   supabase functions deploy firma-admin
   supabase functions deploy firma-copia
   supabase functions deploy notificar-contrato-huesped
   ```

3. Dominio `firmas.solestudiohab.com` (opcional pero recomendado): en Cloudflare → Workers & Pages →
   el proyecto de la app → **Custom domains → Set up a custom domain** → `firmas.solestudiohab.com`.
   Si el DNS está en Cloudflare, el registro CNAME se crea solo; si no, crea en tu proveedor un
   `CNAME firmas → <proyecto>.pages.dev`. Es el mismo sitio: en ese dominio, `/?t=<token>` abre
   directo la pantalla de firma.
4. En Cloudflare Pages → Settings → Environment variables, agrega
   `VITE_URL_FIRMAS=https://firmas.solestudiohab.com` y vuelve a desplegar. Con eso los enlaces
   copiados usan ese dominio; sin la variable usan el del sitio actual (siempre funcionan).
5. Logo: el girasol del encabezado de `/firmar` es un marcador de posición
   ([LogoGirasol.tsx](src/components/firmas/LogoGirasol.tsx)); el archivo explica cómo poner el real.

Prueba completa con dos firmantes: [docs/firmas-prueba-e2e.md](docs/firmas-prueba-e2e.md).

**Límites conocidos**: PDF de máximo 10 MB; páginas del PDF con rotación (`/Rotate`) no están
soportadas (la firma saldría girada); es una firma electrónica simple (imagen dibujada + fecha + IP).

**Fase 2 (no incluido)**: envío de los enlaces por correo/WhatsApp automático, recordatorios a quien no
ha firmado, sello de tiempo certificado y guardar el PDF firmado en "Mis contratos" del huésped.

## Crear un huésped desde el admin

Opción **Nuevo huésped** del menú del admin (`/admin/huespedes/nuevo`) para dar de alta a quien no
se registró por su cuenta y que igual le lleguen recordatorios, avisos y alertas (correo y, si tiene
número, WhatsApp; el push solo funciona cuando el huésped inicia sesión y lo activa). Pide correo,
nombres, habitación libre, fecha de ingreso, meses del acuerdo y WhatsApp (opcional), y puede enviarle
un correo para que establezca su contraseña.

La Edge Function [crear-huesped-admin](supabase/functions/crear-huesped-admin) crea el usuario
(confirmado, con contraseña aleatoria) y el alta automática crea huésped + acuerdo. Solo responde a
administradores (comprueba la tabla `admins`). Se despliega **con** verificación de JWT (por defecto):

```bash
supabase functions deploy crear-huesped-admin
```

No necesita secrets nuevos — reutiliza `RESEND_API_KEY` y `CORREO_REMITENTE`.

## Archivar huéspedes

Cuando un huésped se retira antes de tiempo, el admin usa **Archivar** en el detalle del huésped
(migración 0017): finaliza su acuerdo activo (la habitación queda libre), desactiva la cuenta y la
marca como archivada, conservando todo el historial. Un huésped archivado no recibe correos, push
ni WhatsApp (los cron solo consideran acuerdos activos; el correo del contrato también lo omite) y
no puede crearse un acuerdo por su cuenta. Se oculta del panel salvo que se marque "Mostrar
huéspedes archivados". **Restaurar** lo saca del archivo; para que vuelva a operar se usa
"Corregir y reactivar" o "Crear nuevo acuerdo" (ambos lo desarchivan automáticamente).

## Recordatorios, mora y aviso de basura por cron (Fase 4)

Dos Edge Functions programadas con `pg_cron` (zona horaria del servidor: UTC; los horarios de
abajo son 7:00 a.m. en Colombia, `America/Bogota`, UTC-5):

- **[cron-recordatorios-pago](supabase/functions/cron-recordatorios-pago)** — todos los días.
  Por cada mes sin comprobante cargado/verificado: día de pago +2 días → recordatorio; +6 días →
  mora (también por **WhatsApp**); +10 días → recordatorio adicional **solo por WhatsApp**. El
  WhatsApp requiere número registrado y autorización del huésped. Si ya se cumplieron los meses del acuerdo, lo marca `finalizado`, desactiva al
  huésped y envía el aviso de fin de acuerdo.
- **[cron-aviso-basura](supabase/functions/cron-aviso-basura)** — martes, jueves y sábado. Avisa a
  todos los huéspedes activos que hoy es día de sacar la basura.

Cada notificación se envía por **correo**, **push** (si el huésped activó notificaciones en su
perfil), **WhatsApp** (si tiene número registrado y está configurado — ver sección siguiente) y
queda registrada en el centro de notificaciones **dentro de la app** (`/notificaciones`).

### Desplegar

```bash
supabase functions deploy cron-recordatorios-pago
supabase functions deploy cron-aviso-basura
supabase secrets set \
  CRON_SECRET=<una-cadena-aleatoria-larga, p. ej. `openssl rand -hex 32`> \
  VAPID_PUBLIC_KEY=<generada abajo> \
  VAPID_PRIVATE_KEY=<generada abajo> \
  VAPID_SUBJECT=mailto:notificaciones@solestudiohab.com
```

`CRON_SECRET` es un secreto propio (no de un tercero) que solo conoce el llamado del cron —
protege la función para que nadie más pueda invocarla desde afuera.

### Generar las llaves VAPID (para notificaciones push)

```bash
npx web-push generate-vapid-keys
```

La llave **pública** va también en el frontend, como `VITE_VAPID_PUBLIC_KEY` en `.env` (ver
`.env.example`). La llave **privada** solo como secret de las Edge Functions — nunca en el
frontend.

### Programar los cron jobs

Requiere las extensiones `pg_cron` y `pg_net` (la migración 0005 intenta crearlas; si el proyecto
no lo permite por SQL, actívalas manualmente en Database → Extensions). Luego, en el SQL Editor
(reemplazando `<project-ref>`, `<anon-key>` y `<cron-secret>` por los valores reales del proyecto):

```sql
select cron.schedule(
  'recordatorios-pago-diario',
  '0 12 * * *',
  $$
  select net.http_post(
    url := 'https://<project-ref>.supabase.co/functions/v1/cron-recordatorios-pago',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <anon-key>',
      'x-cron-secret', '<cron-secret>'
    ),
    body := '{}'::jsonb
  );
  $$
);

select cron.schedule(
  'aviso-basura-mar-jue-sab',
  '0 12 * * 2,4,6', -- martes, jueves, sábado
  $$
  select net.http_post(
    url := 'https://<project-ref>.supabase.co/functions/v1/cron-aviso-basura',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <anon-key>',
      'x-cron-secret', '<cron-secret>'
    ),
    body := '{}'::jsonb
  );
  $$
);
```

> El header `Authorization` con la llave anónima es obligatorio: Supabase exige un JWT válido a
> nivel de plataforma antes de que la función reciba la petición, independiente de nuestro propio
> `x-cron-secret`. La llave anónima es pública (la misma de `VITE_SUPABASE_ANON_KEY`), no es un
> secreto.

El archivo [0006_cron_jobs.sql](supabase/migrations/0006_cron_jobs.sql) trae la misma programación
con marcadores — no lo pegues tal cual sin reemplazarlos primero.

## Resumen de mora para el administrador (control cada 2 días)

**[cron-resumen-mora-admin](supabase/functions/cron-resumen-mora-admin)** le envía por correo a
**todos los administradores** (tabla `admins`) una tabla de control cada 2 días con los huéspedes
en mora: habitación, nombre, y el mes/fecha de su **último pago cargado** en el sistema (para ver
de un vistazo hace cuánto no suben comprobante). Si nadie está en mora, igual llega el correo
confirmando eso — la cadencia fija sirve para saber que el cron sigue corriendo.

"En mora" usa la misma regla que la columna "Estado de pago" del panel admin: si un mes anterior
quedó vencido, sigue contando como mora aunque ya haya empezado un mes nuevo (no se resetea a
"pendiente" solo por cambiar de mes).

### Desplegar

```bash
supabase functions deploy cron-resumen-mora-admin
```

No necesita secrets nuevos — reutiliza `CRON_SECRET`, `RESEND_API_KEY` y `CORREO_REMITENTE` ya
configurados para los otros cron jobs.

### Programar (cada 2 días, 7:00 a.m. Colombia)

En el SQL Editor (reemplazando `<project-ref>`, `<anon-key>` y `<cron-secret>` por los valores
reales, igual que los otros cron jobs):

```sql
select cron.schedule(
  'resumen-mora-admin-cada-2-dias',
  '0 12 */2 * *',
  $$
  select net.http_post(
    url := 'https://<project-ref>.supabase.co/functions/v1/cron-resumen-mora-admin',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <anon-key>',
      'x-cron-secret', '<cron-secret>'
    ),
    body := '{}'::jsonb
  );
  $$
);
```

El archivo [0015_cron_resumen_mora.sql](supabase/migrations/0015_cron_resumen_mora.sql) trae esta
misma programación con marcadores.

## Avisos por WhatsApp (opcional)

Además de correo y push, `cron-aviso-basura` y `cron-recordatorios-pago` (a los +6 y +10 días) avisan por
**WhatsApp** a los huéspedes que tengan **número registrado y hayan autorizado** recibirlos. Sin los
secrets de abajo no se intenta ni se registra ningún envío; el resto de la app sigue igual.

### Esquema de dos números

- **Número nuevo (solo avisos):** se registra en la API de Meta. No se usa en la app de WhatsApp de
  un celular y **no se leen respuestas** en él (no hay webhook).
- **Número actual (conversaciones):** sigue en el celular como siempre. Las plantillas llevan en el pie
  "Para responder, escríbenos al <número actual>".

### Autorización del huésped (obligatoria)

Meta exige que el destinatario autorice. La casilla (nunca marcada por defecto) está en el registro y
en **Mi perfil**; el admin puede registrarla en el detalle del huésped y en "Nuevo huésped" si el
huésped la dio por otro medio. Se guarda en `huespedes.acepta_whatsapp` y su fecha en
`acepta_whatsapp_en` (la pone la base de datos). Los huéspedes que ya existían quedan sin autorizar.

### Resultado de cada envío

La fila de `notificaciones` (canal `whatsapp`) se crea **antes** de enviar: es el candado contra
duplicados. Después queda en `resultado` = `enviado` o `fallido`, con el motivo en `detalle_error`.
No hay cola de reintentos: lo que falla no se acumula. "enviado" significa que Meta aceptó el mensaje,
no que se haya entregado o leído.

```sql
select enviado_en, tipo, resultado, detalle_error
from notificaciones where canal = 'whatsapp' order by enviado_en desc limit 20;
```

### Qué se necesita del lado de Meta (no se puede hacer por código, requiere tu propia cuenta)

1. Portafolio comercial en Meta Business + una app con **WhatsApp** en
   [developers.facebook.com](https://developers.facebook.com/).
2. La SIM del número nuevo (no puede estar en uso en WhatsApp ni WhatsApp Business). Mantenla activa
   con recargas para poder volver a verificarla y que el operador no la reasigne.
3. [Registrar el número](https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/registration):
   agregarlo en WhatsApp Manager con nombre visible "Sol Estudio HAB", verificarlo por SMS o llamada y
   activarlo con la llamada `/register` de la API (PIN de 6 dígitos).
4. Agregar un método de pago (las plantillas se cobran por mensaje).
5. Generar un **token permanente** (usuario del sistema) con `business_management`,
   `whatsapp_business_messaging` y `whatsapp_business_management`, y copiar el **Phone Number ID**.
6. Crear y enviar a aprobación **3 plantillas**, categoría *Utility*, idioma **Español (es)**, con un
   botón "Visitar sitio web" (URL estática) a `https://pagos.solestudiohab.com/` y el pie de respuesta:
   - `aviso_basura` — sin variables. Debe ser solo informativo (un tono persuasivo la vuelve
     *Marketing*, más cara):
     > Hoy corresponde sacar la basura. La recolección se realiza los martes, jueves y sábados en la
     > mañana, especialmente para los residuos generados en la cocina.
   - `aviso_mora_6dias` y `recordatorio_pago_10dias` — `{{1}}` nombre, `{{2}}` habitación, `{{3}}`
     mes (llega como "Octubre 2026"). Las dos llevan en el texto el enlace para cargar el
     comprobante.

     `aviso_mora_6dias`:
     > Hola {{1}}, el pago de la habitación {{2}} correspondiente a {{3}} está en mora. Realiza el
     > pago y carga el comprobante en la app: https://pagos.solestudiohab.com/pagos
     > Si ya pagaste, súbelo para regularizar tu cuenta.

     `recordatorio_pago_10dias`:
     > Hola {{1}}, el pago de la habitación {{2}} correspondiente a {{3}} sigue sin comprobante
     > después de 10 días. Regulariza tu pago y carga el comprobante en la app:
     > https://pagos.solestudiohab.com/pagos

Si cambias los nombres de las plantillas, actualiza el `template:` en `cron-aviso-basura/index.ts` y
`cron-recordatorios-pago/index.ts`. La versión de la API está en
[whatsapp.ts](supabase/functions/_shared/whatsapp.ts) (`VERSION_API`); cada versión vence unos 2 años
después de publicarse.

### Configurar y desplegar

La migración `0020` va **antes** de las funciones (usan las columnas nuevas):

```bash
npx supabase@latest db query --file supabase/migrations/0020_whatsapp_resultado_consentimiento.sql --linked
supabase functions deploy cron-aviso-basura
supabase functions deploy cron-recordatorios-pago
supabase functions deploy crear-huesped-admin
supabase secrets set \
  WHATSAPP_TOKEN=<token permanente de Meta> \
  WHATSAPP_PHONE_NUMBER_ID=<phone number id de Meta>
```

## Páginas legales y consentimiento obligatorio

Cuatro páginas públicas (enlazadas en el pie de la app y desde el registro):

| Ruta | Contenido | Dónde se edita |
|---|---|---|
| `/politicas` | Políticas de uso de la plataforma | `src/pages/legal/PoliticasUso.tsx` |
| `/reglas` | Reglas de convivencia (texto del PDF «Acuerdos de convivencia») | `src/pages/legal/ReglasConvivencia.tsx` |
| `/proteccion-de-datos` | Tratamiento de datos personales (Ley 1581 de 2012) y cómo pedir la eliminación de datos (`#eliminar-datos`) | `src/pages/legal/ProteccionDatos.tsx` |
| `/cookies` | Almacenamiento del navegador (la app no usa cookies de publicidad ni analítica) | `src/pages/legal/PoliticaCookies.tsx` |

Los datos del responsable (correo, teléfono, ciudad) están en `src/lib/legal.ts`; si el negocio tiene razón
social, NIT o dirección, se agregan ahí y aparecen solos. **Son textos de partida: conviene que un abogado
los revise.** Para la app de Meta, la URL de la política de privacidad es
`https://pagos.solestudiohab.com/proteccion-de-datos` y la de eliminación de datos
`https://pagos.solestudiohab.com/proteccion-de-datos#eliminar-datos`.

**Aceptación obligatoria.** Para crear la cuenta hay que marcar dos casillas (nunca vienen marcadas): la
autorización de notificaciones por correo y WhatsApp y la aceptación de políticas, reglas y tratamiento de
datos. También se exige en el servidor (la migración `0021` hace fallar el alta si no vienen). Se guarda
`huespedes.version_politicas`, la fecha `acepta_politicas_en` (la pone la base de datos) y `origen_alta`
(`registro` o `admin`). Los huéspedes creados por la administración, o anteriores a esta versión, ven una
ventana para aceptar la primera vez que ingresan (no aparece en las páginas legales, para poder leerlas).

Cuando un documento cambie **de fondo**, sube `VERSION_LEGAL` en `src/lib/legal.ts`: a todos se les pedirá
aceptar de nuevo. Un arreglo de ortografía no lo necesita.

**Aviso de almacenamiento.** La app solo guarda en el navegador lo necesario (sesión y caché), así que el
aviso es informativo («Entendido») y no hay botón de rechazar. Si algún día se agrega analítica o
publicidad, hay que cambiarlo por un banner de consentimiento real que no cargue nada hasta que se acepte, y
actualizar `/cookies`.

Orden para publicarlo (la migración va **antes** de la web: la ventana de aceptación usa las columnas nuevas):

```bash
supabase functions deploy crear-huesped-admin
npx supabase@latest db query --file supabase/migrations/0021_aceptacion_politicas.sql --linked
# después: push y publicar la web en Cloudflare
```

## Lectura de información al iniciar un acuerdo

Cada acuerdo **nuevo** exige que el huésped lea y confirme los documentos activos del catálogo en sus primeros
**5 días**. El plazo cuenta desde el más tardío entre la fecha de ingreso y el día en que se creó el acuerdo
(ver `supabase/functions/_shared/lecturas.ts`). Los acuerdos que ya existían no se exigen
(`acuerdos.requiere_lecturas = false`). Sin documentos activos no se exige ni se avisa nada.

- **Catálogo:** el admin lo administra en `/admin/lecturas` (título, descripción, enlace a Drive u otra página, o
  una ruta de la app que empiece por `/`, orden y activo). En Drive, el archivo debe compartirse con «Cualquier
  persona con el enlace». Ahí mismo ve el avance de cada huésped.
- **Huésped:** en `/lecturas` abre cada documento (en otra pestaña) y pulsa «Ya lo leí»; el botón se habilita
  después de abrirlo. Queda en `acuerdo_lecturas` (acuerdo, documento, fecha y hora, y el título y enlace tal como
  estaban). No puede editarse ni borrarse desde la app; el admin puede borrar una fila para pedirla de nuevo.
- **Franja superior** en toda la app mientras falte algo (ámbar en plazo, roja vencido).
- **Avisos:** los envía `cron-recordatorios-pago` (el mismo cron diario de las 7:00 a. m.) por notificación en la
  app, correo, push y WhatsApp: todos los días durante el plazo y, vencido, cada 3 días mientras falte algo
  (`DIAS_ENTRE_AVISOS_VENCIDO`). El WhatsApp solo sale con autorización y número.
- **Plantilla de WhatsApp** (*Utility*, idioma `es`, mismo pie y botón que las demás), nombre `lectura_pendiente`,
  `{{1}}` nombre, `{{2}}` cantidad pendiente, `{{3}}` habitación:
  > Hola {{1}}, te faltan {{2}} documento(s) por leer y confirmar para completar tu proceso de ingreso a la
  > habitación {{3}}. Hazlo en la app: https://pagos.solestudiohab.com/lecturas

Orden para publicarlo: migración `0022` (y la `0021`) → funciones → web:

```bash
npx supabase@latest db query --file supabase/migrations/0022_lecturas_iniciales.sql --linked
supabase functions deploy cron-recordatorios-pago
# después: push y publicar la web en Cloudflare
```

## Reportes y respaldo (Fase 5)

- **Reportes del administrador** (`/admin/reportes`): resumen de pagados/en revisión/rechazados/
  pendientes/vencidos por mes, avance de cada huésped (meses verificados de los meses del acuerdo)
  y exportación a CSV (se abre bien en Excel).
- **Respaldo de comprobantes**: la Edge Function
  [respaldo-comprobantes](supabase/functions/respaldo-comprobantes) copia los archivos del bucket
  `comprobantes` a un bucket separado `comprobantes-respaldo` (solo lectura para administradores),
  de forma incremental — no vuelve a copiar lo que ya estaba respaldado. Desplegar y programar
  igual que las funciones de la Fase 4:

  ```bash
  supabase functions deploy respaldo-comprobantes
  ```

  ```sql
  select cron.schedule(
    'respaldo-comprobantes-semanal',
    '0 14 * * 0', -- domingo, 9:00 a.m. Bogotá
    $$
    select net.http_post(
      url := 'https://<project-ref>.supabase.co/functions/v1/respaldo-comprobantes',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer <anon-key>',
        'x-cron-secret', '<cron-secret>'
      ),
      body := '{}'::jsonb
    );
    $$
  );
  ```

- **Respaldo de la base de datos**: esto no se puede automatizar por código, hay que verificarlo en
  el dashboard. En **Database → Backups**, Supabase hace un backup diario automático en los planes
  pagos (Pro en adelante), con una retención configurable; en el plan gratuito **no hay backups
  automáticos** ni point-in-time recovery. Antes de operar con huéspedes reales, definir:
  - Si el proyecto pasará a un plan pago (recomendado) para tener backups diarios, o
  - Un respaldo manual periódico con `supabase db dump --linked` guardado fuera de Supabase.

## Pruebas (Fase 6)

Ver también [PLAN-DE-PRUEBAS.md](PLAN-DE-PRUEBAS.md) (matriz de casos por historia de usuario) y
[CHECKLIST-DISPOSITIVOS.md](CHECKLIST-DISPOSITIVOS.md) (pruebas manuales en Android/navegadores).

### Unitarias

```bash
npm test              # corre una vez
npm run test:watch    # modo watch
npm run test:coverage # con reporte de cobertura
```

Cubren la lógica de negocio pura en `src/lib/` (calendario de pagos, cálculo de estado por mes,
validación de archivos) — 100% de cobertura en esos módulos. No cubren `push.ts`/`supabase.ts`/
`csv.ts` (envoltorios delgados de APIs del navegador/Supabase, ya ejercitados por las pruebas E2E
y manuales).

### Seguridad (RLS) — contra el proyecto real

```bash
npm run test:seguridad
```

Requiere las cuentas de prueba reales en `.env` (`HUESPED_PRUEBA_EMAIL/PASSWORD`,
`ADMIN_PRUEBA_EMAIL/PASSWORD`) — si faltan, la suite se omite en vez de fallar. Verifica que un
cliente sin sesión y un huésped no puedan leer datos ajenos, escalar a administrador, ni marcar su
propio pago como verificado. Ver [tests/seguridad.test.ts](tests/seguridad.test.ts).

### End-to-end (Playwright) — contra la app real corriendo en local

```bash
npx playwright install chromium  # una sola vez
npm run test:e2e
```

Requiere `npm run dev` corriendo (o lo levanta solo) y las mismas cuentas de prueba del punto
anterior. Cubre: rutas protegidas, validaciones del formulario de registro, calendario y carga de
comprobantes, panel admin (verificar pago) y reportes.

> **Dato de las pruebas de carga de comprobantes:** como corren contra el proyecto Supabase real
> (no hay una base de datos de prueba desechable por corrida), buscan dinámicamente un mes del
> acuerdo de la cuenta de huésped de prueba que todavía no tenga comprobante. El acuerdo de prueba
> tiene un número fijo de meses — después de suficientes corridas, todos quedan verificados y esa
> prueba empieza a omitirse (no falla) hasta que se le dé un nuevo acuerdo a la cuenta de prueba
> (fecha de ingreso más reciente o más meses) desde el panel admin.

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Verificación de tipos + build de producción (genera la PWA) |
| `npm run preview` | Servir el build de producción localmente |
| `npm run lint` | Linter (oxlint) |
| `npm test` / `test:watch` / `test:coverage` | Pruebas unitarias (Vitest) |
| `npm run test:seguridad` | Pruebas de RLS contra el proyecto real |
| `npm run test:e2e` | Pruebas end-to-end (Playwright) |

## Estructura

```
src/
  components/   Layout y componentes compartidos
  pages/        Pantallas (Inicio, Ingresar, Registro, …)
  lib/          Cliente de Supabase y utilidades
  sw.ts         Service worker (notificaciones push)
supabase/
  migrations/   Esquema de BD versionado (tablas, RLS, Storage)
  functions/    Edge Functions (correo al admin, crons, respaldo)
public/
  icons/        Íconos de la PWA (instalación en Android)
```

## Seguridad

- Base de datos única con **Row Level Security**: cada huésped solo accede a su
  propia información; el rol administrador se gestiona en la tabla `admins`.
- Comprobantes en bucket **privado** (`comprobantes/{huesped_id}/AAAA-MM.ext`),
  accesibles solo con URL firmada temporal.
- Sin secretos en el frontend: solo la URL y la llave anónima pública de Supabase.

## Segunda clave del administrador (Google Authenticator)

Además de la contraseña, la cuenta de administrador pide el código de 6 dígitos del autenticador (segundo
factor TOTP de Supabase) apenas inicia sesión, en cada navegador o equipo, y queda abierta 1 hora. Lo exige la base de datos (`es_admin()`, migración 0025),
no solo la pantalla; las funciones de servidor del administrador preguntan a la misma regla.

Orden para activarlo (**importa**: el autenticador se registra antes del candado):

```bash
npx supabase db query --linked --file supabase/migrations/0024_cuenta_admin.sql
npx supabase functions deploy crear-huesped-admin firma-admin firma-copia
# publicar la web, entrar a /admin y registrar el autenticador
npx supabase db query --linked --file supabase/migrations/0025_segunda_clave_admin.sql
```

Antes de la 0025, comprobar que la cuenta admin tenga exactamente un factor verificado (el propio):

```sql
select u.email, f.status, f.created_at from auth.mfa_factors f join auth.users u on u.id = f.user_id;
```

**Si se pierde el celular:** usar la clave guardada al registrar (se agrega a mano en otro autenticador). Si
no se guardó: cambiar la contraseña de la cuenta desde el panel de Supabase, borrar el factor y registrar uno
nuevo enseguida.

```sql
delete from auth.mfa_factors where user_id = (select id from auth.users where email = '<correo del admin>');
```

## KPIs (`/admin/kpis`, solo administrador)

Tablas de ingresos (habitación × mes) y pagos del negocio (mes × concepto, con notas), y los indicadores
TO, RDR, ALOS, IEO, CMU, REM, NOI, ROI (acumulado y del año) y Payback.
La inversión inicial es un solo dato del proyecto (pestaña Datos). Las fórmulas están en `src/lib/kpis.ts`.

- Un valor digitado en una celda de ingresos manda; si no hay, entran solos los comprobantes
  verificados de ese mes, por el valor mensual asignado a cada acuerdo.
- La habitación 301 (pruebas) no cuenta.
- Requiere la migración `supabase/migrations/0023_kpis.sql` (aplicarla antes de publicar la web).
- **El repositorio es público:** las cifras del negocio no se suben. La carga inicial va en
  `datos-privados/` (ignorada por git) y se aplica una sola vez.
