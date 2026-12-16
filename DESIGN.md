# Diseño FORJA GYM

## Ejercicios compactos y sustitución 0.8.3

Al confirmar la última serie, tarjeta compacta azul Liquid Glass con miniatura, nombre, «Completado · N/N series» y «Ver series». Controles y explicaciones se ocultan hasta expandir; la expansión mantiene un panel grafito para leer/editar. Correcciones vuelven a pendiente, sin depender sólo del color. Foco al título al reducir, excepto cuando la superserie dirige al siguiente ejercicio.

«Cambiar ejercicio» es una acción textual con icono, antes de métodos y técnica. Selector inmediato con nombre/equipo y botón explícito para cada alternativa; cancelar es reversible. Mensaje legible cuando no hay opciones o hay bloqueo. No reemplazar silenciosamente registros parciales ni recalcular kilos. El usuario revisa el cambio para esta sesión.

## Series completadas 0.8.2

Toda la fila completada y su botón comparten el degradado azul, reflejo superior, borde y texto oscuro de la acción «Continuar entrenamiento», según la preferencia confirmada por el usuario. Pendiente: círculo vacío sobre vidrio grafito. Completada: check y etiqueta textual sobre tarjeta azul Liquid Glass, con campos claros translúcidos y números oscuros legibles. Conservar edición/desmarcado. Fallback sólido azul para confirmación con contraste aumentado o sin soporte de desenfoque; sin animaciones adicionales.

## Avisos 0.8

Tarjeta accesible en Perfil con dos preferencias independientes, explicación de datos compartidos y botón Activar avisos que solicita permiso desde el toque. Estado real, errores recuperables, prueba con 15 segundos para bloquear el teléfono y Desactivar avisos. Se mantiene grafito/azul y controles de vidrio. Problemas de sincronización también visibles durante entrenamiento. No ofrecer un contador nativo de pantalla bloqueada ni confundir permiso otorgado con entrega comprobada.

## Pausa por inactividad 0.7.5

Aviso persistente «¿Seguís entrenando?» en entrenamiento y otras pestañas cuando transcurren 15 minutos sin registros. Acciones grandes: «Seguir entrenando» y «Revisar y terminar». Se explica que el exceso no suma tiempo y las series se conservan. Terminar presenta los minutos contabilizados y el fin de referencia en la pausa, ambos revisables, sin anunciar que se conoce el fin real. Una pausa manual conserva su aviso habitual. No requiere permiso de notificaciones.

## Tiempo real 0.7.4

En entrenamiento se informa una duración que requiere revisión por sesión de otro día o >3 horas. Finalizar abre el formulario de minutos reales y fecha/hora de fin, sin adivinar el tiempo. También hay acceso voluntario a «Corregir duración y horario». En Progreso, cada sesión expandida ofrece la misma acción. El campo de minutos se puede vaciar y reemplazar, acepta coma/punto decimal y utiliza teclado decimal. Cancelar conserva los datos; guardado/error visibles. Indicar que los descansos entre series se incluyen y las pausas largas/tiempo olvidado se descuentan.

## Ficha y estado de versión 0.7.3

Referencias: capturas propias del iPhone enviadas por el usuario. Ficha con capa grafito translúcida, borde luminoso suave y fondo visible desenfocado; barra inferior menos opaca. Cabecera separada del scroll, «Cerrar» con texto y cruz, área táctil >=44 px y espacios safe-area en vertical/horizontal. Fallback opaco cuando se solicita mayor contraste/reducir transparencia o no hay blur. El material sigue siendo CSS, no refracción nativa.

Debajo de la versión instalada se muestra automáticamente versión disponible o confirmación de versión vigente. Estados separados para comprobación, descarga, instalación, error y offline; no ocultar fallos detrás de un mensaje de éxito.

## Controles de vidrio 0.7.2

El usuario aprobó la comparación visual inspirada en Liquid Glass: botones principales azules con gradiente suave, reflejo superior y radio de 18 px; secundarios grafito translúcido con texto claro; botones de icono circulares y estado de serie completada azul. Navegación móvil flotante con área segura, capa oscura estable y blur moderado. Tarjetas, ejercicios y datos mantienen el fondo opaco. Implementación web CSS propia, sin refracción nativa de iOS ni animaciones continuas. Foco visible, estados de peligro, movimiento reducido, alto contraste y alternativa sólida para navegadores sin blur. El efecto de hover se limita a punteros precisos, para evitar estados pegados en pantallas táctiles. Controles de series e iconos con superficie táctil mínima de 44 px.

La marca azul se importa desde `src/assets/brand.svg`; Vite genera una URL con hash compartida por cabecera y favicon. Los iconos de instalación usan nuevas rutas `*-blue.png`. Los archivos anteriores se conservan para compatibilidad; ya no se usan en la interfaz actual. El sistema operativo puede conservar el icono de una instalación anterior hasta que lo refresque; no borrar datos para cambiarlo.

