# Motor de entrenamiento — FORJA GYM

Apariencia 0.7.2: cambia botones, navegación y recursos de marca. No modifica la selección de sesiones, los métodos, las cargas, la recuperación ni las reglas de progresión.

Continuidad de Inicio 0.7.1: avanzar desde la última sesión finalizada con trabajo registrado, incluso si pertenece a una versión equivalente del programa. El final del ciclo vuelve al primer día de fuerza; el cambio de semana no reinicia la secuencia. Esto sólo selecciona la próxima sesión: no prescribe entrenar sin descanso, no elimina las comprobaciones de preparación ni modifica cargas o volumen. Estructuras diferentes requieren elegir un día; el historial permanece intacto.

Versión de reglas: 0.5. Fecha: 2026-12-09. Documento normativo para implementar y probar el motor. El estado de entrega se registra en `TASKS.md`; las funciones aún no implementadas deben figurar allí como pendientes.

La interfaz 0.6 añade ilustraciones orientativas por ejercicio. No modifica selección, volumen, métodos, cargas ni progresión; los colores representan los grupos ya declarados en el catálogo y no una medición de activación.

La interfaz 0.7 cambia la paleta y actualiza el software desde Perfil. «Revisar y generar rutina» sigue generando una versión del programa con las mismas reglas; instalar una actualización no genera ni reemplaza planes.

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

### Generación 0.2: variedad y abdomen integrado — requisitos previos

Esta ampliación utiliza plantillas originales. La cantidad de ejercicios no es un objetivo fisiológico ni justifica copiar rutinas editoriales, elevar topes de volumen o omitir recuperación. Las cifras siguientes son políticas de producto, no una dosis clínica validada.

| ID     | Requisito                                        | Aceptación                                                                                                                                                                                                                                                                                                            |
| ------ | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GEN-11 | Integrar trabajo abdominal directo en la rutina. | Si existen ejercicios compatibles y espacio después de los básicos, reservar dos series en dos días de fuerza separados al menos por un día; si sólo hay un día, una exposición. En descarga se reserva una serie. El abdomen aparece al final de cada sesión elegida.                                                |
| GEN-12 | Proteger básicos antes de accesorios y abdomen.  | La generación asigna primero los patrones fundamentales de todas las sesiones, después reserva abdomen y finalmente reparte los accesorios. Nunca borra un básico ya asignado para cumplir una cantidad de ejercicios.                                                                                                |
| GEN-13 | Añadir variedad mediante dosis distribuidas.     | Principales de usuarios experimentados parten de tres series; accesorios de dos. Principiantes mantienen dos series y hasta seis ejercicios, cinco en sesiones de menos de 60 minutos. Usuarios con experiencia tienen un máximo de ocho ejercicios. No se repiten patrones dentro de un día para rellenar un número. |
| GEN-14 | Mantener restricciones.                          | Todo ejercicio respeta equipo, dificultad y exclusiones. Se conserva el límite 10/16/20 de series equivalentes y el presupuesto de duración. Los recortes por tiempo/volumen y la falta de abdomen compatible se explican.                                                                                            |
| GEN-15 | Verificar cantidades y cobertura.                | Pruebas para niveles y disponibilidades de 1–7 días, equipo limitado, restricciones y poco tiempo. Con nivel intermedio, cuatro días, equipo completo y 75 minutos se obtienen normalmente entre seis y ocho ejercicios por sesión sin superar los topes. Cantidades menores justificadas siguen siendo válidas.      |

El abdomen se reserva sobre los patrones `core` que lo incluyen como principal, no por el simple nombre del ejercicio ni por estímulo indirecto de sentadillas. Se prefieren dos días de piernas cuando están separados, o dos días de fuerza compatibles. Si una sesión no deja espacio suficiente, se intenta otra combinación no consecutiva; si no es posible, se muestra la cobertura lograda. El descanso entre exposiciones se comprueba también al cerrar el ciclo semanal.

