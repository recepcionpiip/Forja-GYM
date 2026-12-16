# FORJA GYM

Aplicación de entrenamiento para adultos, pensada para usar desde el celular. React, TypeScript, Vite, Tailwind CSS e IndexedDB. El motor genera programas mediante reglas locales explicables; no utiliza una API de inteligencia artificial ni servicios pagos.

Versión funcional **0.11.1**, en desarrollo inicial. El estado de cada requisito y la validación realizada están en [TASKS.md](TASKS.md). No es un producto sanitario ni reemplaza la evaluación de un profesional.

Durante un ejercicio tradicional, tocá **Agregar serie** al pie de las series o junto a **Ver series** si ya completaste el ejercicio. Se abre una fila pendiente hasta un máximo de seis por ejercicio. Podés quitar la última si todavía no la completaste. Los avisos de tiempo, volumen y recuperación son orientativos. La sesión debe estar activa y sin molestias registradas en ella. Los métodos con bloques fijos mantienen sus tramos. El cambio se guarda para esa sesión y no modifica la rutina.

Para volver a empezar después de una semana incompleta, tocá **Inicio → Cambiar día → Día 1** y después **Empezar sesión**. También podés elegir cualquier otro día de fuerza. La elección se guarda aunque cierres la app. Para deshacerla, entrá otra vez en **Cambiar día** y tocá **Volver al orden automático**. Al terminar el entrenamiento, FORJA sigue desde el día que hiciste. Si ya hay una sesión abierta, Inicio prioriza continuarla. Los días salteados quedan sin registrar y se conserva el historial.

Al final de cada día y de la sesión aparece **Estiramientos del día**. Expandilo y tocá una miniatura para ver la postura, instrucciones y tiempo: 20–30 segundos por posición/lado, una vuelta suave. En Rutinas usa los músculos principales programados; durante el entrenamiento, sólo ejercicios con series completadas. Filtra las limitaciones del perfil y retira las sugerencias si registrás molestias. El tiempo indicado es adicional a fuerza/caminata; podés omitirlo. Son guías opcionales sin registro de cumplimiento ni cronómetro propio, no series de fuerza. Las 12 ilustraciones funcionan offline y se incorporan a programas existentes sin regenerarlos ni cambiar el historial.

Entrega de prueba confirmada por el usuario en iPhone bloqueado tras corregir el transporte de Cloudflare. Si ya hay una prueba programada, repetir el toque conserva el mismo aviso. Los errores indican si se alcanzó una cuota, venció la suscripción o falló el servidor.

**Avisos opcionales:** en la app instalada, abrí **Perfil → Avisos del entrenamiento → Activar avisos** y aceptá el permiso del iPhone. Elegí recordatorio tras 15 minutos sin registros y/o aviso al terminar el descanso. **Enviar aviso de prueba** programa uno para 15 segundos después: bloqueá el teléfono para comprobarlo. Requiere iOS 16.4 o posterior, Internet y notificaciones habilitadas; Enfoque puede silenciar o demorar la recepción. No hay contador en vivo en pantalla bloqueada: Live Activities requiere una app nativa. Al tocar un aviso se abre el entrenamiento sin reanudarlo automáticamente.

Cloudflare Workers Free conserva sólo suscripción push, vencimientos y controles de entrega; los datos de entrenamiento siguen locales. Sincroniza tras guardar, reintenta al recuperar conexión y cancela al pausar/terminar/descartar. Si una cancelación no pudo llegar por falta de red, puede recibirse el recordatorio anterior; el mensaje no afirma que la sesión terminó. Desactivar avisos/borrar datos elimina la suscripción remota y requiere conexión si fue activada. La suscripción expira tras 30 días sin actualizar horarios. Los avisos no sincronizan entrenamientos entre dispositivos.

La sesión se pausa automáticamente tras **15 minutos sin registrar actividad**. Aparece «¿Seguís entrenando?» con **Seguir entrenando** o **Revisar y terminar**. Conserva series y excluye el tiempo posterior al vencimiento; continuar empieza un nuevo tramo. Si iOS suspendió la app, aplica la pausa al volver/reabrir con las marcas guardadas; no garantiza alertas en la pantalla bloqueada. Navegar o mirar la guía no reinicia el plazo. Los borradores anteriores sin marca empiezan a vigilarse al actualizar, sin recortar su tiempo pasado.

