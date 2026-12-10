# FORJA GYM — especificación funcional

## Corrección 0.7.1 — continuar desde la última sesión

Requisitos previos: NEXT-01 calcula la siguiente sesión de fuerza a partir de la última sesión finalizada con al menos una serie realizada, ordenada por fecha de finalización y no por posición en el respaldo. No exige registrar las sesiones anteriores a empezar a usar la app ni reinicia el ciclo al cambiar de semana. NEXT-02 conserva la posición al regenerar un plan con la misma estructura y secuencia de días de fuerza (mismo split y nombres en el mismo orden), aunque cambien los identificadores o ejercicios. Si la estructura cambió y no puede establecerse la continuidad, pide elegir una sesión en Rutinas; no presupone Pecho ni crea registros ficticios. NEXT-03 prioriza el borrador activo/pausado y muestra sus propios ejercicios; Inicio explica «Seguís después de…» al recomendar el siguiente día. Sesiones vacías y cardio aislado no avanzan el ciclo; una sesión parcial finalizada con trabajo real sí. Sin migración ni modificación del historial.

Criterios de aceptación: registrar sólo el segundo día (Espalda) recomienda el tercero sin inventar Pecho; mismo resultado tras regenerar una rutina equivalente, recargar offline y exportar/importar. Orden cronológico independiente del orden del respaldo, vuelta al primer día después del último, exclusión de recuperación y sesiones vacías, prioridad del borrador, cambio de estructura explicado y elección manual que reanuda el ciclo tras finalizar. Mantener comprobaciones de preparación y recuperación antes de iniciar.

## Ampliación 0.7.0 — apariencia y actualización de la app

Requisitos previos: UI-07 usa superficies neutras, bordes discretos y jerarquía de contraste para reducir la dominante verde. El acento se reserva para acciones/selección y las ilustraciones conservan su significado muscular. UPDATE-01 ubica «Actualizar versión de la app» en Perfil, con versión instalada y estados de búsqueda, descarga, versión vigente, error y sin conexión. UPDATE-02 comprueba el service worker, activa una nueva versión completa sólo por acción explícita y recarga conservando IndexedDB. Bloquear activación con entrenamiento sin pausar, guardado pendiente o error de persistencia. UPDATE-03 diferencia actualizar software de generar otro plan; Rutinas usa «Revisar y generar rutina», conservando esa función y el historial. Nunca borra cachés de datos ni desregistra el service worker para forzar una actualización.

Criterios de aceptación: actualización real entre dos compilaciones con service worker, nueva versión visible tras recargar, datos y sesión pausada conservados; comprobación sin novedades, offline y error de descarga recuperables; sin recargas espontáneas ni activación si el usuario retoma un entrenamiento durante la búsqueda. Botón sólo en Perfil, controles móviles ≥44 px, sin desbordamiento a 320 px y revisión visual de Inicio/Rutinas/Perfil.

## Ampliación 0.6.0 — guías visuales de ejercicios

Requisitos previos: VIS-01 reemplaza el ícono genérico por una miniatura específica para cada uno de los 61 ejercicios, en biblioteca, rutina diaria y sesión. VIS-02 permite tocar la miniatura para ampliar la ilustración del movimiento (dos posiciones; una postura para isométricos), consultar músculos principales/secundarios y las instrucciones existentes. VIS-03 usa ilustraciones generadas para FORJA y almacenadas localmente como WebP, con equipamiento y postura correspondientes a cada variante; no redistribuye ilustraciones de Simply Fitness ni solicita imágenes a terceros. Cambio visual aceptado por el usuario el 2026-12-10 tras rechazar el prototipo SVG: figura humana y estilo editorial de la muestra de curl aprobada. VIS-04 destaca principales en lima; el mapa anterior/posterior diferencia principales en lima y secundarios en azul, ambos con nombres. Zonas orientativas, no activación fisiológica medida, amplitud obligatoria ni seguimiento del movimiento. VIS-05 funciona offline, respeta teclado/lector de pantalla y devuelve foco al cerrar; abrir la guía no modifica ni pausa automáticamente el entrenamiento. Recursos menores de 250 KB cada uno y catálogo completo menor de 8 MB.