Las plantillas amplían accesorios complementarios —por ejemplo gemelos, transporte y antebrazos— según la estructura, sin repetir movimientos del mismo patrón ni agregar series automáticamente a un músculo prioritario. El límite de cantidad es un máximo, nunca una obligación de rellenar. La reserva abdominal y las series reducidas de accesorios favorecen sesiones más variadas sin alterar los topes musculares.

La selección inicial no asigna kilos basándose en sexo, altura o peso. Se indica elegir una resistencia controlable, ensayar técnica y registrar la respuesta. No se exige medir 1RM. Los porcentajes, cuando se usan para progresar, se aplican a cargas realmente registradas.

Política inicial: dos series de trabajo por ejercicio en principiantes; en intermedios/avanzados, tres para patrones principales y dos para accesorios. Las prioridades modifican selección y orden de accesorios dentro del presupuesto; no agregan automáticamente una cuarta serie. Calentamientos no cuentan. Rango general 8–12 repeticiones; fuerza en usuarios preparados 5–8; resistencia 12–18. Ejercicios medidos en segundos utilizan 20–40 segundos, lo declaran explícitamente y no usan progresión de kilos por repeticiones.

RIR objetivo inicial 3 para aprendizaje y 2 para usuarios con experiencia. RIR significa cuántas repeticiones controladas se cree que quedaban. Es subjetivo; técnica y molestias prevalecen [SCI-04, SCI-05]. RPE de una serie basado en RIR se puede explicar como aproximadamente 10 − RIR cerca del fallo; el RPE global de sesión se registra por separado [SCI-07].

Descansos iniciales: 90 segundos para trabajo general, 150 para fuerza y 60 para core y gemelos; pueden prolongarse si la respiración o técnica lo requieren. El tiempo estimado incluye calentamiento, ejecución, descanso y transiciones. Si una sesión no cabe, se reduce el número de ejercicios o series; no se presenta una estimación como duración garantizada.

Hipertrofia prioriza consistencia y volumen tolerable; fuerza práctica y cargas progresivas. Pérdida de grasa y recomposición conservan entrenamiento de fuerza y añaden cardio según tolerancia [SCI-09, SCI-10]. El objetivo principal determina rangos de fuerza; uno secundario de pérdida de grasa o recomposición también activa la sugerencia de cardio de 2–3 sesiones breves. Otros objetivos secundarios se conservan como contexto, sin sumar dosis ni reemplazar al principal.

## Volumen muscular directo e indirecto

Para un músculo `m`: `seriesEquivalentes(m) = seriesDirectas(m) + 0.5 × seriesSecundarias(m)`. El músculo principal obtiene 1 por serie; cada secundario listado, 0,5. No se suma dos veces un mismo músculo. Esta simplificación, inspirada en SCI-02, no mide activación, tensión, fatiga ni crecimiento.

Ejemplos propios de contabilidad: tres series de press de banca suman tres al pecho y 1,5 a tríceps y hombros; tres de jalón suman tres a dorsales y 1,5 a bíceps; tres de sentadilla suman tres a cuádriceps y 1,5 a glúteos y estabilizadores que figuren en el catálogo. La clasificación debe ser consistente y revisable.

Topes de generación por semana y músculo: **10** en principiante, **16** en intermedio y **20** en avanzado. Son barandas de producto, no recomendaciones para alcanzar esos números ni límites biológicos. Se puede progresar con menos. Las prioridades y días adicionales no anulan los topes. Los cambios manuales deben volver a calcular volumen y avisar si exceden el límite.

Mostrar por separado el volumen planificado del programa y el volumen realizado durante el período seleccionado. El volumen de carga `Σ kg × repeticiones` es una métrica externa dependiente del ejercicio: no comparar indiscriminadamente máquinas, variantes o ejercicio corporal con kilos cero.

