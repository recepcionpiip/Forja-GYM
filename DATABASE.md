# Estructura de datos v1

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

## Garantías

Importación: tamaño máximo 50 MB, esquema completo, rangos, referencias a ejercicios/planes/días, IDs únicos, estados y coherencia de fechas. Versión desconocida rechazada sin modificar datos. Reemplazo confirmado por usuario y escrito en una única transacción. Exportar antes de cambiar de dispositivo/origen. Fotos ≤2 MB por carga (data URL ≤3 millones de caracteres); respaldos contienen datos personales y no están cifrados.

No hay claves de API ni backend. Datos aislados por origen/navegador; Safari y PWA instalada pueden tener almacenamiento separado. No existe garantía frente a borrado del navegador o pérdida del dispositivo. Se solicita persistencia si la plataforma lo admite. Mantener sólo una pestaña editando: la v1 evita edición concurrente con Web Locks cuando está disponible; sin API no ofrece resolución de conflictos. Evolución futura: migraciones explícitas de versión, stores por entidad, outbox y sincronización opt-in.