Inicio 0.7.1 explica «Seguís después de [última sesión]. Sesión N de M». Un borrador activo/pausado mantiene prioridad y muestra su propio número de ejercicios. Si la estructura de la rutina cambió, presenta «Elegí tu próxima sesión» con acceso directo a Rutinas. La secuencia expresa orden de entrenamiento, no obligación de entrenar hoy ni cumplimiento de días no registrados.

## Apariencia 0.7 — grafito neutro y azul

Paleta elegida por el usuario el 2026-12-10: fondo `#0b0e13`, superficie `#15191f`, superficie elevada `#20262f`, borde `#343d49`, texto `#f4f6fa`, secundario `#a8b2c1` y acento `#80b2ff`. Variables CSS compartidas; se eliminan las dominantes verdes de fondos, botones secundarios y tipografía. Tarjetas y avisos discretos, gradiente del inicio tenue, azul para acciones, selección y progreso. Iconos de aplicación y barra del navegador actualizados. Las ilustraciones y su leyenda muscular mantienen lima/azul para conservar su significado; el mapa de volumen usa azul.

Perfil contiene una tarjeta «Versión y actualizaciones», número instalado y «Actualizar versión de la app». La búsqueda es automática al entrar; se informa la versión disponible y se ofrece «Actualizar a [versión] y reiniciar» cuando la descarga está completa. Una sesión activa o un guardado pendiente bloquean la instalación, con explicación. La recarga regresa a Perfil. Rutinas llama a su acción «Revisar y generar rutina» para distinguir entrenamiento y software.

## Guías visuales 0.6

Ilustraciones editoriales generadas para FORJA: figura humana proporcionada, cuerpo claro con contornos azul oscuro, equipo gris, pantalón oscuro, fondo grafito y músculos principales lima. Estilo de la muestra de curl aprobado el 2026-12-10. Se reemplazaron los esquemas geométricos rechazados. WebP local con dos posiciones; una postura para plancha. La ampliación conserva proporción sin recortes e incluye nombres y mapa anterior/posterior, principales lima y secundarios azul. Cada miniatura de rutina o sesión es un botón ≥44 px con nombre accesible. El diálogo conserva foco, Escape y cierre visible. No impone tempo ni mide activación. Revisión profesional independiente pendiente; no se carga contenido desde terceros.

Dirección: cuaderno de entrenamiento deportivo, oscuro y editorial, sin estética administrativa. Paleta grafito y azul definida en 0.7. Rojo claro para dolor/errores; la comunicación no depende únicamente del color.

Tipografía local system-ui, títulos condensados mediante tracking y peso, números tabulares. Sin fuentes remotas. Tarjetas con radio 20–28px y jerarquía clara: objetivo, próxima acción, datos de sesión, contexto. Ilustraciones SVG originales de mapa corporal; no aparentan precisión anatómica clínica.

Navegación inferior persistente de cinco destinos; máximo ancho 1180px en escritorio y una columna principal móvil. Botones ≥44px, entradas de 16px para evitar zoom en Safari, safe-area-inset, viewport-fit=cover. Focus visible, labels accesibles, errores role=alert, aria-live para estados, prefers-reduced-motion. Azul claro con texto oscuro en acciones principales. Valores vacíos explícitos, sin números de demostración presentados como datos personales.

Durante entrenamiento: controles grandes de kg/repeticiones/RIR, técnica visible, temporizador anclado; confirmar acciones destructivas, conservar borradores. Perfil progresivo por secciones, unidades explícitas, opción de omitir sexo/peso objetivo. Sugerencias de carga requieren una acción explícita.

## Foco y transparencia 0.3

Rutinas identifica con texto días fuertes, livianos, adaptación o recuperación. Muestra la cantidad real de variantes de cada grupo protagonista y explica coberturas parciales, sin prometer tres cuando no caben. La ficha del plan muestra el nivel y horario que lo generaron; un perfil editado conserva un aviso y una acción para actualizar el programa, incluso después de recargar. La tabla de los 14 músculos separa series directas, aporte indirecto ponderado y total estimado, con ceros visibles.

Perfil ofrece presets de trabajo equilibrado o piernas/glúteos y mantiene selección individual. Es una preferencia explícita; no se asigna por sexo. Principiante/intermedio/avanzado describe experiencia declarada, no una acreditación profesional ni kilos sugeridos.

## Caminata diaria 0.4

Tarjeta al final de Rutinas y del modo entrenamiento, después de fuerza/abdomen, con meta de minutos e intensidad suave. Minutos realizados e intensidad real se ingresan antes de confirmar; no se precargan como cumplimiento. El estado completado muestra el valor real y la fecha, con acciones para corregir o desmarcar. Ambos lugares muestran un único registro, también visible en Progreso. La actividad de recuperación se registra sin crear un entrenamiento de fuerza vacío.

