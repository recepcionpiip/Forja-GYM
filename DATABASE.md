# Estructura de datos v1

0.8 no cambia AppData ni el esquema de respaldos. `localStorage['forja-push-v1']` es exclusivo del dispositivo: enabled, preferencias idle/rest, token aleatorio, revisión monotónica, último objetivo y solicitud pendiente. No se exporta/importa con datos personales ni se comparte entre celulares. Borrar datos primero cancela la suscripción remota (requiere conexión cuando existe).

Durable Object SQLite: registro `device` con endpoint/keys de suscripción, revisión, jobs `{kind,at,due,attempts}`, expiración, últimas 64 claves de envío y contador diario. Ningún nombre, ID de sesión, ejercicio, carga, imagen, email ni dato médico. Hash del bearer como nombre del objeto, sin guardar el bearer. Alarmas sólo hasta 17 minutos desde solicitud (margen de reloj); suscripción expira a 30 días sin actualización de horarios. Sin réplicas de AppData ni sincronización. Claves VAPID permanecen en Secrets, fuera del repositorio.

0.7.5: Session incorpora lastActivityAt e idlePausedAt opcionales, números finitos no negativos en milisegundos UTC. El primero registra interacción y el segundo el corte por inactividad. Respaldo/exportación los conservan. Esquema 1 compatible: borrador activo sin lastActivityAt comienza vigilancia al cargar/importar sin inferir actividad histórica; sesiones terminadas no se migran. Pausa automática elimina runningSince/restEndsAt; continuar limpia idlePausedAt, finalizar también. No se altera el registro de series.

0.7.4: corrección explícita de elapsedSeconds y finishedAt sobre Session existente; startedAt y ejercicios se conservan. Se reutiliza el esquema 1 y los respaldos sin nuevos campos. El historial sigue siendo único por ID. La duración editada debe ser positiva, finita, <=604800 segundos y caber entre inicio y fin; fin no futuro. El instante de corrección no reemplaza el instante de entrenamiento.

0.7.3: sin migración ni modificación de perfiles, rutinas o sesiones. Estado de actualización y apertura de fichas son transitorios. La caché verificada contiene recursos públicos; IndexedDB y respaldos personales no se eliminan.

Apariencia 0.7.2: sin cambios de datos ni migración. La marca, el material CSS y los iconos son recursos de la aplicación; no se guardan en los respaldos personales.

Continuidad 0.7.1: sin cambios de esquema, migración ni contador adicional. La siguiente sesión se reconstruye con `sessions.finishedAt`, `planId`, `dayId` y las versiones conservadas en `plans`. Exportación/importación mantienen la misma posición; nunca se agregan sesiones ficticias para completar días anteriores.

Actualización de aplicación 0.7: conserva el esquema y los datos de IndexedDB. La marca `forja-update-return` en sessionStorage sólo indica volver a Perfil después de la recarga; se consume al iniciar y no forma parte del respaldo. Versión/build del software no se confunden con versiones de planes.

Guías visuales 0.6: imágenes estáticas vinculadas al ID del catálogo; no se guardan en IndexedDB ni se incluyen en respaldos personales. Sin migración de esquema. Sesiones y rutinas existentes muestran la guía actual por exerciseId; abrir/cerrar la ficha no modifica resultados. El service worker conserva los archivos para uso offline.

Base IndexedDB `forja-gym`, versión 1; object store `state`, clave `app`. Instantánea atómica `AppData` validada con Zod. Fechas de sesión ISO UTC; medidas/cardio `YYYY-MM-DD` local. Peso en kg, altura/perímetros en cm, descanso en segundos. Ejercicios estáticos versionados en el código.