## Ampliación 0.3: presupuesto de accesorios y foco muscular

Requisito BAL-01 definido antes de implementar: después de básicos y reserva abdominal, reunir el trabajo de todas las sesiones. Reservar cobertura y prioridades antes de completar variantes y accesorios menores. Así el consumo de antebrazos de un día temprano no elimina innecesariamente bíceps de un día posterior. Una prioridad explícita de antebrazos o trapecios sí puede dar preferencia a esos accesorios, siempre dentro del presupuesto.

Los requisitos FOC-01/04 de SPEC amplían esta corrección: para usuarios con experiencia, buscar tres variantes complementarias de los grupos protagonistas en días fuertes. Esta excepción reemplaza la prohibición absoluta de repetir patrones de GEN-13; sigue prohibido repetir un ejercicio o rellenar con variantes redundantes sólo para alcanzar una cifra. Comprobar semana completa, equipo, tiempo y recuperación. Días livianos reducen dosis; principiantes conservan adaptación simple. Las prioridades son preferencias explícitas, nunca inferidas del sexo. El orden de reserva decide qué cabe; abdomen se realiza al final.

Aceptación: intermedio, cinco días automáticos y equipo completo no pierde bíceps por priorizar transportes o muñecas. Matriz de cinco/seis días y niveles intermedio/avanzado, incluyendo división por grupos, respeta todos los topes. Prioridades operan sobre toda la semana; descarga mantiene dosis reducida. El desglose mostrado suma directas + aporte indirecto ponderado = total; no equivale a medir crecimiento muscular. Las tres variantes son una preferencia de producto solicitada, no una exigencia derivada de ACSM ni garantía de mayor hipertrofia.

Contrato del programa: cada día nuevo declara `emphasis` (adaptación/fuerte/liviano/recuperación) y bloques `focus` con grupo protagonista, objetivo de ejercicios y IDs efectivamente asignados. Espalda agrupa dorsales y espalda alta para tres variantes en conjunto, no seis. Falta de equipo, incompatibilidad, tiempo o volumen deja una cobertura parcial con nota; no se inventan variantes. Un mismo ejercicio no se duplica dentro de una sesión.

Distribución prevista: cinco días automáticos usan híbrida con tres días fuertes y dos livianos; seis usan dos ciclos PPL, primero fuerte y segundo liviano, también en intermedios. Siete agrega recuperación. Torso/piernas alterna primera pareja fuerte y segunda liviana. El nivel principiante conserva hasta tres días simples. La preferencia de piernas/glúteos usa las prioridades musculares y debe reflejarse en el presupuesto, conservando patrones del torso. El sexo opcional no modifica estas reglas.

Los días livianos aumentan las repeticiones en reserva y reducen series. Sus prescripciones llevan `reduced` para advertir al sumar series y limitar métodos especiales. Las exposiciones reducidas no habilitan aumentos por doble progresión. Se conserva la recomendación de descanso ante recuperación muy baja.

Agregar una serie distingue dosis normales de dos series (también intermedios y accesorios avanzados) de prescripciones reducidas. La marca `reduced`, una sola serie, RIR 4 o mayor, preparación insuficiente, molestias, trabajo principal reciente o exceso de presupuesto siguen bloqueando la adición; dos series por sí solas no significan fatiga.

La adición reserva además cinco minutos de calentamiento más duración estimada de todos los ejercicios del borrador (series registradas y pendientes), usando las metas/descansos de cada método. Si una serie supera los minutos del perfil, se informa y no se agrega. No se acortan descansos para hacerla caber ni se garantiza la duración real.

