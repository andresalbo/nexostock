# Revisión de NexoStock para GitHub

Revisión del árbol de trabajo local. Los cambios sugeridos en GitHub quedan a criterio del titular.

| Punto | Estado y evidencia | Acción pendiente |
|---|---|---|
| 1. Nombre | Verificado. NexoStock coincide con la interfaz y el subtítulo aclara que es un laboratorio. | Conservar el nombre. |
| 1. Descripción y etiquetas | Propuesta para GitHub. «Laboratorio de inventario con paginación en PostgreSQL y análisis de 300.000 registros sintéticos con Web Workers». | Considerar `angular`, `nestjs`, `typescript`, `prisma`, `postgresql`, `web-workers`, `docker-compose`, `inventory-management`. |
| 2. Problema, público, funciones y beneficios | Verificados en el servicio de catálogo, las pantallas y el cálculo. El README identifica el prototipo, los datos simulados y los límites de la comparación. | Contacto pendiente de una dirección pública autorizada. |
| 3. Captura, datos y enlaces | Verificados. Se inspeccionaron el catálogo, el progreso y ambos resultados finales, se comprobó cada ruta relativa y los cuatro enlaces HTTP locales respondieron 200. | Sin demostración pública verificada. Para un video, grabar filtro por depósito, progreso, cancelación y bloqueo en la versión anterior. |
| 4. Tecnologías, estructura y diagrama | Verificados contra manifiestos, Nginx, Compose y código. Se revisaron en texto los diagramas Mermaid de arquitectura y secuencia. | Comprobar el renderizado en GitHub. |
| 4. Decisiones y alcance | Verificados. Se comparan paginación y descarga completa, cálculo síncrono y Web Worker. Las propuestas de producción están separadas. | Para medir velocidad, igualar primero las cargas de 10 y 30 segundos. |
| 5. Requisitos, configuración y arranque | Verificación parcial. Pasó `docker compose config --quiet`. Los tres servicios ya estaban activos. Se revisaron los puertos, `.env.example`, la carga inicial y las versiones. | Se verificó npm ci en un directorio limpio. Falta probar Compose con una base nueva. |
| 6. API | Verificados el contrato OpenAPI, Swagger UI, inicio de sesión, consulta vacía, filtros de stock y respuestas 400 y 401. El historial se revisó en el código. | Postman no aplica porque se ofrece OpenAPI. Queda sin probar la escritura del historial. |
| 7. Pruebas y compilación | Con Node.js 24.15.0 pasaron una prueba de API y cuatro de web. La compilación terminó con avisos en `main-page.scss` y `old-page.scss`. Cada hoja supera el límite de 4 kB por 69 bytes. | Revisar los estilos y comprobar la interacción en el navegador. |
| 7. Extremo a extremo | Verificado. La prueba actualizada de `GET /health` pasó en una instalación limpia. | Ampliar la cobertura al catálogo autenticado. |
| 7. Insignias de tecnologías | Se verificaron los enlaces de las seis insignias del README. | Actualizar las versiones cuando cambien las dependencias. |
| 8. Licencia e historial | No se identificó una licencia del proyecto. Esta copia carece de `.git`, por lo que no se pudo verificar el historial ni qué archivos están versionados. | Revisar los permisos de uso y los mensajes de los commits en el repositorio original. |
| 8. Generados e IDE | Se observaron `dist`, `node_modules`, `.angular` y el cliente Prisma en rutas cubiertas por `.gitignore`. También hay archivos `*.tsbuildinfo` y ajustes de `apps/web/.vscode`. | Comprobar el índice de Git y decidir qué ajustes compartir. |
| 8. Posibles secretos | Revisión parcial. La regla de exclusión cubre `.env`. La plantilla, Compose y la carga inicial contienen valores de desarrollo. | Antes de publicar, revisar los archivos versionados y el historial con un detector de secretos. |

## Lectura de control

Se comprobó que ambos límites de stock en cero devuelven HTTP 200 y se aclaró en la [guía de la API](../apps/api/README.md).
