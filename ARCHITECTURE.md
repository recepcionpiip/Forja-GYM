# Arquitectura

## Cierre y sustitución de ejercicios 0.8.3

`domain/exercise-actions.ts` deriva cumplimiento desde series y valida sustituciones contra la sesión actual y las alternativas del motor. Bloquea sesiones inactivas, métodos especiales, duplicados y series completadas; reemplaza sólo el ejercicio elegido con resultados vacíos. `ExerciseReplacement` presenta las opciones sin modificar datos. `Workout` mantiene únicamente expansión/selector como estado de interfaz; no persiste un segundo indicador de cumplimiento. El borrador de IndexedDB continúa siendo autoridad y los programas/historial quedan intactos. Sin migración de esquema ni llamadas remotas adicionales.

React + TypeScript estricto + Vite + Tailwind CSS. Aplicación cliente local-first. El motor es una biblioteca de funciones puras independiente de React y de IndexedDB. Sin cuentas de usuario ni APIs pagas; avisos remotos opcionales con credencial por dispositivo.

## Capas y contratos

Corrección 0.8.1: `server/transport.ts` usa `redirect: manual`; con compatibility_date 2026-12-01, `error` no está habilitado y falla antes del envío. `scripts/check-worker-runtime.mjs` arranca workerd local con claves sintéticas, ejecuta cifrado real y construcción de Request con las opciones de producción, sin contactar a un proveedor. CI lo ejecuta además de mocks. POST /test repetido devuelve 200/`alreadyScheduled` conservando el vencimiento; errores estructurados distinguen validación, cuota y almacenamiento. Logs sólo contienen códigos HTTP y constantes operativas, sin suscripciones ni credenciales.

Avisos 0.8: `src/notifications/` deriva sólo vencimientos desde el último borrador guardado. Configuración/credencial aleatoria de 256 bits en localStorage separado de AppData, cola persistente de última revisión y solicitudes serializadas con keepalive. Reintento cada 30 segundos mientras la app ejecuta y en online/visibilitychange/pagehide; el servidor no depende de estos intervalos para disparar. Permiso solicitado desde el toque antes de cualquier espera. La suscripción se publica sólo tras permiso explícito.

`server/` despliega en Workers Free con un Durable Object SQLite por hash SHA-256 de credencial. Bearer no se almacena en servidor. CORS fijo; destinos push HTTPS limitados a Apple, FCM y Mozilla, redirecciones bloqueadas. Cuerpos ≤4 KiB, esquemas estrictos, revisión creciente, altas limitadas por IP en el borde (sin almacenar IP en la base), solicitudes por dispositivo y máximo 120 intentos de avisos/día. La credencial es una capacidad secreta; no se publica/exporta.

Una alarma ejecuta el vencimiento más próximo entre inactividad, descanso, prueba y expiración. Eventos marcados antes del envío evitan repeticiones por reejecución; 429/5xx explícitos se reintentan como máximo dos veces dentro de vigencia. Resultados de red ambiguos no se reintentan. No garantiza entrega exactamente una vez ni horario exacto. TTL 60 s descanso/prueba y 300 s inactividad. Destinos 404/410 y suscripciones inactivas 30 días se eliminan. AES128GCM/VAPID mediante `@block65/webcrypto-web-push`, claves en Cloudflare Secrets. Sin logs de aplicación ni telemetría propia.

`scripts/push-sw.js` se incorpora al worker de caché: cada push muestra una notificación visible; el toque enfoca/abre sólo el scope propio y consulta el borrador. El servidor nunca modifica sesiones ni afirma una pausa ya persistida. IndexedDB reconcilia la inactividad al volver. Live Activities/contador nativo de pantalla bloqueada queda fuera de la PWA.

Inactividad 0.7.5: inactivity.ts reconcilia sesiones activas usando lastActivityAt + 15 minutos (nunca antes de runningSince). Conserva el tiempo acumulado y suma sólo hasta el corte, fija idlePausedAt y elimina runningSince/restEndsAt. useAppData reconcilia al cargar/importar, cada segundo y en focus/pageshow/visibilitychange, escribiendo únicamente al cambiar estado. Las marcas se guardan junto con datos reales; eventos visuales y navegación no cuentan. App registra cambios de sesión/caminata vinculada; entradas tardías conservan datos pero no reactivan el reloj. Resume explícito limpia el aviso y comienza un tramo nuevo; doble toque no resetea una sesión ya activa. Finalización de pausa automática pasa por revisión de minutos/fin, usando el corte como referencia editable. Sin push, alarmas de fondo ni temporizadores del service worker.

