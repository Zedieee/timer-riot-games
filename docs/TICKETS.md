# Tickets

## F3-13 · Publicación del rediseño

**Alcance** — Fases 2 y 3 hasta los controles de tema y selección. El emblema animado conserva su propuesta independiente más abajo.

- Generar la candidata desde Git sin inyectar noticias ni jugadores de prueba. Reservar las rutas de revisión para desarrollo local y staging. Conservar la imagen pública de la arena.
- Validar tipos, lint, pruebas, build y CI. Comparar las 68 rutas base, artículos del sitemap, robots, redirecciones, metadatos y rendimiento con la versión pública.
- Tras publicar, verificar la versión activa, los controles, los embeds, la ausencia de prototipos y la indexabilidad. Registrar las mediciones de laboratorio por separado de las métricas de campo.
- Ante una regresión grave, restaurar en Vercel el despliegue anterior verificado de `99aa268` y comprobar el dominio. Revertir en Git el cambio de publicación antes de la siguiente entrega. No requiere cambios de datos.

## F3-13 · Prototipo de emblema de temporada animado

**Fase 3 · Prioridad P2 · Complejidad M · Pendiente de aprobación visual**

**Objetivo.** Dar al countdown de la portada una firma visual propia. Explorar un emblema facetado con tres caras que representen los splits y un anillo que indique el periodo seleccionado. La referencia de Resend orienta el acabado tridimensional. La geometría, la composición y el movimiento se diseñarán para EndOfSeasonTracker.

**Alcance y dependencias.** Preparar dos bocetos en la dirección A después de F3-02. Sólo tras elegir un boceto, probar el emblema junto al countdown en `app/design-review` y sus estilos en `app/design-system`. Reutilizar los tokens de F2-09 y medir el coste de cualquier animación adicional con la referencia de F2-10.

**Criterios de aceptación**

- La portada muestra el countdown y sus controles desde el primer renderizado. El emblema reserva su espacio antes de cargar y permanece secundario a las cifras.
- La animación breve responde a una selección del usuario. La versión con movimiento reducido muestra la misma información mediante una composición estática.
- La versión inicial queda disponible en staging con comparación visual en claro y oscuro, en móvil y escritorio.
- Los embeds conservan su interfaz y comportamiento. Las URL, metadata y contenido indexable de la portada se conservan.
- La revisión compara JavaScript transferido, cambios de layout y respuesta al seleccionar un split. El emblema se puede desactivar retirando su montaje en el prototipo.
