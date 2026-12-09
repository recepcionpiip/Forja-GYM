# Historial de FORJA GYM

## 0.1.0 — 2026-12-09

Primera implementación funcional, preparada para revisión y pruebas de uso. Publicación inicial en GitHub Pages autorizada y **en curso**; todavía no se afirma disponibilidad ni verificación del sitio publicado.

### Publicación inicial en curso

- Creado el repositorio público [recepcionpiip/Forja-GYM](https://github.com/recepcionpiip/Forja-GYM), rama `main`, commit inicial `322c3b2e0bb06948614dd6b0aa9c5ac40edb3568`.
- Configurado GitHub Pages con GitHub Actions como origen. Dirección prevista: [https://recepcionpiip.github.io/Forja-GYM/](https://recepcionpiip.github.io/Forja-GYM/). Verificación final pendiente.
- Documentadas la instalación PWA en Safari para iPhone y la transferencia de datos locales mediante exportación/importación de respaldos; no se envían ni migran datos personales automáticamente.

### Incorporado

- Especificaciones funcionales, arquitectura modular, modelo de datos, diseño y reglas deportivas mediante Spec Driven Development.
- Investigación de las fuentes solicitadas y bibliografía científica, incluyendo ACSM 2026; trazabilidad de evidencia y heurísticas del motor.
- Base React, TypeScript, Vite y Tailwind CSS, con navegación orientada al celular.
- Perfil para adultos, biblioteca inicial y generación de programas con equipo, nivel, duración y límites de volumen.
- Registro de entrenamientos, borrador persistente, descansos, historial y recomendaciones revisables de doble progresión.
- Persistencia IndexedDB y respaldos JSON validados; pruebas de rangos, referencias y protección del estado frente a importaciones inválidas.
- Manifest, iconografía local, generación de service worker y preparación para funcionamiento offline en producción.
- Preparación de sesiones con volumen real móvil de siete días, ajustes por recuperación y presupuesto para agregar series manuales.
- Gráficos de peso/cargas, mapa muscular, cardio, medidas y fotos locales; tonelaje excluye ejercicios por tiempo.
- Acceso offline corregido ante Vary: Origin en servidores estáticos, y calendario adaptado a 320 px.
- 123 pruebas unitarias y 15 recorridos funcionales aprobados; alcance y límites en TASKS.md.
- Workflows de integración continua y publicación manual en GitHub Pages, con instrucciones HTTPS e instalación PWA.

### Límites conocidos

- La biblioteca y el motor no cuentan aún con validación clínica ni revisión profesional independiente; expansión a más de 200 ejercicios pendiente.
- Sin backend, cuentas, sincronización ni cifrado propio. Web Locks impide una segunda pestaña editora cuando está disponible; no hay fusión de cambios concurrentes.
- Sin diagnóstico, análisis corporal por fotografías, prescripción nutricional ni alarmas garantizadas en segundo plano.
- Verificación física en iPhone y Android pendiente. Consultar `TASKS.md` para resultados efectivos de pruebas y trabajo restante; la presencia de un test no significa que haya sido ejecutado con éxito.
