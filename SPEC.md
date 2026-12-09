# FORJA GYM — especificación funcional

Versión objetivo: 0.1.0, 2026-12-09. Estado: implementación inicial. Método: Spec Driven Development. Los requisitos y criterios siguientes preceden a la implementación; TASKS.md y CHANGELOG.md registran su verificación. Esta versión es una herramienta de planificación general para adultos, no una evaluación médica ni un entrenador clínico.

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

## Límites y siguientes entregas

Biblioteca semilla menor a 200 ejercicios, ampliable; contenido redactado originalmente, sin medios externos de licencia incierta. Revisión por profesional del ejercicio pendiente. Sin backend, sincronización, diagnóstico, nutrición prescriptiva, wearables ni IA generativa. El estado exacto de las funciones y pruebas se mantiene en TASKS.md.