Aceptación: cobertura explícita sin sustitución genérica silenciosa, variantes de máquina/banda/peso corporal diferenciadas, plancha sin movimiento inventado, carga de las guías sin red, apertura/cierre táctil y teclado desde los tres destinos, conservación del registro de series, sin desbordamiento a 320 px. Inspección visual de una lámina de los 61 esquemas y de pantallas móviles. Esquemas educativos simplificados; revisión independiente de técnica por un profesional pendiente. No se agregan métodos, cargas ni cambios al motor.

## Corrección 0.5.1 — entrada numérica móvil

Requisitos previos: INPUT-01 permite borrar por completo peso, repeticiones/segundos y RIR mientras se editan, sin reinsertar cero en cada pulsación. INPUT-02 selecciona el valor al recibir foco para reemplazarlo con un toque; conserva teclados decimal/numérico y etiquetas accesibles. INPUT-03 mantiene números en el modelo y el guardado inmediato existente; el texto intermedio sólo vive durante la edición y se normaliza al salir. Cero kg sigue significando sin carga externa; repeticiones vacías no permiten completar. Conserva límites existentes y cambios externos como Usar sugerencia. Aceptación: borrar/escribir por teclado móvil, carga decimal, reemplazar peso previo, cero explícito, RIR, recarga y finalización con valores reales; regresión móvil y offline.

Versión objetivo: 0.7.1, 2026-12-10. Estado: implementación inicial con ampliaciones versionadas. Método: Spec Driven Development. Los requisitos y criterios siguientes preceden a la implementación; TASKS.md y CHANGELOG.md registran su verificación. Esta versión es una herramienta de planificación general para adultos, no una evaluación médica ni un entrenador clínico.

## M1. Perfil y privacidad

Requisitos: alta y edición de nombre, edad, sexo opcional, altura, peso inicial/actual/objetivo opcional, experiencia, 1–7 días disponibles, minutos por sesión, objetivo principal/secundario, equipamiento, limitaciones y músculos prioritarios. Datos locales; sin analítica ni servicios externos. Automatización sólo desde 18 años. Las decisiones no dependen del sexo ni del peso corporal para calcular cargas.
Criterios: validar campos y números; impedir generación para menores; conservar perfil tras recargar; cambios permiten crear una versión nueva del plan y preservar las anteriores. Limitaciones no reconocidas requieren revisión profesional antes de generar, sin interpretar texto como diagnóstico.

## M2. Biblioteca y motor

El objetivo principal determina los rangos de fuerza. Un objetivo secundario de pérdida de grasa o recomposición puede ampliar la sugerencia conservadora de cardio; no se suman volúmenes de fuerza para perseguir dos objetivos en paralelo.

Requisitos: biblioteca original ampliable por datos tipados; nombres ES/EN, principales/secundarios, patrón, equipos, nivel, pasos, errores, alternativas y seguridad. Buscar y filtrar. Elegir estructura por nivel/días, tiempo, objetivos, equipo, exclusiones y recuperación. Principiantes: adaptación Full Body con 2 series y RIR conservador. Estructuras Full Body, torso/piernas, PPL, PPL+torso/piernas, división por grupos y recuperación. Entre 1 y 7 días disponibles; días adicionales pueden ser recuperación activa. No garantizar todos los músculos cuando falte equipo/tiempo; advertirlo.
Criterios: ejercicios compatibles con el equipo y exclusiones; sin duplicados por sesión; duración estimada dentro del presupuesto; volumen semanal bajo límites explícitos; nunca inventar carga inicial; mostrar explicación y avisos. Estimaciones directas=1 e indirectas=0.5 por serie, sin valor fisiológico exacto. Mapa corporal accesible y lista numérica.

## M3. Sesión y descanso