Dosis 0.3: en días fuertes intermedios, dos series por variante; en avanzados, tres en patrones básicos y dos en accesorios. Livianos: hasta dos en básicos y una en accesorios, RIR al menos 3 y máximo seis ejercicios; descarga: una serie, RIR 4 y hasta cinco ejercicios. Principiantes conservan dos series y RIR 3. La reserva abdominal mantiene dos series en hasta dos días (una en descarga), dentro del mismo presupuesto. Al elegir prioridades, se pueden reservar hasta dos series adicionales sobre la semana, repartidas en movimientos prioritarios fuertes no recortados y sin superar cuatro series por ejercicio, tiempo o topes; es una preferencia revisable al generar, no progresión automática por calendario. Si no cabe, informar.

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

Desde 0.11.1, `checkAdditionalSet` estima el trabajo del borrador (hecho y pendiente) más el historial móvil y la serie solicitada. Tiempo, caminata, volumen, fatiga, dosis reducida y trabajo reciente generan recomendaciones. El usuario puede sumar una serie tradicional manualmente hasta el máximo de registro de seis. No cambia el programa ni los topes del generador. Las sesiones en pausa o terminadas, molestias de la sesión actual y los métodos de bloques fijos mantienen sus restricciones. Se conserva la dosis original para comparar exposiciones y se computan sólo las series realizadas. Editar un perfil requiere finalizar o descartar el borrador vigente.

## Métodos optativos, versión de protocolo 1

Requisitos MET-01–05 en SPEC definidos antes del módulo. Series tradicionales por defecto. `methodAvailability` explica elegibilidad y `applyTrainingMethod` transforma una copia sin modificar programa ni historial. `basePrescription` permite volver a la prescripción tradicional antes de ingresar datos. Si hay kg/reps, RIR editado, técnica, dolor o una serie completada, el cambio se bloquea para conservar el registro. Los métodos especiales tienen cantidad fija de tramos, sin agregar/quitar ni sustituir el ejercicio mientras están activos.

Políticas de acceso, no umbrales clínicos: adulto intermedio/avanzado sin limitaciones declaradas, recuperación buena, sin molestias, prescripción no recortada, sólo un ejercicio especial por sesión. Las dos últimas exposiciones de ese ejercicio, dentro de 90 días, deben tener todas sus series completas, técnica buena, RIR ≥2 y sin señales de fatiga alta. No se ignora una exposición reciente fallida para buscar dos antiguas favorables. Trabajo principal en últimas 48 h o molestias en últimas 24 h bloquean el método. Se reserva todo el trabajo pendiente y el volumen real móvil de siete días, incluidos músculos secundarios y tiempo disponible.

| Método         | Implementación FORJA                                                                                                                                                               | Diferencia respecto de las fuentes                                                                                                                                                          |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Escalera 3–7   | Una vuelta de cinco miniseries, metas 3/4/5/6/7; 15 s tras los cuatro primeros tramos y 90 s al final. Máquinas/poleas explícitamente elegibles. RIR 3, carga elegida por usuario. | SCI-14 estudió dos bloques separados por 150 s y flexión de codo. Una vuelta/90 s y uso en otros ejercicios son adaptaciones de producto solicitadas, no réplica ni resultados demostrados. |
| Bilbo adaptado | Sólo press de pecho en máquina. Reemplaza la primera serie por 15–50 reps, RIR 3, intención concéntrica rápida con control y 180 s después; el resto conserva metas tradicionales. | PRACT-01 describe un ciclo y accesorios más extensos; SCI-13 usa otro RIR y una población pequeña y específica. FORJA no reproduce ese ciclo, sus porcentajes de 1RM ni aumentos fijos.     |

Metas visibles, nunca resultados prellenados. Se puede terminar antes de la meta y guardar una sesión parcial. Dolor o pérdida de control implican interrumpir; el fallo no es requisito. Los descansos son orientativos y pueden prolongarse. Bilbo conserva la cantidad original de series; cada miniserie de escalera reserva una unidad directa/0,5 indirecta por precaución, sin afirmar equivalencia fisiológica a series tradicionales. Tonelaje usa sólo kg y repeticiones realmente completadas. La estimación temporal incluye ejecución al techo de la meta, descansos y transiciones.