Los programas anteriores reciben un aviso visible para revisar/generar una versión; actualizar la aplicación no reemplaza el plan guardado. Si no se asignó caminata por tiempo o limitaciones, las razones del programa explican el recorte. Los controles se deshabilitan durante el guardado y una sesión pausada mantiene su estado; un error de almacenamiento no se anuncia como guardado exitoso.

## Métodos optativos 0.2

Catálogo contextual en Rutinas y elección por ejercicio en Modo entrenamiento. Cada método muestra descripción, nivel, metas, descansos y motivos de elegibilidad antes del botón Aplicar. Las metas no se precargan como repeticiones realizadas. Los tramos de escalera y la primera serie larga se distinguen por texto, no sólo color. El temporizador usa el descanso del tramo registrado; los bloques fijos impiden agregar series accidentales. El historial, los récords y el filtro del gráfico de carga identifican el método. Controles accesibles y foco visible conservan el sistema visual existente.

Superseries: bloque opcional antes de ejercicios, nombres A/B y próximo paso accesible con acceso al ejercicio. Explicar bloqueos y desarmado; nunca prellenar resultados. Tempo: nombre 3–1–1–0 y explicación de cada fase visible en ejercicio. Conservar botones grandes, pausa y registro individual. Instrucción temporal declarada, sin afirmar seguimiento de movimiento.

## Entrada móvil 0.5.1

Peso vacío con placeholder 0; el placeholder no es un dígito que haya que borrar. Al tocar un campo de serie se selecciona su contenido. Se usa texto con teclado decimal/numérico, rol spinbutton y flechas accesibles: Safari no selecciona de forma fiable inputs de tipo number. El texto de edición se mantiene separado del número para poder borrar y escribir decimales con coma o punto. Al perder foco se normaliza; peso/repeticiones cero quedan vacíos y RIR cero se muestra como 0. Letras y separadores repetidos se rechazan sin reemplazar el valor.

### Abdominales 0.9 (criterios previos)

Conservar el estilo editorial de las guías existentes en ocho imágenes originales. Isométricos: una postura mantenida; ejercicios dinámicos: dos posiciones. Mostrar una indicación de conteo junto a los datos de la sesión y en la guía (cada toque/lado es una repetición; planchas laterales: segundos totales de ambos lados). No cargar imágenes externas ni confundir el color muscular orientativo con una medida fisiológica.

### Estiramientos 0.10

Tarjeta final «Estiramientos del día», opcional, con duración adicional visible y grupos principales. Guías en tarjetas compactas con miniatura local, nombre, segundos por lado y expansión mediante el diálogo existente de vidrio y cierre fijo. Estiramientos separados visualmente de las series; sin botones ficticios de completado. Ilustraciones originales, una postura por ejercicio salvo antebrazos (dos posiciones). Mostrar de forma explícita zonas sin opción compatible y pausa de recomendaciones ante molestias.

## 0.11.1 — Agregar serie

En la tarjeta azul de ejercicio completado, «Agregar serie» usa un fondo oscuro de alto contraste junto a «Ver series». La acción vuelve a desplegar el ejercicio, cambia el contador a «En curso», anuncia la serie y centra la fila pendiente sin abrir el teclado. Una serie que excede la meta original lleva la marca «Extra». En la ficha abierta se conservan los controles para sumar y quitar al pie.

## 0.11.0 — Cambiar día

En Inicio, la tarjeta de próxima sesión combina «Empezar sesión» con «Cambiar día» como acción secundaria. El selector reutiliza el diálogo de vidrio con cierre fijo, área segura y retorno de foco. Cada fila indica número, nombre, ejercicios y minutos. El día actual se distingue con una marca, contorno azul y estado accesible. La primera opción permite volver al comienzo sin alterar el historial.

## 0.10.1 — descanso recomendado y elección

0.10.2 amplía este diálogo: las molestias anteriores muestran una confirmación de estado actual, necesaria antes de ambas opciones voluntarias. «Entrenar con todas las series del plan» junto a la alternativa reducida; aviso persistente que identifica la dosis elegida. Los borradores voluntarios reducidos ofrecen «Usar todas las series del plan» sin reiniciar la sesión. El estado de confirmación se reinicia cada vez que se abre el diálogo o cambia la preparación declarada.

El diálogo inicial conserva la recomendación y agrega una acción secundaria «Entrenar igual, con menos series», con dosis y excepción al presupuesto explícitas. «Muy cansado» se separa de «Tengo dolor o malestar». En la sesión aparece un aviso persistente de la elección; no se pide cambiar el perfil ni borrar entrenamientos para poder continuar.
