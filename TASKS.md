# Tareas y estado — FORJA GYM 0.7.5

## Inactividad 0.7.5 — 2026-12-11

IDLE-01/03 definidos previamente. Pausa tras 15 minutos sin cambios de entrenamiento, corte exacto persistente, reconciliación al volver y aviso global con continuar/revisar fin. Compatibilidad con borradores antiguos y pausas manuales, sin push ni finalización automática. Compilación y 351 unitarias aprobadas. Nueve recorridos nuevos aprobados en WebKit/iPhone y Chromium/iPhone/Android: umbral con reloj controlado, registro que renueva el plazo, navegación, pausa manual, retorno tardío offline, respaldo, continuación, revisión de fin, borrador antiguo, error de escritura y reintento. Regresión de duración y entrenamiento aprobada. Finalizar también reconcilia la inactividad antes de guardar, incluso si se pulsa antes del intervalo al volver a la app; regresión unitaria específica aprobada. Captura móvil del aviso inspeccionada; formato correcto. **0.7.5 publicada**: [commit a3105b0](https://github.com/recepcionpiip/Forja-GYM/commit/a3105b00aa65db9ef82827fc30fb0b54ac2cfe6e), [CI aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48782884035) con 351 unitarias y 87 recorridos funcionales sin fallos/reintentos, y [Pages aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48783712538). Prueba HTTPS exigió 0.7.5 y verificó manifest/iconos, 61 ejercicios/60 imágenes offline y 320 px. En instancia pública aislada se importó un borrador ficticio con última actividad de dos horas atrás: se pausó en el corte exacto, contabilizó 25 minutos desde el inicio en vez de 130, conservó aviso offline y al continuar mantuvo tiempo acumulado y 24,5 kg sin sumar la pausa; sin errores JavaScript. Prueba física con suspensión real de iOS pendiente.

## Duración 0.7.4 — 2026-12-11

TIME-01/03 definidos previamente. Corrección explícita de minutos y fecha/hora de fin al finalizar o desde historial, revisión obligatoria de borradores >3 horas u otro día, validación de intervalos y preservación de series. Sin migración, autoestimación ni cierre por inactividad. Compilación y 339 unitarias aprobadas. 21 recorridos focalizados aprobados en WebKit/iPhone y Chromium/iPhone/Android: sesión olvidada, corrección de historial, cancelación, validación, fallo de guardado/reintento, respaldo y recarga offline; también regresión de alta/entrenamiento. Corregido un selector de prueba que buscaba 60 sin la unidad min. Formato y revisión visual de editor móvil correctos. **0.7.4 publicada**: [commit 18bd7a4](https://github.com/recepcionpiip/Forja-GYM/commit/18bd7a450f64527f1936286d98592f6571a2cac1), [CI aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48768804502) con 339 unitarias y 78 recorridos funcionales sin fallos ni reintentos, y [Pages aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48769692240). Prueba HTTPS exigió versión 0.7.4 y verificó manifest, iconos, 61 ejercicios/60 imágenes offline y 320 px. En una instancia pública aislada con datos ficticios se corrigió 900 → 60 minutos y fecha/hora de fin, se guardó sin conexión y recargó conservando 24,5 kg y series, sin errores JavaScript. Prueba física en iPhone pendiente.

## Actualización y fichas 0.7.3 — 2026-12-10

UPDATE-04/05 y GLASS-03 definidos antes de implementar. Estado automático de versión en Perfil, descarga verificada con SHA-256, navegación desde el paquete activo y confirmación del controlador antes de recargar. Ficha compartida con cierre fijo, safe-area y vidrio; barra inferior más transparente. Sin migraciones ni cambios deportivos. 322 unitarias y 15 recorridos focalizados aprobados en WebKit/iPhone, Chromium/iPhone y Chromium/Android: actualización con HTTP cacheable/otra ventana abierta, conservación del borrador, integridad fallida y reintento, offline, guías y cierre en 320 px/paisaje/insets simulados. PWA local aprobada. Capturas de móvil y Perfil inspeccionadas. **0.7.3 publicada**: [commit dbc1506](https://github.com/recepcionpiip/Forja-GYM/commit/dbc15068fc070a6ad0d0c12ef4cbe0ddc6c83583), [CI aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48587210641) con 322 unitarias y 72 recorridos funcionales sin fallos ni reintentos, y [Pages aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48588348483). La verificación HTTPS exigió 0.7.3 y confirmó manifest, iconos, marca azul, 61 ejercicios/60 imágenes offline y 320 px sin errores JavaScript. Prueba adicional sobre la publicación real: navegador Chromium aislado mantuvo abierta 0.7.2 durante el despliegue y actualizó a 0.7.3 mediante el botón existente, mostrando la cabecera fija y el nuevo estado sin cerrar/reabrir. Prueba física en iPhone de esta corrección pendiente.

## Apariencia 0.7.2 — 2026-12-10

GLASS-01/02 y BRAND-01 definidos antes de implementar, tras aprobar el usuario la vista previa. Estilos de vidrio en controles, estados táctiles/accesibles, navegación flotante, logo con hash y nuevos iconos de instalación. Sin cambios de datos ni motor; Apple Watch pospuesto. 317 unitarias aprobadas. Tres recorridos nuevos de marca/control y tres de actualización real aprobados en WebKit/iPhone, Chromium/iPhone y Chromium/Android: caché antigua verde, marca nueva azul offline, 320 px, áreas táctiles, foco por teclado, serie completada, pausa y alto contraste. Corregida la prueba de foco para entrar con teclado en lugar de esperar foco visible tras un toque. Compilación/formato y comprobación PWA local correctos. Inicio, Rutinas, Perfil y entrenamiento inspeccionados en móvil, más vista de escritorio. Contraste calculado sobre los colores compuestos del botón principal: mínimo 5,66:1; secundarios 8,39:1 y completado 8,29:1. Publicada; prueba física pendiente.

**0.7.2 publicada y verificada en HTTPS**: commit [5ad0ea6](https://github.com/recepcionpiip/Forja-GYM/commit/5ad0ea641cd96e5b6d976426c3c2c32aac694be1), [CI aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48582344435) con 317 unitarias y 66 recorridos funcionales sin reintentos fallidos, y [Pages aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48583372590). La prueba pública exigió versión 0.7.2 y comprobó SVG azul con hash, favicon coincidente, nuevas rutas de iconos, confirmación de versión en Perfil, recarga offline, 61 ejercicios y las 60 imágenes sin red. Sin errores JavaScript ni desbordamiento a 320 px. Los 159 archivos publicados coinciden con los locales. Prueba en iPhone físico pendiente.

## Corrección 0.7.1 — 2026-12-10

NEXT-01/03 definidos antes de implementar. Se reemplaza la búsqueda exclusiva por plan activo y posición en el arreglo por continuidad cronológica sobre sesiones finalizadas con trabajo real, conservada entre versiones equivalentes. Inicio explica la siguiente sesión y prioriza borradores. Si cambia la estructura, permite elegir desde Rutinas. Sin migración ni registros inventados. 317 unitarias aprobadas y seis recorridos nuevos de continuidad en WebKit/iPhone, Chromium/iPhone y Chromium/Android: segundo día como primera sesión, regeneración real, siguiente día, recarga offline, exportación/importación, borrador pausado y cambio de estructura con elección. Verificación completa aprobada en CI: 317 unitarias y 63 recorridos funcionales, sin reintentos fallidos.

**0.7.1 publicada y verificada en HTTPS**: commit [1cd4a89](https://github.com/recepcionpiip/Forja-GYM/commit/1cd4a898f62226a9aac85955034455118645df9a), [CI aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48574238869) y [Pages aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48575210672). La comprobación pública exigió versión 0.7.1: Perfil confirma versión vigente, manifest/iconos/scope correctos, recarga offline, 61 ejercicios y 60 imágenes sin red, sin errores JavaScript ni desbordamiento a 320 px. Captura de continuidad en iPhone inspeccionada. Los 152 archivos publicados coinciden con los locales. Prueba en teléfono físico pendiente.

## Ampliación 0.7.0 — 2026-12-10

UI-07 y UPDATE-01/03 definidos antes de implementar. Usuario eligió grafito neutro + azul. Superficies sin dominante verde, variables de paleta, iconos/tema coherentes y guías musculares conservadas. Perfil muestra versión y actualizador real con búsqueda, descarga completa, instalación explícita y retorno a Perfil. Rutinas distingue generación de programa de actualización del software.

- 305 unitarias y los 57 recorridos funcionales completos aprobados. Nueva actualización entre dos compilaciones reales aprobada en WebKit/iPhone, Chromium/iPhone y Chromium/Android: versión vigente, descarga, bloqueo con sesión activa, activación explícita, peso y borrador pausado conservados, recarga offline, error HTTP y reintento.
- Inicio, Rutinas y Perfil inspeccionados a ancho móvil. Contrastes medidos en tarjeta de actualización: texto 16,30:1, secundario 8,23:1 y botón 14,07:1. Compilación y formato correctos. Prueba en dispositivos físicos pendiente.
- **0.7.0 publicada y verificada en HTTPS**. Commit [`26ceecd`](https://github.com/recepcionpiip/Forja-GYM/commit/26ceecd895baae8e63644bee862ddf55cf3ed57b), [CI aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48569807299) con 305 unitarias y 57 recorridos funcionales, y [Pages aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48570725450). `pnpm test:pwa` exigió versión pública 0.7.0 y verificó que Perfil confirma la versión vigente, manifest, iconos, scope, recarga offline, 61 ejercicios y las 60 imágenes sin red, sin errores JavaScript ni desbordamiento a 320 px. Los 148 archivos publicados coinciden con los locales. Sin migración de datos ni regeneración de rutinas.

## Ampliación 0.6.0 — 2026-12-10

VIS-01/05 definidos antes de implementar. Tras rechazar el prototipo SVG, el usuario aprobó la muestra ilustrada de curl el 2026-12-10. Catálogo reemplazado por 60 WebP originales generados para los 61 ejercicios, con miniaturas en biblioteca/rutina/sesión y ampliación táctil, instrucciones y mapa con leyenda. Simply Fitness se consultó como referencia visual; no se redistribuyen sus imágenes.

- Compilación y 297 pruebas unitarias aprobadas. Los 54 recorridos funcionales pasaron en WebKit/iPhone, Chromium/iPhone y Chromium/Android, incluidos seis nuevos de guías. Verifican carga de las 60 imágenes sin red, cierre/foco, campos de series conservados y ancho de 320 px.
- Inspeccionadas las ilustraciones y capturas móviles. Corregidos pares contralaterales, apoyos y variantes de equipo; revisión profesional independiente pendiente. Recursos locales: 2,86 MB; no requiere regenerar planes ni migra datos. La app no consume servicios de imágenes.
- **0.6.0 publicada y verificada en HTTPS**. Commit [`4e1de35`](https://github.com/recepcionpiip/Forja-GYM/commit/4e1de35e5b90212ce84a08350780ad0eef6dbd2b), [CI aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48561746759) con 297 unitarias y 54 recorridos funcionales, y [Pages aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48562478378). `pnpm test:pwa` exigió versión pública 0.6.0 y verificó manifest, iconos, scope, recarga offline, 61 ejercicios y decodificación de las 60 imágenes sin red, sin errores JavaScript ni desbordamiento a 320 px. Los 143 archivos publicados coinciden con los locales. Prueba en iPhone físico pendiente.

## Corrección 0.5.1 — 2026-12-09

INPUT-01/03 definidos antes de implementar. Separa texto de edición y dato numérico, permite borrar campos, selecciona el valor al tocar y admite coma/punto decimal. Gestiona el gesto táctil para que WebKit no colapse la selección al colocar el cursor. Conserva límites, guardado y cambios externos de carga.

- **0.5.1 publicada y verificada en HTTPS**. Commit [`1bcff09`](https://github.com/recepcionpiip/Forja-GYM/commit/1bcff091c9867fca1ff5b9f3eec41fd13df7dab1), [CI aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48444267367) y [Pages aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48444920961).
- Compilación y formato aprobados; 295 unitarias y 48 recorridos funcionales correctos en CI sin reintentos. La nueva regresión táctil pasó también localmente en WebKit/iPhone, Chromium/iPhone y Chromium/Android tras corregir la selección en WebKit. Cubre cero, borrado, decimales, RIR/flechas, reemplazo, sugerencia, invalidación de serie, recarga offline y finalización con valores reales.
- `pnpm test:pwa` exigió versión pública 0.5.1: manifest, PNG, scope, recarga offline, 61 ejercicios y viewport de 320 px correctos, sin errores JavaScript.
- Texto intermedio sólo local al campo; el modelo y respaldo siguen numéricos. Sin cambios de reglas deportivas ni esquema. No requiere regenerar planes; prueba en iPhone físico pendiente.

## Ampliación 0.5.0 — 2026-12-09

Implementados SUP-01/02, TMP-01/02 y DATA-04, definidos antes de los módulos. Superseries opcionales con pareja recíproca, orden A/B, descanso y restauración atómica. Tempo 3–1–1–0 con guía explícita y cinco segundos por repetición en el presupuesto. Historial, respaldos y separación de métodos conservados. No requieren regenerar rutinas.

- **0.5.0 publicada y verificada en HTTPS**. Commit [`6ab26cf`](https://github.com/recepcionpiip/Forja-GYM/commit/6ab26cfefe8daaa80c41bf0a327b53ecaf638569), [CI aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48352109435) y [Pages aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48352772131).
- 295 pruebas unitarias y 45 recorridos funcionales móviles aprobados localmente y en CI final sin reintentos; compilación y formato correctos. Incluyen orden A/B, descansos, bloqueo de cambios con datos, pausa, recarga offline, historial, respaldo y principiantes. La prueba de tempo espera ahora la confirmación en IndexedDB antes de recargar; nueve repeticiones locales adicionales aprobadas.
- `pnpm test:pwa` sobre la URL pública exigió versión 0.5.0: manifest, PNG, scope, recarga offline, 61 ejercicios y viewport de 320 px correctos, sin errores JavaScript. Pruebas en teléfonos físicos pendientes.
- Una pareja por sesión o un ejercicio con otro método, sin combinarlos; dos exposiciones limpias y recuperación adecuada. No se agregan series ni se prescriben kilos.
- Capturas móviles inspeccionadas. Tempo no mide movimiento ni tiene metrónomo. Superseries sólo unen ejercicios elegibles ya presentes; no generan nuevas parejas en la rutina base. El presupuesto mantiene descansos completos como reserva conservadora.

## Ampliación 0.4.0 — 2026-12-09

Implementados WALK-01/05, definidos en SPEC antes de desarrollar asignación de caminata, registro enlazado e interfaz compartida. Objetivos sugeridos separados de minutos realmente realizados; corrección/desmarcado, idempotencia, presupuesto temporal y compatibilidad con datos anteriores. **Versión 0.4.0 publicada y verificada en HTTPS** el 2026-12-09.

- Commit publicado: [`80e2bb6`](https://github.com/recepcionpiip/Forja-GYM/commit/80e2bb6676401bb7b45bd4b609aca33192ca758a). [CI aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48345692058): 276 unitarias y 36 funcionales, sin reintentos fallidos. [Pages aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48346401592).
- `pnpm test:pwa` sobre [la URL pública](https://recepcionpiip.github.io/Forja-GYM/), exigiendo versión 0.4.0: manifest, iconos PNG, scope, 61 ejercicios, recarga offline y viewport de 320 px correctos; sin errores JavaScript. Los 69 archivos publicados coinciden con la fuente local verificada. La prueba en teléfonos físicos continúa pendiente.

- `pnpm test`: **276/276** unitarias aprobadas; incluye asignación de caminatas, reserva temporal para series/métodos y 77 pruebas de repositorio. `pnpm build` y `pnpm format:check` correctos.
- **36 recorridos funcionales** verificados localmente en WebKit/iPhone, Chromium/iPhone y Chromium/Android: 27 existentes y nueve nuevos para caminatas. Incluyen minutos reales, corrección, pausa, recarga offline, respaldo, actualización explícita e historial conservado. La captura de página completa usa píxeles CSS para respetar el límite de WebKit.
- Fallo de IndexedDB inyectado exclusivamente en pruebas: no se muestra confirmación falsa al navegar o cancelar la edición; reintentos global y contextual guardan el mismo registro. Finalizar fuerza no duplica cardio; desmarcar conserva registros manuales. Captura móvil inspeccionada.
- Caminata de 5–15 minutos sólo dentro del tiempo disponible, sin desplazar fuerza/abdomen; omisiones explicadas. El mayor entre minutos planificados y reales se reserva al agregar series o cambiar métodos. Los planes anteriores requieren **Actualizar rutina con caminata**, conservando historial. Sin cronómetro de caminata, distancia ni calorías.

## Ampliación 0.3.0 — 2026-12-09

Implementados los requisitos FOC-01/04, BAL-01/03/04, DATA-03 y SET-03 definidos antes de sus cambios: reparto semanal, tres variantes de grupos protagonistas en días fuertes, reducción liviana, niveles diferenciados, prioridades explícitas y ninguna asignación por sexo. Catálogo de 61 ejercicios. **Versión 0.3.0 publicada y verificada en HTTPS** el 2026-12-09.

- Commit publicado: [`703564f`](https://github.com/recepcionpiip/Forja-GYM/commit/703564fd9bee7814a02fc589546ecb7727e691a4). [CI aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48336524967): 227 unitarias y 27 funcionales, sin reintentos fallidos. [Pages aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48337016883).
- `pnpm test:pwa` sobre [la URL pública](https://recepcionpiip.github.io/Forja-GYM/), exigiendo versión 0.3.0: manifest, iconos PNG, scope, biblioteca de 61 ejercicios, recarga offline y viewport de 320 px correctos; sin errores JavaScript.

- `pnpm test`: **227/227** unitarias aprobadas: motor 52, familias complementarias 2, métodos 63, preparación 24, series adicionales 20, métricas 18 y repositorio 48.
- `pnpm build`: TypeScript y PWA de producción correctos. `pnpm test:e2e`: **27/27** flujos locales aprobados en WebKit/iPhone, Chromium/iPhone y Chromium/Android. Incluyen edición de prioridades/perfil, aviso tras recarga, actualización explícita, historial y desglose semanal. CI repitió y aprobó la suite sobre el SHA exacto antes de publicar.
- Pruebas de respaldos de 378 combinaciones de nivel, días, minutos, equipo y preparación: preservan énfasis/focos; planes anteriores siguen admitidos. Se rechazan variantes redundantes presentadas como cobertura completa.
- Intermedio, cinco días automáticos, equipo completo y 60 minutos: bloques fuertes de pecho/tríceps, espalda/bíceps y cuádriceps/femorales cumplen 3/3 variantes; días fuertes 49/49/49 min y livianos 34/31. Bíceps: 7 series directas + 4 indirectas ponderadas. Los 14 grupos tienen aporte estimado, sin afirmar trabajo directo lumbar donde sólo hay indirecto.
- En ese perfil, prioridad piernas/glúteos suma una serie directa de cuádriceps y una de femorales; glúteos aumenta por la contribución de ambos movimientos. Conserva torso y abdomen, tiempo ≤60 y topes semanales. También verificados avanzado por grupos, PPL de seis días, equipo limitado y limitaciones.
- Revisión independiente completada. Corregidos focos redundantes al importar, bloqueo incorrecto de dosis normales de dos series y control de duración al agregar una serie, incluyendo descansos de métodos especiales.

Límite explícito: tres variantes se aplica a protagonistas de días fuertes cuando existe biblioteca compatible y presupuesto. No obliga tres ejercicios de cada músculo secundario, no modifica planes antiguos y no sustituye revisión profesional. Grupos con pocas familias disponibles muestran cobertura parcial. Instalar/probar en teléfonos físicos sigue siendo necesario.

## Ampliación 0.2.0 — 2026-12-09

Implementados: reserva abdominal directa al final de hasta dos sesiones separadas, accesorios de dos series y mayor variedad según tiempo/nivel, métodos optativos Escalera 3–7 y Bilbo adaptado, metas/cronómetro por tramo, protección de registros y de volumen, historial y gráficos por método. Actualizados los nueve documentos SDD; fuentes oficiales y estudios diferenciados de las adaptaciones. Ampliación publicada y verificada en HTTPS: commit `00d7cdf28fda92a1f2acc42e2f222da11b95babf`, [CI aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48327825483) con 200 pruebas unitarias y 24 funcionales, [Pages aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48328329847). Se ejecutó `pnpm test:pwa` contra la URL pública con `FORJA_EXPECT_VERSION=0.2.0`: versión, manifest, PNG, scope, offline, biblioteca y vista de 320 px correctos. Abajo se conserva la evidencia de la entrega inicial.

- Pruebas unitarias: **200/200** aprobadas en seis archivos (motor 36, métodos 63, sesiones 24, presupuesto 16, métricas 18, repositorio 43).
- TypeScript y build de producción correctos, nueve recursos precacheados. PWA local: manifest, iconos, scope, offline, biblioteca y viewport de 320 px aprobados.
- Pruebas funcionales: **24/24** aprobadas en tres navegadores móviles emulados: 15 recorridos de regresión y nueve de métodos. Escalera con pausa, recarga offline y respaldo; Bilbo con descanso de 180 s y restauración; bloqueo de principiantes. Capturas móviles inspeccionadas; corregido solapamiento de etiqueta de serie en pantalla estrecha.
- Respaldos anteriores compatibles; métodos desconocidos, sin base, con versión inválida o estructura inconsistente rechazados antes de escribir. Los programas existentes requieren generar una nueva versión para adoptar la distribución, conservando su historial.
- Pendientes específicos: ciclo Bilbo oficial, protocolos independientes cluster/rest-pause, más de una vuelta de escalera y revisión profesional de estas adaptaciones. No se presentan como opciones disponibles ni superiores a las series tradicionales.

## Entrega inicial 0.1.0

Actualizado: 2026-12-09. Los requisitos y criterios se definieron en SPEC.md antes de implementar. Entrega: primera versión funcional **publicada y verificada en GitHub Pages**. Repositorio público: [recepcionpiip/Forja-GYM](https://github.com/recepcionpiip/Forja-GYM). Aplicación HTTPS: [FORJA GYM](https://recepcionpiip.github.io/Forja-GYM/). La instalación en iPhone/Android físicos sigue pendiente.

| Fase | Resultado entregado                                                                                                                      | Estado                                                        |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 1    | Nueve documentos SDD, fuentes solicitadas y ciencia primaria verificada, contratos y diseño                                              | Implementado                                                  |
| 2    | 55 ejercicios originales, 14 grupos musculares, estructuras de organización, equipo, restricciones, tiempo y volumen                     | Implementado como biblioteca inicial                          |
| 3    | Interfaz móvil grafito/lima, cinco destinos, perfil adulto completo, búsqueda/filtros y generación explicada                             | Implementado                                                  |
| 4    | Series reales, kg/reps/RIR, técnica/molestias, sustitución, agregar/quitar, borrador persistente, pausa y descanso                       | Implementado                                                  |
| 5    | Doble progresión revisable, historial de programas/sesiones, revisión a seis semanas, estancamiento y descarga                           | Implementado; periodización avanzada pendiente                |
| 6    | Gráficos de peso/carga en ventanas 7/30 días y año, series por músculo, récords, asistencia, duración, tonelaje, medidas, fotos y cardio | Implementado; comparativas avanzadas pendientes               |
| 7    | IndexedDB, respaldos validados, manifest, PNG, SW offline, CI y publicación manual Pages                                                 | Publicado y verificado en HTTPS; instalación física pendiente |

## Verificaciones ejecutadas

- `pnpm test`: **123/123** pruebas unitarias, cinco archivos. Motor 28, preparación de sesión 24, presupuesto al agregar series 16, métricas 18, persistencia/respaldos 37.
- `pnpm build`: TypeScript estricto y compilación de producción correctos; nueve recursos locales precacheados.
- `pnpm test:e2e`: **15/15** recorridos aprobados, cinco casos en iPhone emulado con WebKit, iPhone emulado con Chromium y Pixel/Android emulado con Chromium.
- Casos de motor: principiante, intermedio cinco días, avanzado, 1–7 días y todos los objetivos, equipo limitado, restricciones, recomposición, progresión, sustituciones y topes semanales. Borradores y sesiones parciales no inventan cumplimiento ni habilitan aumentos.
- Persistencia: recarga, exportar → eliminar → importar, respaldo inválido que preserva datos, referencias/IDs y rangos. Fotos, cardio y medidas cubiertos en roundtrip de repositorio; recorrido visual completo de fotos/perímetros todavía requiere prueba manual.
- Offline real en navegador: desconexión del contexto y recarga, biblioteca, navegación y perfil persistentes. Corregido el cache miss de CSS/JS con `Vary: Origin` en Chromium, sin depender de la caché HTTP.
- `scripts/check-pwa.mjs`: manifest, iconos PNG, scope, recursos offline y vista de 320 px; verificada la subruta `/Forja-GYM/` de un build equivalente a GitHub Pages. Corregido el desbordamiento del calendario en pantallas pequeñas.
- Inspección visual de capturas móviles y escritorio. Foco/Escape/Tab del modal de ejercicios probado. No se afirma certificación WCAG ni prueba física.

## Publicación HTTPS completada

- Repositorio público con rama `main`, Pages configurado con GitHub Actions y aplicación publicada en [https://recepcionpiip.github.io/Forja-GYM/](https://recepcionpiip.github.io/Forja-GYM/).
- Commit de aplicación publicado: [`af0cd43e0595d39c98c013b1e390bd595e9a1aaf`](https://github.com/recepcionpiip/Forja-GYM/commit/af0cd43e0595d39c98c013b1e390bd595e9a1aaf). [Workflow Pages aprobado](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48322738309).
- [CI aprobado en GitHub Actions](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48322193389): 123 pruebas unitarias y 15 recorridos funcionales.
- `pnpm test:pwa` ejecutado sobre la URL pública: manifest, iconos PNG, scope, recarga offline, biblioteca de 55 ejercicios y viewport de 320 px correctos, sin errores JavaScript.
- README incluye instalación desde Safari y traslado manual de respaldos desde localhost. La publicación no migra datos personales entre orígenes automáticamente.

## Pendientes y límites explícitos

1. **Revisión profesional independiente del contenido y del motor.** La validación de datos y pruebas no equivalen a validación clínica. Restricciones y ventanas 24/48 h son heurísticas conservadoras, no rehabilitación ni medición fisiológica.
2. **Ampliar a más de 200 ejercicios** con revisión y medios de licencia verificada. Actualmente 55, instrucciones originales y mapa SVG propio, sin videos. Sentadilla y banca con barra se pueden consultar pero no se generan hasta registrar rack/seguros.
3. **Instalar y usar en iPhone y Android físicos.** Probar cambio de app, bloqueo de pantalla, recuperación del borrador, cuotas/expulsión de almacenamiento, VoiceOver/TalkBack y modo avión. El descanso no garantiza notificaciones en segundo plano.
4. **Evolución del motor.** No aumenta automáticamente volumen a largo plazo ni cambia nivel de experiencia; conserva ejercicios productivos, sugiere cargas y revisiones y recorta ante fatiga. Sin periodización competitiva, planificación nutricional, análisis de técnica ni calorías calculadas. Objetivo secundario influye sólo en cardio compatible; intervalos sólo recomendación contextual, sin protocolo automático.
5. **Sincronización y seguridad futura.** Sin backend, cuentas, cifrado propio, telemetría ni wearables. Datos por navegador/origen; exportar respaldos. Web Locks evita segunda pestaña editora si está disponible; no hay fusión de cambios.
6. **Métricas avanzadas.** Peso y carga tienen gráficos; asistencia/duración/frecuencia y estímulo se agregan por período. No hay comparador de perímetros ni evolución temporal individual de cada músculo en un gráfico dedicado; no inferir grasa o músculo.

## Criterio para continuar

Cada módulo nuevo comienza actualizando SPEC y su documento de dominio, luego implementación y verificación. No activar funciones ficticias ni marcar los pendientes anteriores como completados por el solo hecho de tener componentes o tests.
