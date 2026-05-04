# Configuración de cron para generación de noticias

La creación de noticias fue movida a un servicio externo (Render). Este repositorio ya **no** expone endpoints de creación en `/api/news/*`.

El código extraído y los endpoints están en `news-creation-service.md`. Configura el scheduler, secretos y variables de entorno en el servicio externo.