Requisitos: iniciar desde plan, revisar preparación, registrar kg/repeticiones/RIR, técnica y molestias, agregar/quitar series, sustituir por alternativas compatibles, ver historial previo, pausar/reanudar, finalizar parcial o completa, guardar. Cronómetro basado en hora de fin, resistente a cambio de pestaña. Historial conserva copia del ejercicio y prescripción original.
Criterios: borrador sobrevive a recarga; finalizar guarda una sola sesión; no aceptar negativos, NaN ni rangos imposibles; una serie no completada no suma volumen; molestias inhiben incremento; cronómetro no exige app en primer plano para conservar el tiempo. No se prometen alarmas iOS en segundo plano.

### M3.1 Preparación de cada sesión

Requisitos: antes de crear un borrador, combinar la prescripción del día con el volumen efectivamente realizado en los últimos siete días y la preparación declarada. La preparación sólo aplica a días de fuerza. La copia del programa y el historial permanecen intactos; el borrador guarda la prescripción ajustada y los motivos se muestran antes de comenzar.

Criterios de aceptación: contar sólo series completadas válidas de sesiones finalizadas con fecha de fin dentro de `(ahora − 7 días, ahora]`; excluir futuras, antiguas y no finalizadas. Limitar el volumen resultante a 10/16/20 series equivalentes por músculo según el perfil del plan, incluyendo indirectas de 0,5. Reducir series u omitir ejercicios sin presupuesto. Un principal trabajado en las últimas 24 horas impide repetir ese principal; entre 24 y 48 horas limita a una serie y RIR al menos 4. Estos intervalos son barandas conservadoras, no una medición de recuperación. Preparación baja (`poor`) o molestias registradas en las últimas 24 horas devuelve una propuesta sin fuerza; el aviso por molestias recomienda orientación profesional. Preparación cansada (`tired`) reduce series a la mitad redondeando hacia arriba y eleva RIR al menos a 4. Si no queda ningún ejercicio, informar recuperación. Nuevas series empiezan con kg/repeticiones cero, sin marcar cumplimiento ni técnica; esfuerzo de sesión cero significa aún no registrado. No asignar cargas por historial automáticamente.

## M4. Progresión y revisión

Requisitos: doble progresión; pedir al menos dos sesiones completas comparables con todas las series al techo del rango, técnica correcta, sin dolor y RIR adecuado. Recomendación explícita, nunca modificar kg registrados. Detectar fatiga y estancamiento, sugerir recuperación/descarga con revisión. Revisar planes alrededor de seis semanas y ante cambios de perfil. No rotar automáticamente ejercicios productivos.
Criterios: sesiones parciales no habilitan aumentos; incrementos pequeños redondeados y revisables; faltando evidencia, mantener carga o aprender técnica; historial de planes inmutable.

## M5. Progreso y cardio

Requisitos: peso, perímetros opcionales, fotos locales opcionales; evolución de cargas, récord de carga registrada, tonelaje, series por músculo, asistencia, duración y frecuencia. Ventanas semana/mes/año; cardio registrado por tipo, duración e intensidad. No inferir masa muscular o grasa desde fuerza/peso. Recomendaciones cardio moderadas adaptadas al contexto, sin calorías inventadas.
Criterios: gráficos sólo con datos reales; vacíos honestos; filtros temporales calculados desde fechas; no inventar récords ni objetivos cumplidos. Fotos nunca enviadas a servidores.

## M6. Respaldo, PWA y calidad

Requisitos: IndexedDB versionada, exportación/importación JSON validada, confirmación antes de reemplazar/borrar datos; errores visibles. PWA con manifest, service worker, iconos, caché de archivos locales y acceso offline después de primera carga completa. Diseño oscuro grafito/lima, navegación inferior Inicio/Rutinas/Ejercicios/Progreso/Perfil, safe areas, controles táctiles y foco visible. Publicación HTTPS gratuita documentada, repositorio listo para GitHub.
Criterios: respaldos versionados rechazan datos inválidos antes de escribir; operaciones transaccionales; ningún request externo de datos personales; build TypeScript correcto; tests motor, persistencia y respaldos; pruebas funcionales móviles y offline en servidor de producción. Instalación real Safari/iPhone requiere comprobación física, no equivalente a emulación.

