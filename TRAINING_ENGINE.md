# Motor de entrenamiento — FORJA GYM

Versión de reglas: 0.1. Fecha: 2026-12-09. Documento normativo para implementar y probar el motor. El estado de entrega se registra en `TASKS.md`; las funciones aún no implementadas deben figurar allí como pendientes.

## Propósito y límites

Motor local y determinista, explicable y sin API de IA. Convierte perfil e historial en un programa revisable. No diagnostica, no prescribe rehabilitación y no estima músculo o grasa a partir de peso corporal o fuerza. El catálogo tiene validación estructural y editorial inicial, **no validación clínica ni revisión profesional independiente completada**.

Cada decisión debe poder explicarse mediante datos de entrada, regla, recomendación y motivo. Los identificadores bibliográficos remiten a `SOURCES.md`. Los valores exactos de esta especificación son políticas conservadoras de producto salvo que se indique lo contrario; no representan fronteras fisiológicas universales.

## Requisitos y aceptación previos a implementación

| ID     | Requisito                           | Criterio de aceptación                                                                                                                                                                              |
| ------ | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ENG-01 | Sólo adultos; entradas válidas.     | Edad menor de 18 bloquea generación. Días fuera de 1–7, tiempo no positivo, valores no finitos o equipo desconocido se rechazan.                                                                    |
| ENG-02 | Individualización sin estereotipos. | Cambiar solamente sexo, nombre o peso corporal no asigna carga inicial ni cambia capacidad supuesta.                                                                                                |
| ENG-03 | Elegibilidad de ejercicios.         | Todos los ejercicios generados y sustitutos satisfacen equipamiento, dificultad y exclusiones explícitas. Sin alternativa segura, informar el hueco; no inventar ejercicios.                        |
| ENG-04 | Adaptación al nivel y horario.      | Principiante recibe Full Body de aprendizaje; cinco días intermedios pueden usar PPL + Torso/Piernas; disponibilidad siete incluye recuperación.                                                    |
| ENG-05 | Presupuesto de tiempo y volumen.    | No se superan los límites configurados de duración y series equivalentes. Reducir accesorios antes que acelerar descansos indiscriminadamente.                                                      |
| ENG-06 | Doble progresión revisable.         | Cero o una exposición válida no provoca aumento. Dos exposiciones completas comparables pueden sugerir incremento. Ninguna recomendación modifica la carga registrada sin intervención del usuario. |
| ENG-07 | Fatiga, dolor e incompletos.        | Dolor bloquea aumento; sesión incompleta no se interpreta como cumplimiento. Recuperación baja genera reducción o recuperación, no mayor volumen.                                                   |
| ENG-08 | Historial inmutable.                | Nueva versión conserva la anterior; sustituir un ejercicio no reescribe sesiones pasadas ni hereda su marca personal.                                                                               |
| ENG-09 | Cómputo transparente.               | Se distinguen series planificadas y realizadas; sólo series completadas contribuyen a estadísticas reales. Se muestra la naturaleza estimada del volumen.                                           |
| ENG-10 | Revisión del programa.              | Aviso alrededor de seis semanas, con posibilidad de continuar ejercicios productivos. No se rota por calendario automáticamente.                                                                    |

## Entradas y orden de decisión

1. Perfil: edad, experiencia, objetivo principal/secundario, días, minutos, equipo, prioridades, restricciones y preferencia de estructura cuando exista.
2. Historial: sesiones finalizadas y parciales, series reales, carga, repeticiones, RIR, técnica, molestias, duración y fecha. Nunca inventar un registro anterior.
3. Recuperación declarada: buena, normal o baja; no se infiere de sexo ni peso. El texto libre de lesiones es contexto, no un diagnóstico interpretable automáticamente.
4. Validar seguridad y elegibilidad, escoger distribución, cubrir patrones, estimar tiempo, aplicar topes y devolver razones. Si faltan datos necesarios, mantener una recomendación conservadora o abstenerse.

## Distribución semanal

La frecuencia es una forma de repartir dosis y practicar, no una garantía independiente de hipertrofia [SCI-03]. Política inicial:

| Contexto                           | Estructura preferida                                                    |
| ---------------------------------- | ----------------------------------------------------------------------- |
| Principiante, 1–3 días disponibles | Adaptación Full Body; máximo tres días de fuerza, idealmente separados. |
| Principiante, 4–7 días disponibles | Hasta tres Full Body y días adicionales de recuperación activa.         |
| Intermedio/avanzado, 1–3 días      | Full Body, con volumen ajustado al tiempo y recuperación.               |
| Intermedio/avanzado, 4 días        | Torso/Piernas.                                                          |
| Intermedio/avanzado, 5 días        | Push/Pull/Legs + Torso/Piernas.                                         |
| Intermedio/avanzado, 6 días        | Push/Pull/Legs repetido con control de volumen.                         |
| Siete días disponibles             | Hasta seis sesiones de fuerza y una de recuperación.                    |
| Recuperación baja                  | Sesión o bloque de recuperación con menor estrés.                       |

Una sola sesión semanal se admite para favorecer continuidad y se explica que las guías generales recomiendan dos o más [GOV-01]. La división por grupos musculares puede seleccionarse en usuarios avanzados con al menos cinco días; respeta presupuesto y recuperación. El calendario propuesto no garantiza que una persona esté recuperada: se confirma antes de entrenar.

## Selección y orden

Se consideran sentadilla/dominante de rodilla, bisagra/dominante de cadera, empuje horizontal y vertical, tracción horizontal y vertical, flexión/extensión de codo, pantorrilla y estabilización del tronco. Los grupos cubiertos por la biblioteca incluyen pecho, dorsales, espalda alta, hombros, bíceps, tríceps, antebrazos, trapecios, cuádriceps, femorales, glúteos, gemelos, abdominales y lumbar.

Filtrar antes de ordenar: disponibilidad de todo el equipo, dificultad adecuada y etiquetas de exclusión. Preferir patrones complementarios; evitar duplicados del mismo ejercicio dentro de la sesión. Prioridades musculares alteran el orden y la selección dentro del presupuesto, nunca eliminan sistemáticamente el resto del cuerpo. Mantener ejercicios que funcionan y preservar el historial al regenerar.

Restricciones seleccionadas filtran movimientos conservadoramente; no constituyen una recomendación clínica. Dolor actual, mareo, contraindicación o lesión sin orientación suficiente requieren detenerse y consultar a un profesional. Un campo libre no se considera comprendido por una simple coincidencia de palabras. La app debe advertir esa limitación.

## Dosis inicial y esfuerzo

La selección inicial no asigna kilos basándose en sexo, altura o peso. Se indica elegir una resistencia controlable, ensayar técnica y registrar la respuesta. No se exige medir 1RM. Los porcentajes, cuando se usan para progresar, se aplican a cargas realmente registradas.

Política inicial: dos series de trabajo por ejercicio en principiantes y tres en intermedios/avanzados. Las prioridades modifican selección y orden de accesorios dentro del presupuesto; no agregan automáticamente una cuarta serie. Calentamientos no cuentan. Rango general 8–12 repeticiones; fuerza en usuarios preparados 5–8; resistencia 12–18. Ejercicios medidos en segundos utilizan 20–40 segundos, lo declaran explícitamente y no usan progresión de kilos por repeticiones.

RIR objetivo inicial 3 para aprendizaje y 2 para usuarios con experiencia. RIR significa cuántas repeticiones controladas se cree que quedaban. Es subjetivo; técnica y molestias prevalecen [SCI-04, SCI-05]. RPE de una serie basado en RIR se puede explicar como aproximadamente 10 − RIR cerca del fallo; el RPE global de sesión se registra por separado [SCI-07].

Descansos iniciales: 90 segundos para trabajo general, 150 para fuerza y 60 para core y gemelos; pueden prolongarse si la respiración o técnica lo requieren. El tiempo estimado incluye calentamiento, ejecución, descanso y transiciones. Si una sesión no cabe, se reduce el número de ejercicios o series; no se presenta una estimación como duración garantizada.

Hipertrofia prioriza consistencia y volumen tolerable; fuerza práctica y cargas progresivas. Pérdida de grasa y recomposición conservan entrenamiento de fuerza y añaden cardio según tolerancia [SCI-09, SCI-10]. El objetivo principal determina rangos de fuerza; uno secundario de pérdida de grasa o recomposición también activa la sugerencia de cardio de 2–3 sesiones breves. Otros objetivos secundarios se conservan como contexto, sin sumar dosis ni reemplazar al principal.