| Entidad      | Contenido y vínculos                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Profile      | UUID, edad adulta, datos antropométricos, objetivos, experiencia, días, tiempo, equipo, restricciones y preferencias            |
| Plan         | UUID, copia del perfil, días, prescripciones, razones, advertencias, fecha de revisión; versiones anteriores conservadas        |
| Prescription | ejercicio, series, rango de repeticiones o segundos, RIR, descanso; sin carga inicial inventada                                 |
| Session      | vínculo a plan/día, copia de nombres y prescripciones, series reales, estado, timestamps, tiempo activo, preparación, molestias |
| LoggedSet    | UUID, kg, repeticiones/segundos, RIR, técnica, dolor, completada; cero repeticiones es una entrada sin completar                |
| Measurement  | UUID, fecha local, peso/perímetros opcionales y foto data URL opcional                                                          |
| CardioLog    | UUID, fecha local, modalidad, duración e intensidad                                                                             |
| AppData      | schemaVersion, perfil, planes, plan activo, sesiones terminadas, borrador, medidas, cardio, updatedAt                           |

## Métodos optativos — ampliación compatible 0.2

Antes de implementar se mantiene `schemaVersion: 1` y se agregan campos opcionales: `Prescription.method` (`standard`, `ladder`, `bilbo`; ausencia = tradicional), `methodVersion: 1` obligatorio para métodos especiales y `reduced` para conservar el motivo de un recorte de dosis. `SessionExercise.basePrescription` guarda la prescripción tradicional de origen. Los programas siguen siendo tradicionales; el método se elige en una sesión concreta. No se cambian datos anteriores.

En versión de método 1, escalera conserva cinco `LoggedSet` (metas 3/4/5/6/7 y descansos 15/15/15/15/90), y Bilbo conserva el número de series de origen, con la primera meta 15–50 y descanso 180. Las metas se derivan del método/versionado; las repeticiones registradas siempre son reales, inicialmente cero. Los métodos especiales requieren base del mismo ejercicio, estructura fija y versión conocida. Importar un método desconocido, sin base o con tramos incompletos en su estructura se rechaza antes de escribir; una sesión parcial válida conserva los tramos pendientes con `completed=false`. Se admite sólo un ejercicio especial por sesión.

Aceptación: cargar respaldos anteriores sin campos nuevos, roundtrip IndexedDB/JSON de ambos métodos y borradores con temporizador, rechazo atómico de metadatos incoherentes. Gráficos, récords de carga e historial identifican el método; la doble progresión no mezcla protocolos.

## Foco muscular — ampliación compatible 0.3

`PlanDay.emphasis?` distingue `adaptation`, `strong`, `light` y `recovery`. `PlanDay.focus?` contiene hasta tres bloques, con nombre, músculos principales, objetivo de hasta tres ejercicios, IDs realmente incluidos y nota opcional sobre recortes. Son campos opcionales del esquema 1: los programas previos se muestran como fuerza/recuperación sin inventar focos ni recalcular su historial.

Antes de importar, validar énfasis conocido y coherente con el tipo de día, IDs únicos incluidos en la sesión planificada y un músculo principal compatible; la cantidad real no supera el objetivo. El nombre y los músculos deben identificar un grupo canónico de `focus.ts`, con una familia distinta por variante. Tres presses equivalentes no se admiten como tres variantes complementarias. Las preferencias de todo el cuerpo o piernas/glúteos usan `Profile.priorities`, sin campo nuevo. El desglose directo/indirecto es derivado, no persistido como medición.

## Caminata 0.4, compatible con esquema 1

`Plan.walkingVersion?: 1` identifica programas revisados para incorporar caminata, incluso cuando una restricción o falta de tiempo impide asignarla. `PlanDay.walk?` guarda minutos sugeridos enteros (5–20 admitidos), intensidad planificada `easy` y nota. La duración del día incluye ese bloque. No se agregan resultados ficticios ni se transforman planes anteriores.

`CardioLog.planId?` y `dayId?` se guardan juntos para una caminata del programa: ambos deben existir y el día tener caminata programada. Sólo un registro por plan/día/fecha; la duración real admite 1–300 minutos y puede ser menor que la sugerida. La intensidad real conserva easy/moderate/hard. Cardio manual omite ambos vínculos. Rutinas y entrenamiento leen el mismo registro; finalizar fuerza no lo copia ni duplica. Desmarcar elimina sólo ese registro enlazado. Los respaldos preservan estas relaciones, admiten datos anteriores y rechazan enlaces incompletos, huérfanos o duplicados antes de escribir.