## Ampliación 0.2 — variedad, abdomen y métodos optativos

Requisitos definidos antes de implementar (2026-12-09): integrar abdomen al final de días de fuerza compatibles y repartir accesorios para ofrecer sesiones más completas según experiencia, minutos, equipo y recuperación. La referencia editorial Myprotein sirve para identificar necesidades; no se copia su rutina ni se adopta su aumento fijo de carga.

- VAR-01: reservar trabajo directo de abdomen en hasta dos días separados (uno si sólo existe un día de fuerza), sin eliminar patrones básicos. Informar cuando tiempo, volumen o restricciones lo impidan. Mantener límites semanales y temporales.
- VAR-02: principiantes conservan una adaptación simple; intermedios/avanzados pueden recibir más accesorios con menos series por accesorio, sin exigir aumentar dosis. Una nueva versión conserva los programas anteriores.
- MET-01: las series tradicionales siguen siendo el valor por defecto. Ofrecer una escalera de una vuelta 3–4–5–6–7 repeticiones, descansos de 15 segundos y 90 segundos al terminar, y una variante inicial de Bilbo claramente diferenciada del ciclo original.
- MET-02: selección explícita antes de registrar el ejercicio, sólo para intermedios/avanzados con dos exposiciones previas completas, controladas y sin molestias del mismo ejercicio. Un único ejercicio con método especial por sesión; equipo estable, buena recuperación, sin recortes ni trabajo principal en las últimas 48 horas. Revisar presupuesto real de siete días y duración. No convertir sesiones de descarga.
- MET-03: reemplazar las series tradicionales del ejercicio, nunca añadir el método automáticamente al volumen anterior. Mostrar metas y descansos de cada tramo, registrar sólo repeticiones reales y conservar técnica, RIR, molestias, pausa y borrador. Mantener el método en historial y respaldos. No reinterpretar resultados tradicionales como evidencia para aumentar cargas de estos métodos ni a la inversa.
- MET-04: las cinco miniseries de escalera reservan cinco unidades conservadoras de volumen; no se presentan como equivalencia fisiológica exacta a cinco series tradicionales. Interrumpir antes de perder técnica, sin obligación de completar ni de llegar al fallo. La primera serie larga de Bilbo no recibe carga calculada ni incremento automático.
- MET-05: conservar datos previos (campos opcionales compatibles con esquema 1), rechazar métodos desconocidos o estructuras inconsistentes. Impedir cambiar métodos sobre datos ya ingresados. Mostrar motivos cuando una opción esté bloqueada.

Criterios de aceptación: tests de abdomen y variedad por nivel/tiempo/equipo; topes 10/16/20 intactos; elegibilidad, sustituciones y recuperación; escalera con cinco metas y descansos correctos; Bilbo con primera serie diferenciada; cero aumentos cruzados; ida y vuelta IndexedDB/JSON y respaldos antiguos; recorrido móvil de selección, registro, pausa, recarga y cronómetro. Verificación del build PWA y publicación de la versión comprobada.

DEP-02: permitir publicar sin depender de una sesión del navegador. Un commit en `main` cuyo mensaje comience con `publish:` solicita despliegue sólo después de CI exitoso. Se conserva ejecución manual. Aceptación: rechazar eventos de PR, forks, otras ramas o verificaciones fallidas; checkout del SHA exacto aprobado; commits ordinarios o documentales no publican automáticamente.

## Ampliación 0.3 — foco muscular, días livianos y perfil vigente

Requisitos definidos antes de implementar (2026-12-09), ampliados con las preferencias expresadas por el usuario:

- BAL-01: revisar los 14 grupos musculares sobre la semana completa y reservar accesorios prioritarios/de cobertura antes de transportes, encogimientos y muñecas no prioritarios. Impedir que esos accesorios tempranos eliminen innecesariamente el trabajo directo de bíceps previsto después.
- FOC-01: para intermedios/avanzados, los días fuertes buscan tres ejercicios distintos y complementarios de cada grupo protagonista, dentro del presupuesto. No exigir tres para cada músculo secundario ni para todos los grupos en una única sesión. Mantener máximo ocho ejercicios, topes 10/16/20 y tiempo disponible. Mostrar cobertura real y motivos de recorte; nunca inventar equipo ni forzar una variante incompatible.
- FOC-02: permitir repetir un patrón únicamente para variantes complementarias de un bloque protagonista; nunca repetir el mismo ejercicio dentro de un día. Repartir series entre variantes en vez de sumar tres ejercicios de muchas series indiscriminadamente. Las tres variantes son una preferencia de organización, no un mínimo científico universal.
- FOC-03: distinguir días fuertes, livianos, adaptación y recuperación. Los livianos reducen series y aumentan RIR; la recuperación no se convierte en entrenamiento fuerte. Principiantes mantienen una rutina simple de técnica, intermedios usan una dosis inicial moderada y avanzados pueden tener mayor dosis sólo dentro de sus límites y recuperación. Ningún nivel asigna kilos ni exige fallo.
- FOC-04: preferencias explícitas de todo el cuerpo o prioridad piernas/glúteos, además de selección muscular individual. Los presets usan el campo existente de prioridades; deben modificar el reparto real sin excluir sistemáticamente el tren superior. Sexo, nombre y peso corporal por sí solos no modifican dificultad, ejercicios ni cargas. No se considera "profesional" una evaluación deportiva acreditada.
- BAL-03: Rutinas muestra el desglose semanal de todos los músculos: series directas, aporte indirecto ponderado y total estimado, incluyendo ceros. No confundir estimación con estímulo fisiológico exacto ni con masa muscular.
- BAL-04: si el perfil guardado difiere de la copia usada por el plan activo, mostrar aviso persistente junto a la estructura y botón para generar una versión. Mostrar nivel, días y minutos de ese plan. Guardar perfil no reescribe el programa; regenerar conserva el anterior y elimina el aviso.
- DATA-03: metadatos opcionales de esfuerzo/foco del día compatibles con respaldos anteriores. Validar valores, estructura y coherencia antes de reemplazar los datos. Los programas existentes no se transforman silenciosamente.
- SET-03: al agregar una serie, admitir las dosis normales de dos series de usuarios experimentados y conservar los bloqueos de reducción/recuperación. Reservar también la duración de todo el borrador, incluidos métodos especiales y calentamiento, para no superar los minutos del perfil. Aceptación: una dosis normal de dos admite ampliación con presupuesto; una marcada reducida no; una adición que exceda duración se bloquea sin modificar datos.

Aceptación: matriz de niveles, días, objetivos, minutos, equipo y limitaciones; tres variantes en protagonistas de días fuertes cuando existe presupuesto/equipo, menos dosis en livianos/descarga; ningún duplicado de ejercicio; topes e indirectas intactos; prioridades de piernas reflejadas; misma generación al cambiar sólo sexo; pruebas de persistencia de metadatos y respaldos antiguos; flujo móvil de editar preferencias, aviso persistente, regenerar e historial conservado. Nuevas rutinas verificadas en iPhone/Android emulados y offline antes de publicar.

## Ampliación 0.4 — caminata integrada al día

Requisitos y aceptación previos (2026-12-09):