## Volumen muscular directo e indirecto

Para un músculo `m`: `seriesEquivalentes(m) = seriesDirectas(m) + 0.5 × seriesSecundarias(m)`. El músculo principal obtiene 1 por serie; cada secundario listado, 0,5. No se suma dos veces un mismo músculo. Esta simplificación, inspirada en SCI-02, no mide activación, tensión, fatiga ni crecimiento.

Ejemplos propios de contabilidad: tres series de press de banca suman tres al pecho y 1,5 a tríceps y hombros; tres de jalón suman tres a dorsales y 1,5 a bíceps; tres de sentadilla suman tres a cuádriceps y 1,5 a glúteos y estabilizadores que figuren en el catálogo. La clasificación debe ser consistente y revisable.

Topes de generación por semana y músculo: **10** en principiante, **16** en intermedio y **20** en avanzado. Son barandas de producto, no recomendaciones para alcanzar esos números ni límites biológicos. Se puede progresar con menos. Las prioridades y días adicionales no anulan los topes. Los cambios manuales deben volver a calcular volumen y avisar si exceden el límite.

Mostrar por separado el volumen planificado del programa y el volumen realizado durante el período seleccionado. El volumen de carga `Σ kg × repeticiones` es una métrica externa dependiente del ejercicio: no comparar indiscriminadamente máquinas, variantes o ejercicio corporal con kilos cero.

## Doble progresión

Para cada ejercicio y prescripción:

1. Buscar las dos exposiciones más recientes; no saltar una exposición incompleta o dolorosa para seleccionar sólo las buenas.
2. Sin historial: no sugerir kilos. Con una exposición: mostrar carga anterior y pedir consolidar.
3. Dos exposiciones comparables deben tener todas las series previstas completadas, mismo peso de trabajo, repeticiones al menos en el techo del rango, técnica declarada buena, ausencia de molestias y RIR no inferior al objetivo. Cambiar variante, rango o aumentar series exige nueva evidencia comparable.
4. Entonces sugerir un incremento pequeño, aproximadamente 2,5–5%, ajustable al equipo. La disponibilidad de discos o mancuernas puede impedirlo: mantener la carga y sumar calidad/repeticiones es válido. Nunca forzar un mínimo fijo de kilos que transforme una carga pequeña en un salto desproporcionado.
5. Presentar peso anterior, sugerencia y razón; aplicar sólo al registro futuro cuando el usuario lo decida. La sugerencia no reescribe datos ni marca una serie completada.
6. Si no se alcanza el límite superior, mantener carga y buscar completar el rango. Si hay mala técnica, dolor o esfuerzo mucho mayor, retirar propuesta de incremento.

Los dos registros, el techo de rango y la comprobación de técnica constituyen una heurística, inspirada en progresión gradual [SCI-06], no una fórmula validada para todos.

## Recuperación, estancamiento y revisión

El motor no calcula recuperación fisiológica exacta por horas transcurridas. Considera respuesta declarada, historial reciente, patrones y volumen. Una sesión incompleta puede deberse a tiempo o contexto; no diagnostica fatiga. En la política inicial, preparación `poor` deriva a recuperación; `tired`, o las últimas dos sesiones con dificultad global de al menos 9/10, proponen descarga. Estos umbrales son señales de producto, no diagnóstico de sobreentrenamiento.

Para una señal de fatiga persistente o rendimiento decreciente se propone revisar recuperación y, si procede, reducir temporalmente series y esfuerzo. La descarga inicial conserva patrones con una serie por ejercicio y RIR 4. La decisión se presenta antes de aplicarla y una carga menor se confirma; no existe semana de descarga universal [SCI-11, SCI-12].

Revisión orientativa a las seis semanas, dentro del intervalo solicitado de 4–8: adherencia, rendimiento comparable, molestias, recuperación, preferencias, objetivos y equipo. No sumar series por mero estancamiento; verificar contexto y datos. El ajuste automático de volumen a largo plazo, periodización competitiva y estimación validada de fatiga requieren fases futuras si no están implementados en la versión entregada.

## Preparación al iniciar: volumen realizado y recuperación reciente

