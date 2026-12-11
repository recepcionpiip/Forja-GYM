# Ilustraciones de FORJA GYM

Estilo aprobado por el usuario el 2026-12-10 a partir de la muestra de curl: figura humana proporcionada, dos posiciones, contorno azul oscuro, cuerpo claro, pantalón oscuro y músculos principales lima. Reemplaza el prototipo SVG rechazado; no publicar esos esquemas.

Creación mediante la herramienta integrada `imagegen`. Sin una API paga en la aplicación. La referencia de Simply Fitness se consultó por su calidad visual; no se redistribuye. Sus [condiciones](https://app.simplyfitness.com/terms-of-service) solicitan autorización para reutilizar sus ilustraciones. No presentar las imágenes nuevas como de Simply Fitness ni como validadas por un profesional.

Originales de trabajo en `artifacts/exercise-art/`; recursos de distribución en `public/exercise-art/`. Conversión técnica a WebP sin alterar el contenido. El catálogo debe asociar exactamente cada recurso con su ejercicio; los isométricos usan una postura. Revisar manos, agarres, trayectorias y continuidad del equipo.

## Prompt de la muestra aprobada

```text
Use case: scientific-educational. Create an ORIGINAL professional exercise instruction illustration for the mobile fitness app FORJA GYM. The supplied image is a STYLE AND QUALITY REFERENCE ONLY: clean human athletic anatomy, confident navy contours, off-white body, clear isolated equipment and two distinct movement positions. Do not recreate its person, rowing exercise, composition details, or machine. Draw a new human subject and a different exercise.
Exercise: standing dumbbell biceps curl. Landscape composition with two equally sized full-body illustrations of the SAME realistically proportioned adult athlete, three-quarter front view, facing slightly right, feet hip-width, knees soft, upright neutral torso. LEFT: starting position, upper arms hanging beside ribcage, elbows nearly extended, one dumbbell in each hand by the outer thighs, palms forward. RIGHT: end position of simultaneous curl, both elbows flexed about 110 degrees, dumbbells in front of shoulders, upper arms still beside ribcage and elbows fixed, shoulders down, straight wrists. Two arms and two legs per figure, believable hands wrapping grips, identical dumbbells in both poses. Body position, stance and camera unchanged between poses.
Style: polished bespoke fitness-anatomy editorial illustration, crisp ink-like dark navy contour, realistic limb volumes and natural joints, precise subtle anatomical lines, restrained cel shading in cool gray. Human figure, NOT stick figure, NOT mechanical mannequin, NO circular joint markers, NO geometric capsule limbs. Moderately athletic adult, natural seven-and-a-half head proportions, simple short dark hair, navy shorts to mid thigh and neutral trainers. White/very pale cool body; highlight ONLY anterior biceps muscle bellies in vivid lime green #c6f65b with natural anatomical boundaries. Remaining body off-white with navy contours, no green shoulders, no green chest, no green forearms. Dumbbells graphite gray with realistic ends and handles, no weight numbers. Clear visual hierarchy and silhouette readable as a small thumbnail but professionally detailed when enlarged. Adequate margin around both full bodies, equal scale, no clipping.
Output: true transparent background, no floor, no setting, no text, no labels, no logos, no watermark, no panels, no title, no arrows. This is an original visual style proposal, not a certified anatomy diagram.
```

## Estado

Catálogo de 70 ejercicios cubierto por 69 recursos WebP locales, 3.279.506 bytes en total. Curl femoral genérico muestra la variante sentada y comparte su recurso; la nota de la guía lo aclara. Las planchas y hollow hold muestran una postura sostenida. El resto tiene dos posiciones orientativas. Revisión visual realizada durante la creación; corregidos apoyos, pares contralaterales, mecánica del curl predicador y femoral sentado y variante acostada de tríceps. Esto no constituye una validación profesional de anatomía o técnica.

El [registro de prompts](docs/exercise-art-prompts.json) conserva el prompt común, las variantes, las correcciones y los destinos finales en `public/exercise-art/`. El prompt exacto del primer jalón no se conservó; se documenta esa excepción. Los PNG de trabajo están en `artifacts/exercise-art/` (ignorados por Git); los WebP finales se versionan y precachean. La conversión reproducible desde esos PNG se ejecuta con `node scripts/encode-exercise-art.mjs`. No requiere llamadas de generación en la aplicación ni en CI.

## 0.9 — abdominales, 2026-12-11

Ocho recursos originales nuevos creados con imagegen y convertidos técnicamente a WebP. Inspección de apoyos, posiciones de pelvis y extremidades; corregidos toques de talón (tronco demasiado elevado) y bicicleta (poses duplicadas, reemplazadas por preparación y giro). Crunch, crunch inverso y toques de hombro muestran dos fases; planchas laterales y hollow hold muestran una postura. Las páginas Myprotein/Nutrium sirven de referencia de selección, no de recursos gráficos. Resumen de indicaciones y correcciones en [prompts de abdominales](docs/core-art-prompts.json). Originales locales ignorados por Git; finales en public/exercise-art. Conversión: `node scripts/encode-exercise-art.mjs artifacts/exercise-art/core-generated.json`. Revisión visual de desarrollo, no validación profesional independiente.

## 0.9.1 — cruces en polea, 2026-12-11

Un recurso adicional original, 46.600 bytes WebP, inspeccionado en dos posiciones con cables conectados, apoyo estable y pectorales resaltados. [Prompt exacto y procedencia](docs/chest-art-prompt.json); herramienta imagegen integrada. Original de trabajo en artifacts/exercise-art/cable-crossover.png, final en public/exercise-art/cable-crossover.webp. Conversión técnica con `node scripts/encode-exercise-art.mjs artifacts/exercise-art/chest-generated.json`. No equivale a revisión profesional independiente.