No hay aumento automático ni sugerencia de kg para métodos especiales. Una última exposición especial tampoco se usa como peso sugerido al volver a tradicionales. Comparaciones de doble progresión exigen el mismo método; gráficos, récords e historial lo identifican. Cluster y rest-pause quedan investigados en SOURCES y pendientes como opciones independientes; no se muestran botones que simulen su implementación. Los límites elegidos no garantizan seguridad ni superioridad del método y requieren revisión profesional del contenido.

## Cardio

### Caminata integrada 0.4

Requisitos WALK-01/05 de SPEC definidos antes de implementar. Reservar caminata después de distribuir fuerza/abdomen, sin retirar variantes protagonistas. Meta inicial suave de 10 minutos en días fuertes/adaptación; en livianos o recuperación, 15 minutos para pérdida de grasa, recomposición, resistencia o salud, y 10 para masa/fuerza. Un objetivo secundario compatible también puede ampliar la sugerencia. Descarga/cansancio limita la meta a 10. Son heurísticas de producto, no una dosis clínica ni una obligación de completar la meta.

Asignar sólo el remanente entero de minutos del día, con mínimo de cinco; si queda menos, explicar la omisión. `estimatedMinutes` incluye fuerza, calentamiento y caminata. En recuperación, la estimación es la caminata programada, sin sumar un bloque ficticio previo. Preparación muy baja o limitaciones declaradas de rodilla/cadera/espalda impiden asignación automática; no se presume que caminar sea rehabilitación. Los minutos pueden reducirse u omitirse según cómo se sienta la persona.

La reserva se mantiene al agregar series o elegir/restaurar métodos, incluso si la caminata ya fue realizada: se utiliza el mayor entre los minutos sugeridos y los registrados ese día. El usuario registra minutos e intensidad reales, pudiendo quedar por debajo de la meta. Guardar o corregir usa la clave plan/día/fecha local; desmarcar sólo borra ese registro. No se crean sesiones de fuerza ni series musculares por caminar. Los registros manuales de cardio permanecen independientes. No hay cronómetro dedicado, distancia medida ni calorías calculadas.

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

## Reglas 0.5 — superset y tempo

SUP-01/02 y TMP-01/02: optativos durante la sesión, antes de ingresar datos. Comparten controles de métodos especiales (dos exposiciones limpias, 48 h, topes móviles, recuperación, experiencia). Una superserie enlaza dos ejercicios ya presentes con iguales series y patrones horizontal-push/horizontal-pull o curl/extension, de máquinas/poleas admitidas. RIR 3, sin exigir fallo. A tiene transición orientativa 15 s; B descanso máximo de ambos, mínimo 90 s. No obliga a completar ante molestias. El presupuesto conserva descansos tradicionales completos; es un límite conservador, no duración exacta. Tempo 3–1–1–0 fija cinco segundos por repetición, sin sobrecarga excéntrica, sensores ni promesa de hipertrofia superior. No se combina con otros métodos. Pesos siempre elegidos por el usuario; no se transfieren recomendaciones desde tradicionales.

0.5.1 corrige sólo la entrada de series: cero kg conserva su significado, límites y validación de completar series no cambian. No modifica cargas sugeridas ni reglas de progresión.

## Corrección de duración 0.7.4

No cambia prescripciones, volumen ni progresión. El umbral de 180 minutos y el cambio de día sólo solicitan revisión de un registro posiblemente olvidado; no son recomendaciones deportivas. Recuperación y orden de sesiones usan finishedAt corregido explícitamente por el usuario, evitando registrar hoy un entrenamiento que terminó ayer.

## Inactividad 0.7.5

Quince minutos sin registros es una política de interfaz solicitada por el usuario, no un indicador de fatiga ni una prescripción de descansos. No modifica series, cargas ni recuperación; el usuario confirma el fin real al terminar una sesión pausada automáticamente.

