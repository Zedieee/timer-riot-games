# Cierre de Ranked 2026 de League of Legends

Registro de F1-08.1 a F1-08.9. La validación de este ticket se realizó localmente con datos ficticios. La versión publicada y la configuración efectiva de producción quedan por verificar.

## Calendario y recompensas

El año competitivo es **2026** y el split final termina el **6 de enero de 2027**, a las **23:59 en la hora local del servidor**. Las notas del parche 26.24 publican `23:59:00` y Soporte publica `23:59:59`. El contador usa `23:59:59` como referencia provisional y muestra el estado de cierre desde las `23:59:00`. Master+ tiene un corte 15 minutos antes. El reinicio y la reapertura de las colas son eventos independientes con horarios pendientes de confirmación. [Soporte de Riot](https://support.riotgames.com/es-mx/league-of-legends/rewards/end-of-ranked-season-2026) · [Parche 26.24](https://www.leagueoflegends.com/en-us/news/game-updates/league-of-legends-patch-26-24-notes/)

| Servidor | Zona usada | Cierre general UTC | Corte de Master+ UTC |
| --- | --- | --- | --- |
| NA | `America/Los_Angeles` | 7 ene 2027, 07:59:59 | 7 ene, 07:44:59 |
| LAN | `America/Mexico_City` | 7 ene 2027, 05:59:59 | 7 ene, 05:44:59 |
| EUW | `Europe/London` | 6 ene 2027, 23:59:59 | 6 ene, 23:44:59 |

Las conversiones de Master+ siguen la referencia provisional de Soporte. Las zonas utilizan la [tabla de servidores del cierre anterior publicada por Riot](https://support.riotgames.com/en-us/league-of-legends/rewards/league-of-legends-end-of-season-2025-ranked-rewards/).

Riven Victoriosa requiere Honor 3 o superior y 15 victorias clasificatorias durante Worlds 2026. Solo/Duo y Flex suman al mismo objetivo y la skin está disponible en cualquier rango. Los chromas dependen del rango final. El icono y el gesto dependen del máximo anual. El borde requiere todos los aspectos Victoriosos de 2026 y la cápsula de Eternos requiere completar las partidas de posicionamiento. Riot anunció la entrega durante el parche 27.1. [Recompensas de Ranked 2026](https://support.riotgames.com/es-mx/league-of-legends/rewards/end-of-ranked-season-2026) · [Reglas del año competitivo](https://support.riotgames.com/en-us/league-of-legends/rewards/ranked-years-seasons-and-end-of-season-rewards)

## Cambios y compatibilidad

| Área | Comportamiento | Referencias |
| --- | --- | --- |
| Calendario y Redis | La fecha verificada corrige el cierre y el último split de 2026. El cron guarda el corte con su fuente, respeta el bloqueo manual y reintenta escrituras incompletas. Una lectura corrige la respuesta en memoria cuando corresponde. | [Calendario](../lib/riot/ranked-calendar.ts), [sincronización](../lib/riot/sync-to-redis.ts), [lectura](../app/api/lib/getSeasonData.ts) |
| API pública | `/api/season-end` conserva `startDate`, `endDate`, `seasonName` y `splits`. `endDate` sigue siendo el cierre de referencia de NA durante Ranked 2026. | [Ruta de temporada](../app/api/season-end/route.ts) |
| Páginas y buscadores | La portada usa NA como región inicial. NA, LAN y EUW muestran su propio corte. La página de reset distingue cierre, reinicio y reapertura. Se conservaron rutas, canonicals, sitemap y las dos redirecciones históricas. | [Metadata y FAQ](../lib/seo/season-landing.ts), [reset](../app/(site)/lol-ranked-reset/page.tsx) |
| OBS y sitios web | Se mantienen `/embed`, `/embed/config`, `transparent=1`, `transparent=true` y los valores `current`, `1`, `2` y `3` de `split`. El widget conserva el corte de NA y muestra el estado de cierre sin recargar. | [Embed](../app/embed/page.tsx), [temporizador](../app/components/SimpleTimer.tsx) |
| Recordatorios | Un hito programado siete días antes. La ventana válida va del 30 de diciembre de 2026 a las 08:00 UTC al 31 a las 08:00 UTC, con el límite final excluido. La ejecución diaria de las 09:00 UTC cae dentro de esa ventana el día 30. Asunto, vista previa y cuerpo usan la fecha local del servidor e indican Master+. | [Programación](../lib/newsletter/season-reminder.ts) |

## Validación local

Ejecuta la suite con Node 22 y las dependencias del proyecto.

```sh
npm run test
```

La prueba integral se puede ejecutar por separado con todos los proveedores simulados.

```sh
npm run test -- tests/riot/ranked-close-integration.test.tsx
```

La prueba integral ejecuta los manejadores de sincronización y recordatorios en memoria. Comprueba la corrección de una fecha antigua, la compatibilidad de la API, el aislamiento de TFT, el cierre de EUW, el widget de NA y el contenido del correo en un transporte simulado. También cubre el bloqueo manual, el sitemap y las redirecciones. Las pruebas de [widgets](../tests/riot/ranked-embed.test.tsx) usan un navegador simulado con reloj controlado para comprobar que el contador llega al cierre sin recargar. La suite incluye una prueba preexistente de permisos de suscriptores que se omite si PostgreSQL local no está disponible.

## Pendientes antes de activar en producción

- Ante un envío en estado `sending`, conservar el ID y consultar el estado de esa campaña en Resend. El reintento consulta ese ID y solo pasa a `accepted` si Resend confirma. Antes de resolver manualmente un intento sin confirmación, verificar su estado y evitar iniciar otra campaña mientras siga siendo incierto.
- Revisar en un entorno autorizado los valores de Redis y el bloqueo manual. Si hay un bloqueo o un conflicto de fechas, conservar el valor y resolver la discrepancia antes de aplicar la corrección. Confirmar con Riot los horarios de reinicio y reapertura antes de añadirlos.
- Hacer un build limpio en un entorno aislado, comprobar un iframe ya instalado y una fuente de navegador de OBS, y revisar canonicals y metadata en las cuatro páginas de cierre y la portada. Estas comprobaciones de entorno quedan fuera de la validación con datos ficticios.

Si hay una regresión en un despliegue autorizado, pausar la campaña y recuperar una versión estable de la aplicación con el último cierre verificado. Una restauración de Redis debe usar un respaldo del entorno, conservar el bloqueo manual y evitar reintroducir el 8 de enero como cierre de Ranked 2026.

## Calendario TFT (F1-11)

- Set 18, Enchanted Wilds, desde el 26 de agosto de 2026. [Notas oficiales 17.9](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-17-9/).
- Set 19, Prismatic Tour, desde el 2 de diciembre de 2026. [Anuncio oficial](https://teamfighttactics.leagueoflegends.com/en-gb/news/media/tft-set-19-prismatic-tour-overview/).
- El calendario adopta la medianoche del Pacífico como límite interno entre sets. La hora efectiva del parche varía por región y el cierre del Set 19 sigue marcado como estimado.
- La lectura corrige los lanzamientos conocidos en datos antiguos de Redis y usa el respaldo local si el calendario queda incompleto o inválido. Las pruebas simulan los dos límites y Redis sin tocar proveedores.