Duración 0.7.4: session-timing.ts valida corrección explícita de minutos/finishedAt y detecta borradores que requieren revisión (>180 min activos o cambio de fecha local). SessionTimingEditor comparte formulario de finalización e historial con datetime-local convertido a ISO UTC. App finaliza/corrige sobre el estado vigente por ID, sin duplicar ni modificar series. El guardado mantiene los errores/reintentos del repositorio. Estadísticas, continuación y recuperación consumen el fin corregido; no hay temporizador de inactividad ni sincronización externa.

Actualizaciones 0.7.3: Perfil consulta al montarse y al recuperar conexión. Informa metadatos durante la descarga, ignora resultados tras desmontarse y nunca activa automáticamente. El precache usa Request con cache reload e integridad SHA-256 por archivo: un recurso inconsistente rechaza la instalación. Navegación cache-first desde el paquete validado activo, evitando HTML HTTP antiguo combinado con assets nuevos. Tras activación explícita se espera que el controller de esta ventana responda con el build esperado antes de recargar. Pruebas con HTML HTTP cacheable, dos builds reales, segunda ventana abierta y error de integridad. FORJA_RELEASE_VERSION es un override de compilación sólo usado en el segundo bundle de pruebas; producción toma package.json.

Ficha 0.7.3: GuideDialog nativo y portaled compartido por biblioteca y miniaturas. Cabecera fuera del scroll, cuerpo desplazable, insets safe-area en cuatro lados y foco atrapado/restaurado. Las alternativas reinician el scroll y enfocan Cerrar. Vidrio CSS y fondos difuminados con fallback opaco; no escribe en IndexedDB.

Apariencia 0.7.2: `src/glass.css` carga después de los estilos estructurales para aplicar el material sólo a controles y navegación; no altera el estado ni los eventos. `brand.svg?no-inline` produce un asset con hash de contenido y el mismo recurso se referencia en index.html para favicon. Evita que un service worker anterior sirva el SVG verde de la URL estática antigua junto con un bundle actualizado. Iconos PNG azules con rutas nuevas; todo se incluye en el precache existente, sin desregistro ni limpieza de datos personales.

Continuidad 0.7.1: `src/domain/continuation.ts` deriva la próxima sesión del historial finalizado con series realizadas, por `finishedAt`. Reconoce versiones equivalentes por split y secuencia ordenada de nombres de días de fuerza; no compara UUID regenerados ni exige haber empezado en el primer día. Ante una estructura distinta requiere selección desde Rutinas. Inicio prioriza el borrador y explica el origen de la siguiente sesión; los filtros de recuperación siguen aplicándose al iniciar.

Actualizaciones 0.7: Vite inyecta versión y un identificador único de compilación, y emite `app-version.json`. `src/pwa/update.ts` consulta ese recurso del mismo origen sin caché y solicita `registration.update()`. Espera instalación completa y confirma el identificador del worker por MessageChannel antes de ofrecer activación. El service worker sólo ejecuta `skipWaiting()` al recibir la acción explícita `FORJA_ACTIVATE_UPDATE`; no activa al descargar. `AppUpdate` vive en Perfil, bloquea instalación con guardado pendiente/error o sesión activa, y recarga al activar. No desregistra workers ni borra IndexedDB. Los errores/tiempos límite permiten reintentar. La prueba funcional sirve dos compilaciones reales desde un servidor local aislado.

Guías visuales 0.6: `src/visuals/exercise-guides.ts` asocia IDs a leyendas; `public/exercise-art/*.webp` contiene recursos locales precacheados por el service worker. `ExerciseIllustration` renderiza imágenes con texto alternativo, `ExerciseGuide` comparte ficha ampliada y botón táctil entre Biblioteca/Rutinas/Workout. El diálogo no escribe en AppData. `BodyMap` separa el modo de volumen del resaltado anatómico cualitativo, evitando etiquetar músculos de una ficha como series. Fuentes y prompts en `EXERCISE_ART.md`. Sin peticiones externas ni dependencia de generación en tiempo de uso.

- `src/domain/types.ts`: contratos serializables versionados.
- `src/domain/methods.ts`: catálogo de métodos, metas/descansos por tramo, elegibilidad y transformación inmutable de una sesión. Comparte los topes de volumen del motor y conserva la prescripción original. Métodos especiales sólo por elección explícita; versión de protocolo independiente del esquema de almacenamiento.
- `src/domain/exercises.ts`: biblioteca original y metadatos.
- `src/domain/focus.ts`: grupos protagonistas y familias complementarias, compartidos entre generación y validación de respaldos para impedir coberturas falsas.
- `src/domain/walking.ts`: asignación conservadora de minutos de caminata sobre el tiempo remanente. `src/domain/day-walk.ts`: corrección idempotente y eliminación acotada del registro diario enlazado, sin alterar cardio manual ni sesiones de fuerza.
- `src/domain/engine.ts`: generación, restricciones, volumen y progresión explicables.
- La generación 0.3 reserva el trabajo sobre toda la semana y produce metadatos de énfasis/foco para la UI. El desglose directo/indirecto se calcula en el dominio; la interfaz no inventa cuotas ni decide cargas. Las preferencias de piernas/todo el cuerpo reutilizan el contrato de prioridades.
- `src/domain/session.ts` y `set-budget.ts`: preparación con historial reciente y control de series adicionales, sin deshacer recortes de recuperación.
- `src/domain/metrics.ts`: fechas locales, duración y métricas sin confundir repeticiones con segundos.
- `src/data/repository.ts`: IndexedDB, validación y respaldos atómicos. No almacenar información clínica en logs.
- `src/components`: interfaz de perfil/sesión y visualizaciones.
- `src/App.tsx`: navegación, coordinación y estado; ninguna regla científica escondida en componentes.
- `src/data/useAppData.ts`: serializa escrituras y toma un bloqueo de edición por origen cuando Web Locks está disponible.
- `public`: manifest, service worker e iconos autocontenidos.