- WALK-01: mostrar un bloque de caminata después de fuerza y abdomen, también en días de recuperación compatibles. Sugerir minutos e intensidad suave según objetivo y preparación. El total estimado del día incluye caminata y no excede el tiempo del perfil; si no caben al menos cinco minutos o existen limitaciones incompatibles, explicar la omisión sin desplazar los bloques fuertes ni inventar tiempo extra.
- WALK-02: separar objetivo de minutos realmente realizados. El usuario debe ingresar duración válida e intensidad real antes de marcar completada. Se puede registrar menos que la meta sin fingir cumplimiento de minutos no realizados. Guardar de inmediato en IndexedDB, visible desde Rutinas, entrenamiento y Progreso; permitir corregir o desmarcar el registro.
- WALK-03: un único registro enlazado por plan/día/fecha local. Repetir una confirmación o finalizar la sesión de fuerza no duplica minutos. Desmarcar elimina sólo esa caminata enlazada, conservando cardio manual y otras fechas. La caminata no suma series musculares ni sesiones de fuerza, ni habilita progresión de cargas.
- WALK-04: la duración reservada para caminar también se considera al agregar series y cambiar métodos; usar el mayor entre minutos planificados y ya registrados para ese día. Una caminata completada no libera tiempo ficticio para más fuerza. El registro no es un cronómetro ni una medición de distancia/calorías. Pausa y recarga conservan lo ya guardado; el estado sin guardar no se presenta como completado.
- WALK-05: campos opcionales compatibles con respaldos existentes: `Plan.walkingVersion: 1`, `PlanDay.walk` y enlaces de `CardioLog` a plan/día. Validar rangos, vínculos, pares completos y unicidad antes de importar. Un aviso visible ofrece generar una versión cuando el plan es anterior a caminatas integradas; conservar planes y sesiones previos y bloquear regeneración con entrenamiento en curso.

Aceptación: planes de niveles/objetivos/tiempos diferentes, recuperación y restricciones; suma fuerza+caminata dentro del presupuesto; adiciones/métodos respetan reserva; minutos reales inválidos no guardan; completar/corregir/desmarcar y doble envío sin duplicación; persistencia offline y exportación/importación; registro de un día de recuperación sin sesión de fuerza; historial anterior intacto y aviso de actualización que desaparece al regenerar.

## Límites y siguientes entregas

Biblioteca semilla menor a 200 ejercicios, ampliable; contenido redactado originalmente, sin medios externos de licencia incierta. Revisión por profesional del ejercicio pendiente. Sin backend, sincronización, diagnóstico, nutrición prescriptiva, wearables ni IA generativa. El estado exacto de las funciones y pruebas se mantiene en TASKS.md.

## Ampliación 0.5 — superseries y tempo (requisitos previos)

- SUP-01: una pareja opcional por sesión, sólo ejercicios opuestos compatibles (empuje horizontal/remo o curl/extensión), máquinas/poleas conocidas, igual cantidad de series. Intermedio/avanzado con dos exposiciones limpias, buena recuperación y sin limitaciones; no combinar con otros métodos. No agrega ejercicios ni series.
- SUP-02: recorrido A1 → B1 → descanso → A2 → B2. Transición orientativa de 15 s tras A y descanso máximo de ambas prescripciones (mínimo 90 s) tras B. Registro individual; orden de confirmación guiado, pausa, sesiones parciales y correcciones preservadas. Desarmar sólo antes de registrar datos en ambos ejercicios.
- TMP-01: tempo opcional fijo 3–1–1–0 (retorno excéntrico, pausa, esfuerzo concéntrico, pausa), en ejercicios de máquina/polea elegibles con experiencia/historial. Guía escrita, sin afirmar medición automática ni metrónomo. Reemplaza método, conserva series y requiere revisar carga.
- TMP-02: contabilizar cinco segundos por repetición, descansos y caminata. Superseries mantienen reserva conservadora de descansos completos para no gastar ahorro teórico en más series. Sin recomendaciones automáticas de kilos especiales.
- DATA-04: respaldo schema 1 compatible, métodos versionados y pareja recíproca validada. Historial identifica pareja/tempo; gráficos separados de tradicionales.

Aceptación: elegibilidad y rechazo por nivel/dolor/historial/equipo/tiempo, pareja sin aumento de volumen, orden A/B, restauración atómica, tempo en presupuesto, importación inválida sin reemplazo, persistencia offline, registros parciales y recorridos móviles. No se modifican automáticamente programas existentes.