Si olvidaste finalizar una sesión, usá **Corregir duración y horario** al terminar: indicá minutos reales y fecha/hora de fin. Si ya la guardaste, entrá en **Progreso → Historial de entrenamiento → Ver sesión → Corregir duración y horario**. Conserva las series, cargas y repeticiones. Al pasar de 3 horas o cambiar de día se exige revisar antes de finalizar; no se estima ni recorta automáticamente el tiempo, ni se pausa por bloquear la pantalla.

Ficha de ejercicios con fondo translúcido y difuminado, cabecera fija y botón «Cerrar» siempre visible, fuera del área segura del iPhone. El contenido y las alternativas se desplazan debajo; se conserva el foco y el registro al volver.

Botones con efecto de vidrio inspirado en Liquid Glass y navegación inferior flotante. Conserva lectura clara, foco, movimiento reducido y alternativas sólidas según las capacidades/preferencias del navegador. Logo azul con URL versionada para evitar la imagen verde almacenada en caché. Se instala desde Perfil; no hace falta generar otra rutina ni borrar datos. El icono ya instalado en la pantalla de inicio puede tardar en renovarse por decisión de iOS.

Inicio continúa desde tu última sesión finalizada, aunque hayas empezado a registrar por el segundo día. Si regenerás una rutina con la misma estructura y secuencia, conserva tu posición. No necesitás cargar entrenamientos anteriores a usar la app. Una sesión pausada se ofrece primero; si cambiás la estructura del programa, elegí en Rutinas por dónde seguir. La app no marca días no registrados como realizados.

Diseño grafito neutro con acento azul. Para actualizar el software: **Perfil → Versión y actualizaciones**. Al entrar comprueba automáticamente y muestra la versión disponible o «Ya tenés la última versión de la app». Cuando la descarga está completa, tocá **Actualizar a [versión] y reiniciar**; abre el paquete nuevo sin tener que cerrar otras ventanas. Si falta conexión no afirma estar actualizado; conserva tus rutinas y registros. Pausá o finalizá la sesión antes de instalar y esperá a que termine el guardado. **Revisar y generar rutina**, en Rutinas, crea otro programa deportivo y no actualiza la aplicación. Para recibir este botón por primera vez desde 0.6, abrí con conexión, cerrá todas las ventanas de FORJA y volvé a abrir.

Guías visuales: los 70 ejercicios tienen ilustraciones del movimiento y músculos principales destacados. Tocá una miniatura en Rutinas o en la sesión, o abrí un ejercicio de la biblioteca, para ver la imagen ampliada, instrucciones y mapa de músculos principales/secundarios. Las 69 imágenes WebP (el curl femoral genérico comparte la variante sentada) ocupan 3,28 MB y quedan disponibles offline después de instalar la versión. No hace falta regenerar la rutina. Son ilustraciones orientativas generadas para FORJA; revisión profesional independiente pendiente. Procedencia y prompts en [EXERCISE_ART.md](EXERCISE_ART.md).

Carga móvil de series: el campo de peso empieza vacío con una referencia 0. Tocá un valor para seleccionarlo y reemplazarlo; podés borrar el campo completo mientras escribís. Los números válidos se guardan en el borrador, incluidos decimales. La corrección no requiere regenerar rutinas.

Superseries y tempo: durante una sesión, abrí **Superseries → Elegir pareja de ejercicios** o **Métodos → Tempo 3–1–1–0** dentro de un ejercicio. Son opcionales para usuarios con experiencia e historial suficiente; se explican los bloqueos. Superseries enlaza ejercicios presentes en orden A/B y conserva sus registros; tempo guía retorno de 3 s, pausa de 1 s y esfuerzo de 1 s. No hay medición automática ni metrónomo. Esta ampliación no requiere regenerar el plan.