### Ampliación de abdominales 0.9 (diseño previo)

Ocho variantes adicionales amplían opciones, no la dosis del programa. Las planchas laterales registran segundos totales de ambos lados dentro de una serie; repartir el objetivo por igual evita duplicar el tiempo estimado. Los alternos cuentan cada toque/lado como una repetición. Esta convención de registro, niveles y etiquetas de limitaciones son decisiones conservadoras de producto, no una prescripción clínica. Músculo principal abdominales; las planchas apoyadas también contabilizan hombros y glúteos como secundarios. Se mantienen compatibilidad por unidad, tope de volumen y reserva temporal. No migrar planes históricos ni forzar cambios por variedad.

### Cruces en polea 0.9.1

Variante de aducción de pecho, misma familia que aperturas en máquina. Mismo aporte de volumen: pecho directo, hombros indirectos. Sólo intermedio/avanzado con poleas y sin etiquetas de limitación de hombro/espalda. Se conserva dosis y unidad al sustituir; sin duplicados ni cambios automáticos del plan. Carga registrada por torre, misma selección en ambos lados; valores de poleas no son fuerzas medidas ni comparables entre máquinas con diferentes relaciones mecánicas.

### Estiramientos al terminar (0.10, diseño previo)

Módulo de lectura derivado del día o de las series realmente completadas. Catálogo separado, sin persistencia nueva ni migración. Se muestran las zonas principales para evitar convertir todo aporte estabilizador en una obligación extra. Se deduplican variantes con cobertura compartida. Tiempos orientativos de 20–30 s por posición/lado y 10 s de transición por guía; una vuelta. Tiempo adicional explícito, fuera del presupuesto ya guardado del plan. No modifica volumen, progresión ni duración registrada; el tiempo real de la sesión sigue bajo control del usuario. Filtrar etiquetas de limitación; bloquear sugerencias ante dolor o notas sin aclaración profesional.

## 0.11.0 — Día elegido para la próxima sesión

Una selección explícita de fuerza del plan activo tiene prioridad sobre la continuación calculada por historial. Sólo modifica la próxima sesión. La vista de un borrador tiene prioridad sobre ambas. Cuando se guarda un entrenamiento con series realizadas, se elimina la elección y el orden continúa desde el día efectivamente guardado. Las semanas del calendario no reinician el ciclo. Se conservan las comprobaciones de preparación, volumen y antecedentes al iniciar cualquier día.

## 0.10.1 — excepción voluntaria de recuperación

Actualización 0.10.2: un registro anterior de molestia no demuestra que persista. Se solicita declaración actual sin dolor/malestar; no se borra el antecedente ni se presenta la declaración como alta médica. Se mantiene la recomendación de descanso/reducción, pero se permite elegir la dosis original del plan, sin recortes por ventanas 24/48 h, cansancio o presupuesto estimado. No aumenta cargas ni cambia el plan. La sesión reducida sigue siendo otra opción. Ante síntomas actuales se mantiene la indicación de detener la actividad dolorosa y buscar orientación. Restaurar un borrador reducido conserva todos los registros y agrega sólo series pendientes; no implica que su recuperación esté medida o garantizada.

Comportamiento anterior de 0.10.1 (sustituido por la elección anterior):

Las ventanas 24/48 h y topes móviles son heurísticas orientativas, no una medición de cansancio. La preparación predeterminada conserva sus recortes; una decisión explícita permite una sesión reducida de una serie por ejercicio, RIR >=4, incluso cuando el presupuesto orientativo ya se consumió (aviso explícito). Es una política de producto, no una dosis científicamente validada ni garantía de recuperación. No hay excepción para síntomas actuales o molestias registradas en las últimas 24 h. La selección de cansancio alto se separa de dolor/malestar. Los controles de series adicionales y métodos continúan reconociendo la prescripción reducida.