`prepareSession(plan, day, history, readiness, now)` crea el borrador únicamente para un día de fuerza y devuelve `{ session, warnings }`. El programa histórico no se muta. La prescripción guardada dentro de la sesión refleja los ajustes de ese inicio; el plan original conserva la propuesta previa.

Se calcula una ventana móvil de siete días `(now − 7 días, now]` según `finishedAt`. Sólo cuentan sesiones finalizadas y series realmente completadas con repeticiones positivas y carga no negativa y finita. Se reserva sucesivamente el presupuesto de la sesión nueva para todos los músculos: 1 por principal y 0,5 por secundario no duplicado. Los topes 10/16/20 se aplican al total realizado más la sesión propuesta, también si se intenta repetir arbitrariamente un día del programa. Si el volumen previo ya supera un tope, no se agregan series que carguen ese músculo.

Política conservadora de intervalos: un músculo principal trabajado mediante alguna serie válida en menos de 24 horas se excluye como principal de la nueva sesión. Entre 24 y 48 horas se permite como máximo una serie por ejercicio implicado, con RIR al menos 4; el presupuesto acumulado sigue aplicándose. Músculos sin coincidencia principal conservan su prescripción dentro del presupuesto. Los límites temporales no demuestran agotamiento ni recuperación: son una restricción de producto ante información insuficiente, no una regla clínica de 48 horas.

Preparación `poor` devuelve `session: null`. Con `tired`, cada ejercicio comienza con la mitad de series redondeando hacia arriba y RIR al menos 4; luego se aplican los demás límites. Una sesión finalizada en menos de 24 horas con texto de molestias o alguna marca de dolor impide crear una nueva sesión de fuerza y muestra un aviso para detener el esfuerzo doloroso y buscar orientación profesional. Se considera el reporte de dolor aunque su serie no haya sido completada. La app no interpreta ese texto ni diagnostica su causa.

Sin ejercicios elegibles devuelve `null` y un motivo de recuperación, sin fabricar una sesión completada. Cada serie nueva empieza con `weight=0`, `reps=0`, `completed=false`, `technique=false`, `pain=false` y RIR objetivo. `difficulty=0` significa pendiente de registrar. Las sugerencias de carga se muestran por separado y requieren una decisión del usuario.

El control se ejecuta al iniciar. `checkAdditionalSet` vuelve a reservar todo el trabajo del borrador (hecho y pendiente) más el historial móvil antes de permitir una serie adicional. Impide exceder el tope y deshacer recortes por recuperación, dolor o trabajo principal reciente. La UI muestra el motivo de bloqueo. Editar un perfil requiere finalizar o descartar el borrador vigente; así no cambian las restricciones durante una sesión. No se puede contabilizar actividad fuera de la app ni datos omitidos.

## Cardio

Opciones: caminata, cinta con inclinación, bicicleta, elíptico y actividad moderada. Inicio conservador de 10–20 minutos según tolerancia, con posibilidad de repartirlo fuera de la fuerza. Registrar duración, modalidad e intensidad percibida. Un objetivo poblacional no es una cuota inicial obligatoria [GOV-01].

El entrenamiento concurrente puede coexistir con fuerza e hipertrofia [SCI-08]. Si la recuperación empeora, reducir o separar sesiones. Los intervalos intensos sólo son pertinentes con experiencia y buena tolerancia; su prescripción automatizada queda pendiente si no existe evaluación específica. La app no estima calorías exactas ni prescribe nutrición.

## Casos obligatorios de prueba

- Adulto sin experiencia: Full Body, técnica, RIR conservador y ninguna carga inventada.
- Intermedio cinco días: distribución híbrida, equipo correcto, patrones complementarios y topes respetados.
- Avanzado siete días: recuperación incluida y ningún exceso semanal.
- Equipo limitado: sólo recursos disponibles; advertencia de cobertura insuficiente si corresponde.
- Restricción física: exclusiones también en sustituciones; ausencia de alternativas no genera una opción contraindicada.
- Recomposición: fuerza sostenida y cardio razonable; ninguna inferencia de masa muscular/grasa.
- Dos sesiones válidas: sugerencia revisable; dolor, incompletos, cambio de peso o RIR insuficiente impiden aumento.
- Regeneración: historial anterior preservado; progreso de variantes independientes.
- Contabilidad: series indirectas fraccionadas, duplicados evitados y sesiones no finalizadas separadas de los totales confirmados.