Caminata integrada: los programas nuevos pueden incluir un bloque suave al final del día, dentro de los minutos disponibles. En Rutinas o durante el entrenamiento, ingresá minutos e intensidad reales y marcá **Completar caminata**. El registro se guarda de inmediato, aparece en Progreso y se puede corregir o desmarcar. No se duplica al finalizar fuerza. Para planes anteriores, tocá **Rutinas → Actualizar rutina con caminata**; genera una versión conservando el historial. Si no cabe una caminata o hay una limitación incompatible, la aplicación explica el motivo.

Rutinas distingue adaptación, días fuertes, livianos y recuperación. Los días fuertes de usuarios con experiencia buscan tres variantes complementarias para los grupos protagonistas, cuando caben en tiempo, equipo y presupuesto semanal. Se muestran los recortes y las series directas/indirectas de todos los músculos. Perfil permite elegir trabajo equilibrado o prioridad piernas/glúteos, además de preferencias individuales. El sexo no asigna dificultad ni cargas.

Después de editar el perfil, entrá en **Rutinas → Revisar y generar rutina** para adoptar la nueva distribución. Si hay cambios de perfil pendientes, también aparece **Actualizar rutina con mi perfil**. La aplicación conserva el programa anterior y las sesiones; no modifica un entrenamiento en curso ni recalcula tus registros. La actualización del software se realiza desde Perfil y no exige regenerar la rutina.