## Garantías

Importación: tamaño máximo 50 MB, esquema completo, rangos, referencias a ejercicios/planes/días, IDs únicos, estados y coherencia de fechas. Versión desconocida rechazada sin modificar datos. Reemplazo confirmado por usuario y escrito en una única transacción. Exportar antes de cambiar de dispositivo/origen. Fotos ≤2 MB por carga (data URL ≤3 millones de caracteres); respaldos contienen datos personales y no están cifrados.

No hay claves de API ni backend. Datos aislados por origen/navegador; Safari y PWA instalada pueden tener almacenamiento separado. No existe garantía frente a borrado del navegador o pérdida del dispositivo. Se solicita persistencia si la plataforma lo admite. Mantener sólo una pestaña editando: la v1 evita edición concurrente con Web Locks cuando está disponible; sin API no ofrece resolución de conflictos. Evolución futura: migraciones explícitas de versión, stores por entidad, outbox y sincronización opt-in.

## Ampliación 0.5

`TrainingMethod` agrega `tempo` y `superset`, versión 1. `Prescription.supersetPartnerId?: string` identifica el otro ejercicio de la pareja; enlaces recíprocos, dos entradas, igual cantidad de series, patrones compatibles y bases tradicionales obligatorias. Tempo fijo queda definido por método/versión. Las bases no contienen enlaces. Planes base siguen tradicionales; no cambia schemaVersion 1. Importaciones antiguas siguen válidas; métodos desconocidos y parejas huérfanas se rechazan.

0.5.1: sin cambios de esquema. La edición transitoria de los inputs no se agrega al respaldo; los valores numéricos siguen guardándose con cada cambio.

## Estiramientos (0.10)

Sin cambios de esquema: las guías y el estado expandido son de presentación, no registros de fuerza. No se guardan como series ni suman volumen/tonelaje. No hay registro de cumplimiento o cronómetro específico de estiramientos en esta versión. En sesiones abiertas se derivan de los IDs reales y series completadas válidas; las molestias inhiben las sugerencias. Historial y respaldos existentes se conservan.

## 0.11.1 — Series manuales

La cantidad prevista se conserva en `prescription.sets`. Cada serie agregada se almacena en `SessionExercise.sets` con ID propio, RIR inicial del ejercicio y estado pendiente. El formato existente admite hasta seis series. El indicador «Extra» deriva de la posición y no requiere un campo nuevo.

## 0.11.0 — Próxima sesión elegida

El campo opcional `AppData.nextWorkout` guarda `planId` y `dayId` en IndexedDB y en el respaldo. Se valida que sea un día de fuerza del plan activo. La ausencia del campo indica orden automático y permite abrir respaldos anteriores. Se limpia al guardar una sesión, generar otro plan o quitar la elección. No cambia la versión del esquema.

## 0.10.1 — decisión de continuar

Ampliación 0.10.2: `Session.recoveryMode?: 'reduced' | 'full'` distingue la dosis elegida. Con `recoveryOverride: true` y sin modo se interpreta el comportamiento reducido anterior. `priorDiscomfortReviewed?: boolean` guarda la declaración de ausencia de síntomas actuales tras revisar un antecedente; no borra ni modifica ese antecedente. Ambos campos opcionales se validan y preservan en IndexedDB/importación/exportación, sin cambiar schemaVersion.

`Session.recoveryOverride?: boolean` conserva la decisión voluntaria de entrenar pese a la recomendación de recuperación. Campo opcional validado en IndexedDB y respaldos; los registros previos sin campo mantienen su significado. No cambia schemaVersion. La sesión mantiene la preparación declarada y prescripciones reducidas; el permiso no se aplica a futuras sesiones.