## Flujo

Perfil validado → motor puro → plan versionado → copia de sesión → borrador persistido → sesión finalizada → métricas y recomendaciones. Cambiar un plan no cambia el historial. Persistencia: instantánea versionada en una transacción IndexedDB; API asíncrona reemplazable por repositorios por entidad en una versión futura. Fotos locales con tamaño limitado; respaldo incluye fotografías.

## Sincronización futura

Entidades con UUID y fechas ISO. Agregar adaptador remoto opt-in, cola outbox, revisión por entidad y resolución de conflictos; nunca usar última escritura gana para series sin registro de versiones. La v0.1 no implementa sincronización. Almacenamiento local puede ser eliminado por el navegador: exportar respaldos; solicitar persistencia cuando esté disponible.

## Seguridad y ciclo de vida

Importación validada íntegramente antes del reemplazo. React escapa texto; sin HTML arbitrario. Service worker sólo cachea recursos del mismo origen; actualización versionada, sin telemetría propia. Borradores escritos al editar, cronómetro por fecha absoluta. HTTPS en producción y localhost en desarrollo. El backend opcional recibe identificadores de suscripción y horarios, nunca perfil ni registros deportivos; Cloudflare y el proveedor push procesan metadatos de transporte necesarios.

## Verificación

Vitest para dominio y repositorio con fake-indexeddb; Playwright para recorrido de alta, entrenamiento, persistencia y offline en build servido localmente. Emulación iPhone y Android no sustituye validación física. CI GitHub Actions: instalación reproducible, tests y build; publicación GitHub Pages separada y manual.

Superseries: módulo de dominio `supersets.ts` valida pareja, transformación atómica y secuencia. `methods.ts` incluye tempo y su duración. UI aplica cambios explícitos al borrador; repositorio valida estructura y conserva historial/respaldos. No hay automatización por sexo ni nuevos servicios externos.

`SetNumberInput` separa texto transitorio del valor numérico del borrador. Preserva el eco de las pulsaciones propias y sincroniza cambios externos de carga. El almacenamiento y las reglas de entrenamiento no cambian.

## Cierre con estiramientos (0.10)

`domain/stretching.ts` contiene catálogo y funciones puras de selección/duración, independientes del motor de fuerza. `StretchingCard` consume esa selección en Rutinas y Workout, con modal `MovementDialog` compartido con las guías de ejercicios. Los WebP de `public/stretch-art/` entran en el precache estático. La selección se recalcula desde el perfil y día/sesión actuales; no hace solicitudes externas ni modifica planes.

## 0.11.0 — Selección manual de día

`trainingContinuation` conserva la sugerencia derivada del historial y resuelve el día elegido sobre el plan vigente. Inicio utiliza ese mismo día para mostrar la ficha y preparar la sesión. La aplicación guarda la elección con el resto del estado local y la quita en la misma escritura que guarda la sesión terminada o el plan nuevo. Un borrador conserva prioridad.

## 0.10.1 — elección de recuperación

0.10.2 añade modo `reduced/full`, indicador `needsDiscomfortReview` y declaración explícita sobre molestias anteriores. El modo completo evita los recortes heurísticos de preparación; la recomendación permanece. `restorePlannedSets` sólo transforma borradores voluntarios reducidos vinculados al día original, conserva posición de sustituciones y datos de cada serie, agrega pendientes y rechaza sesiones finalizadas o síntomas actuales. Persistencia mediante campos opcionales, sin migración destructiva.

`prepareSession` devuelve `canOverrideRecovery` y acepta una opción explícita `allowRecoveryOverride`. Recalcula restricciones al iniciar. La UI separa síntomas actuales (estado transitorio, nunca genera sesión) de cansancio alto, ofrece la excepción sólo ante restricciones de recuperación y muestra el estado guardado al retomar. El dominio sigue rechazando síntomas y días inválidos incluso si recibe la opción directamente.