**Publicada:** [Abrir FORJA GYM](https://recepcionpiip.github.io/Forja-GYM/). Repositorio público: [recepcionpiip/Forja-GYM](https://github.com/recepcionpiip/Forja-GYM). El despliegue HTTPS y la comprobación PWA sobre la dirección pública finalizaron correctamente el 2026-12-10. La instalación y prueba en iPhone/Android físicos siguen pendientes.

## Ejecutar el proyecto

Requisitos: **Node.js 24**, **pnpm 11.25.0** y un navegador moderno. Si tu instalación de Node incluye npm y todavía no tenés pnpm, podés instalarlo con `npm install --global pnpm@11.25.0`. Conservá `pnpm-lock.yaml` en Git para obtener instalaciones reproducibles.

```sh
pnpm install
pnpm dev
```

Abrí la dirección que imprime Vite, normalmente `http://localhost:5173`. El servidor de desarrollo escucha en la red local para probar el diseño desde un celular conectado a la misma red. Una IP local servida por HTTP **no** verifica la instalación PWA ni el funcionamiento del service worker: esas pruebas requieren HTTPS o localhost en el mismo dispositivo.

```sh
pnpm test
pnpm build
pnpm preview
```

La compilación ejecuta TypeScript y genera `dist/`, incluido el service worker con caché de los archivos de la versión. La vista previa utiliza normalmente `http://localhost:4173`. El modo offline corresponde a la compilación de producción; no se registra el service worker en `pnpm dev`.

Para las pruebas funcionales:

```sh
pnpm exec playwright install chromium webkit
pnpm test:e2e
```

En Linux, si faltan bibliotecas del sistema: `pnpm exec playwright install --with-deps chromium webkit`. La configuración de Playwright controla el servidor de prueba. Ejecutar WebKit en una computadora no sustituye probar Safari en un iPhone real.

Con `pnpm preview` ya abierto, `pnpm test:pwa` comprueba manifest, iconos, scope, carga sin conexión y diseño a 320 px, y guarda capturas en `artifacts/`. Para una subruta, configurá `FORJA_TEST_URL` con la URL completa y barra final. `pnpm format:check` verifica formato; `pnpm format` lo aplica.

## Usar FORJA

La versión 0.2 reserva abdomen directo al final de hasta dos sesiones separadas y reparte accesorios en bloques de dos series. Con experiencia y tiempo suficiente puede ofrecer más ejercicios, respetando equipo, recuperación y topes semanales. Para aplicar estas reglas a un programa existente, entrá en **Rutinas → Revisar y generar rutina**; el historial anterior se conserva.

En **Rutinas** podés conocer los métodos. Durante la sesión, antes de ingresar datos del ejercicio, elegí **Escalera 3–7** o **Bilbo adaptado** y revisá la propuesta antes de aplicarla. Son optativos para intermedios/avanzados, con dos exposiciones recientes completas y controladas del mismo ejercicio. La app explica bloqueos por recuperación, equipo, tiempo y volumen. Se permite un único ejercicio especial por sesión. Escalera ofrece una vuelta 3/4/5/6/7, 15 s internos y 90 s finales; Bilbo adapta la primera serie del press en máquina a 15–50 repeticiones, con tres minutos de descanso. No se prescriben kilos ni ciclos oficiales ni se afirma que estos métodos superen a las series tradicionales. Los gráficos y el historial identifican cada método; los respaldos previos siguen siendo compatibles.

1. Completá el perfil y tus preferencias. La generación automatizada está disponible a partir de los 18 años.
2. Revisá el programa, el equipo requerido y las advertencias. Los primeros pesos se eligen mediante técnica y esfuerzo: la app no los calcula con tu peso corporal o sexo.
3. Iniciá una sesión y registrá cargas, repeticiones, RIR, técnica y molestias. Marcá únicamente las series realizadas. Podés pausar y reanudar el borrador.
4. Finalizá para guardar el historial. Una propuesta de progresión se revisa antes de usarla; no modifica automáticamente cargas ni datos previos.
5. Consultá progreso y registrá medidas/cardio cuando lo desees. Fuerza, peso y perímetros son indicadores separados; no equivalen a una medición directa de masa muscular o grasa.

Ante dolor, mareo o una contraindicación, detené la actividad y buscá orientación apropiada. Las exclusiones por zona corporal son filtros conservadores; no evalúan una lesión ni diseñan rehabilitación.

## Instalar en iPhone o Android

La primera apertura debe completarse **con conexión** para descargar todos los archivos. Volvé a abrir desde el icono instalado y verificá que cargue antes de salir sin conexión.

En **iPhone**, abrí [FORJA GYM](https://recepcionpiip.github.io/Forja-GYM/) en Safari, tocá **Compartir → Agregar a inicio** y confirmá. En versiones que muestran la opción, mantené **Abrir como app web** activada. Si no aparece la acción, revisá la lista de acciones de Compartir. Abrí el nuevo icono con conexión y esperá que la app indique que está lista para offline. [Instrucciones de Apple](https://support.apple.com/guide/iphone/iphea86e5236/ios).

En **Android**, abrí la dirección en Chrome y usá el menú **Instalar y crear acceso directo → Instalar**, o el aviso equivalente disponible en tu versión. [Instrucciones de Google](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=es).

Para verificar offline: abrí la instalación con conexión, esperá que termine la carga, cerrala, activá modo avión y abrila nuevamente. Comprobá biblioteca, perfil y un borrador; luego restaurá la conexión. No borres los datos del sitio como parte de esta prueba. El navegador puede liberar almacenamiento: exportá respaldos periódicamente.

El cronómetro recalcula el tiempo restante al volver a la app, pero el sistema puede suspender JavaScript en segundo plano. No hay alarma garantizada con la pantalla bloqueada. Para actualizar, finalizá o pausá la sesión y usá el botón de actualización en Perfil con conexión. Si una versión antigua aún no lo muestra, cerrá todas las ventanas de FORJA y abrí de nuevo con conexión.

## Datos y respaldos

Los datos de perfil, entrenamiento, medidas, cardio y fotografías opcionales se guardan localmente en IndexedDB. No hay cuentas, servidor de sincronización, analítica ni envío de información personal implementados. Una foto permanece dentro de los datos locales y también puede formar parte de un respaldo.

Desde Perfil se puede exportar un JSON, importar uno compatible y eliminar los datos. La importación **reemplaza** el estado local; exportá antes si querés conservar la versión actual. El archivo se valida antes de guardarse, incluyendo versión, rangos e integridad de referencias. Respaldos inválidos deben dejar el estado anterior intacto.

Los datos y respaldos **no están cifrados por FORJA**. Guardá los archivos en un lugar de tu confianza y no los agregues al repositorio. El límite de importación es aproximadamente 50 MB de texto; las fotos pueden consumir rápidamente la cuota del navegador. Borrar los datos no elimina los respaldos que hayas descargado por separado.

Usá una sola pestaña/instancia activa. Cuando está disponible Web Locks, FORJA bloquea una segunda pestaña editora; sin esa API no resuelve ediciones simultáneas. Cada navegador, dispositivo y origen tiene almacenamiento independiente; cambiar de dominio o de puerto no traslada automáticamente los datos. Exportar/importar permite trasladarlos manualmente.

### Trasladar datos de localhost al iPhone

1. En la computadora, abrí la misma dirección local que utilizaste para registrar datos, por ejemplo `http://127.0.0.1:4173/`. `localhost` y `127.0.0.1` son orígenes distintos y pueden tener datos diferentes.
2. Entrá en **Perfil → Exportar respaldo** y conservá el JSON. No borres los datos locales todavía.
3. Trasladá el archivo al iPhone mediante un medio privado de tu elección y guardalo en Archivos. No lo subas al repositorio público: puede contener información personal y fotografías.
4. Después de instalar FORJA desde la dirección HTTPS, abrí la app desde su icono y usá **Perfil → Importar respaldo** para seleccionar el JSON. Importalo en la instancia donde vas a entrenar; no asumas que Safari y la app instalada comparten datos.
5. Confirmá el reemplazo y comprobá perfil, rutinas e historial. Si ya tenías datos en la instalación de destino, exportalos antes: la importación reemplaza, no combina, los datos existentes.

## Publicación gratuita mediante HTTPS

Se incluye `.github/workflows/pages.yml` con activación **manual o mediante un commit marcado `publish:` tras CI aprobado**. El repositorio [recepcionpiip/Forja-GYM](https://github.com/recepcionpiip/Forja-GYM) utiliza rama `main`, y Pages está configurado con **GitHub Actions** como origen. La [publicación inicial](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48322738309) terminó correctamente para el commit [`af0cd43`](https://github.com/recepcionpiip/Forja-GYM/commit/af0cd43e0595d39c98c013b1e390bd595e9a1aaf). La [ejecución de CI](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48322193389) también pasó: 123 pruebas unitarias y 15 funcionales. GitHub Pages está disponible para repositorios públicos con GitHub Free. [Condiciones y configuración oficial](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

La versión **0.7.5** está [publicada](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48783712538). [CI aprobó](https://github.com/recepcionpiip/Forja-GYM/actions/runs/48782884035) **351 pruebas unitarias y 87 recorridos funcionales** sin fallos ni reintentos. Cubren plazo de 15 minutos, pausa global, renovación por registros, pausa manual, reanudación/fin, retorno tardío offline, compatibilidad de borradores y reintento de guardado. Prueba pública con datos ficticios confirmó corte exacto, aviso offline y continuación sin sumar tiempo inactivo ni perder cargas. `pnpm test:pwa` exigió 0.7.5 y verificó manifest/iconos, 61 ejercicios/60 imágenes sin conexión y 320 px. Prueba física con suspensión real de iOS pendiente; la PWA no promete avisos con la pantalla bloqueada.

Para publicar próximas versiones sin depender del navegador, subí a `main` un commit cuyo mensaje empiece con `publish:` (por ejemplo, `publish: FORJA GYM v0.2.0`). Pages esperará a que **Verificar FORJA GYM** apruebe ese commit y compilará exactamente su SHA. Un commit ordinario no publica; PRs, forks, otras ramas y CI fallido no activan el despliegue. También se conserva este camino manual:

1. Subí los cambios al repositorio junto con `pnpm-lock.yaml`; no subas `node_modules`, `dist` ni respaldos personales.
2. Conservá **GitHub Actions** en **Settings → Pages → Build and deployment**.
3. Ejecutá primero el workflow **Verificar FORJA GYM** y revisá el resultado.
4. En **Actions → Publicar FORJA GYM en Pages → Run workflow**, elegí la rama a publicar. La ruta vacía usa `/<nombre-del-repositorio>/`. Para un repositorio de sitio raíz `usuario.github.io` o un dominio propio de raíz, ingresá `/`.
5. Abrí la dirección HTTPS informada por el despliegue y verificá instalación, carga y funcionamiento sin conexión en ambos sistemas móviles.

Vite recibe la ruta mediante `VITE_BASE_PATH`; la publicación en `https://recepcionpiip.github.io/Forja-GYM/` necesita `/Forja-GYM/`. [Guía oficial de Vite](https://vite.dev/guide/static-deploy.html#github-pages). Para reproducirla localmente en PowerShell:

```powershell
$env:VITE_BASE_PATH = '/Forja-GYM/'
pnpm build
pnpm preview
# Al terminar la comprobación, eliminar la variable de esta terminal:
Remove-Item Env:VITE_BASE_PATH
```

El workflow de CI ejecuta pruebas unitarias, compilación y pruebas funcionales en cada push/PR. El workflow de Pages prueba y compila antes de publicar. El proyecto no necesita claves secretas de APIs de entrenamiento; Pages usa los permisos de despliegue de GitHub Actions.

## Desarrollo mediante especificaciones

Antes de cambiar un módulo, actualizar sus requisitos y criterios de aceptación, implementar, verificar y registrar el resultado.

| Documento                                | Contenido                                                      |
| ---------------------------------------- | -------------------------------------------------------------- |
| [SPEC.md](SPEC.md)                       | Alcance funcional y criterios de aceptación.                   |
| [ARCHITECTURE.md](ARCHITECTURE.md)       | Capas, responsabilidades y evolución hacia backend.            |
| [TRAINING_ENGINE.md](TRAINING_ENGINE.md) | Reglas del motor, progresión y límites.                        |
| [DATABASE.md](DATABASE.md)               | Entidades, persistencia y respaldos.                           |
| [DESIGN.md](DESIGN.md)                   | Sistema visual y accesibilidad.                                |
| [SOURCES.md](SOURCES.md)                 | Fuentes consultadas y distinción entre evidencia y heurística. |
| [TASKS.md](TASKS.md)                     | Estado de desarrollo y verificaciones.                         |
| [CHANGELOG.md](CHANGELOG.md)             | Historial de versiones.                                        |

El motor y el catálogo residen en `src/domain/`; la persistencia se concentra en `src/data/`. El almacenamiento local podrá sustituirse o complementarse con un repositorio remoto en una versión posterior. No hay sincronización implementada actualmente.

## Límites de esta versión

- Biblioteca inicial ampliable; llegar a más de 200 ejercicios y obtener revisión profesional independiente permanece pendiente. Las instrucciones son originales y no se importan imágenes protegidas.
- El motor utiliza reglas y autoinforme; no observa técnica, diagnostica fatiga ni garantiza resultados. No cubre programación clínica, rehabilitación o competición especializada.
- Hay un backend opcional exclusivo de avisos, sin sincronización de entrenamientos, cuentas de usuario, fusión de cambios concurrentes ni integración con dispositivos de salud. Web Locks bloquea una segunda pestaña editora cuando la plataforma lo permite.
- La adaptación implementada cubre doble progresión, recortes por recuperación/volumen y descarga revisable. La periodización competitiva y el aumento automático de volumen a largo plazo están pendientes; el objetivo secundario sólo ajusta cardio compatible.
- Las fotografías opcionales se guardan localmente; no se hace análisis de composición corporal ni procesamiento inteligente de imágenes.
- PWA offline depende de una carga inicial completa y almacenamiento disponible. La instalación y uso diario en iPhone/Android físicos requieren validación manual; las pruebas de navegador no constituyen certificación de dispositivos.
- No se entregan dietas, estimaciones exactas de calorías ni recomendaciones médicas. Los indicadores de volumen indirecto y recuperación son aproximaciones explicadas en las especificaciones.

Si el cansancio o la recuperación estimada recortan el entrenamiento, podés elegir **Entrenar igual, con menos series** o **Entrenar con todas las series del plan**. La recomendación de descanso sigue visible. Si hay molestias registradas anteriormente, confirmá que ahora no tenés dolor ni malestar: no hace falta esperar 24 horas. Si ya empezaste una sesión reducida, **Usar todas las series del plan** agrega las faltantes sin borrar tus registros. La elección se guarda sólo para esa sesión; síntomas actuales siguen separados del cansancio.
