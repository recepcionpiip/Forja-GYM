# Arquitectura

React + TypeScript estricto + Vite + Tailwind CSS. Aplicación cliente local-first. El motor es una biblioteca de funciones puras independiente de React y de IndexedDB. Sin autenticación ni APIs pagas.

## Capas y contratos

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

Importación validada íntegramente antes del reemplazo. React escapa texto; sin HTML arbitrario. Service worker sólo cachea recursos del mismo origen; actualización versionada, sin telemetría. Borradores escritos al editar, cronómetro por fecha absoluta. HTTPS en producción y localhost en desarrollo. El servidor no recibe datos personales.

## Verificación

Vitest para dominio y repositorio con fake-indexeddb; Playwright para recorrido de alta, entrenamiento, persistencia y offline en build servido localmente. Emulación iPhone y Android no sustituye validación física. CI GitHub Actions: instalación reproducible, tests y build; publicación GitHub Pages separada y manual.

Superseries: módulo de dominio `supersets.ts` valida pareja, transformación atómica y secuencia. `methods.ts` incluye tempo y su duración. UI aplica cambios explícitos al borrador; repositorio valida estructura y conserva historial/respaldos. No hay automatización por sexo ni nuevos servicios externos.

`SetNumberInput` separa texto transitorio del valor numérico del borrador. Preserva el eco de las pulsaciones propias y sincroniza cambios externos de carga. El almacenamiento y las reglas de entrenamiento no cambian.
