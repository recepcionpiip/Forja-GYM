# Avisos de FORJA

Cloudflare Workers Free con Durable Objects **SQLite** y alarmas. No requiere dominio pago ni plan Workers Paid. Al agotar cuota Free deja de atender; no contratar ampliaciones automáticamente. Cuenta fijada en wrangler.jsonc; quien clone debe cambiar account_id y APP_ORIGIN antes de desplegar.

## Publicación

Desde la raíz, Node 24 y pnpm 11.25:

```sh
pnpm install --frozen-lockfile
pnpm server:check
pnpm test
pnpm exec wrangler login --device
node scripts/setup-push-keys.mjs
pnpm server:deploy
pnpm exec wrangler secret bulk server/.dev.vars.json --config server/wrangler.jsonc
```

El script de claves no reemplaza claves existentes. `.dev.vars.json` está ignorado: conservar copia privada, nunca publicar ni incluir en respaldos. No rotar VAPID sin plan de resuscripción. Configurar `src/notifications/config.ts` con la URL pública del Worker y publicar después la PWA. `/config` entrega sólo clave pública. Wrangler almacena su autorización fuera del repositorio.

Servidor: https://forja-gym-notifications.forja-gym-recepcionpiip.workers.dev

`node scripts/check-push.mjs` comprueba el servicio público con suscripción sintética y la elimina; no envía notificaciones. Para navegador local usar configuración separada que permita localhost, sin cambiar producción. `pnpm server:dev` ejecuta Wrangler local; `pnpm server:check` verifica TypeScript. Tests unitarios simulan transporte/almacenamiento y funcionales simulan permiso/proveedor; no equivalen a entrega APNs real.

## Contrato

- CORS sólo APP_ORIGIN. OPTIONS preflight, GET /config clave pública.
- Resto de rutas: `Authorization: Bearer <64 caracteres hex aleatorios>`. SHA-256 identifica el objeto. No registrar credenciales en logs/URLs.
- POST /device: `{endpoint,keys:{p256dh,auth}}`. HTTPS Apple/FCM/Mozilla, claves base64url, sin campos personales. Altas aproximadamente 5/min/IP en cada ubicación Cloudflare.
- PUT /schedule: `{revision,idle,rest}`. UTC ms o null. Revisión mayor reemplaza; igual/menor no cambia. Horarios hasta 17 min desde servidor. Actividad/pausa/cancelación actualizan el par completo.
- POST /test: prueba a 15 s. DELETE /device: elimina alarmas y suscripción. Máximo aproximado 120 solicitudes/min/dispositivo, 120 intentos push/día por objeto.
- Descarta descansos/pruebas demorados más de 1 min, inactividad más de 5. TTL equivalente. Suscripciones sin actualizar horarios expiran a 30 días. 404/410 eliminan registro; 429/5xx hasta dos reintentos; fallos ambiguos no se reintentan para evitar duplicación.

No garantiza entrega exactamente una vez: conectividad y Enfoque pueden demorar/suprimir mensajes. Cancelar offline no retira mensajes entregados o pendientes remotos. El servidor no modifica IndexedDB; el recordatorio no afirma que la pausa ya se guardó.

## Verificación física

2026-12-11: después de corregir `redirect: error` a `manual`, se observó Apple 201 y el usuario confirmó recepción con iPhone bloqueado. La corrección no requiere cambiar VAPID ni renovar permisos. `pnpm test:server:runtime` verifica cifrado y opciones de producción en workerd local con claves sintéticas; no envía mensajes. Logs operativos sólo muestran códigos de estado, nunca headers/cuerpos/credenciales.

PWA instalada en iPhone → Perfil → Activar avisos → permitir. Enviar prueba, bloquear y esperar. Después comprobar descanso real, +30 s, cerrar descanso, pausa, finalización, 15 min sin actividad y toque del aviso. Debe volver al borrador sin reanudarlo. Probar sin conexión y bajo Enfoque. Registrar estos resultados separados de los tests automáticos.

Contador continuo en pantalla bloqueada requiere ActivityKit/WidgetKit y app nativa iOS. No existe en esta PWA ni se emula con notificaciones repetidas.
