# NexoStock · Laboratorio de inventario

![Angular 22](https://img.shields.io/badge/Angular-22-DD0031)
![NestJS 11](https://img.shields.io/badge/NestJS-11-E0234E)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178C6)
![PostgreSQL 18](https://img.shields.io/badge/PostgreSQL-18-336791)
![Prisma 7](https://img.shields.io/badge/Prisma-7-2D3748)
![Docker Compose](https://img.shields.io/badge/Docker-Compose-1769AA)

Cuando un catálogo crece, buscar un artículo puede exigir descargar miles de filas. Y si un cálculo bloquea la interfaz, el operador pierde la posibilidad de interrumpirlo. **NexoStock** es un prototipo de portfolio para comercios y distribuidores que necesitan consultar inventarios grandes desde el navegador.

La demostración muestra dos funciones para incorporar a un sistema de gestión existente.

- **Encontrar mercadería para reponer.** Filtrá por depósito y por cantidad disponible. El servidor devuelve solo la página solicitada.
- **Mantener el control durante un análisis.** Seguí el avance de un cálculo en segundo plano y cancelalo sin recargar la página.

El catálogo y el análisis usan datos ficticios independientes. Para adaptar el prototipo a tu negocio, el primer paso es definir de dónde provienen las existencias, qué depósitos entran en el cálculo y qué umbral de reposición usa cada producto.

![Análisis de 300.000 registros con el progreso al 18 % y la opción Cancelar](evidence/actual-02-ejecucion.png)

Si es tu primera vez, seguí el [inicio rápido](#inicio-rápido-con-docker). También podés consultar la [guía de la interfaz](apps/web/README.md) y la [referencia de la API](apps/api/README.md).

## Qué probar

1. Con los servicios en marcha, abrí [NexoStock](http://localhost:4200), usá la cuenta precargada y elegí **Ingresar al laboratorio**.
2. Elegí **Probar Web Worker**. Buscá un producto por SKU o filtrá por depósito. La API devuelve una página por vez, con 50 filas por defecto y un máximo de 200.
3. Pulsá **Procesar 300.000 registros**. Observá el progreso y probá **Cancelar**. Repetí la operación hasta el final para consultar el valor del inventario simulado.
4. Volvé al inicio y elegí **Probar sin Web Worker**. Durante el cálculo, el hilo principal queda ocupado y puede tardar en mostrar el progreso o responder a los clics.

**Cómo interpretar la comparación.** El catálogo se consulta en PostgreSQL. El análisis genera otros 300.000 registros en el navegador, independientemente de los filtros y del tamaño de la base. Ambas versiones usan [datos sintéticos](docs/datos-sinteticos.md). La carga está programada para durar unos 10 segundos con Web Worker y 30 segundos sin él. La comparación sirve para observar la respuesta de la interfaz. Esos tiempos no permiten calcular una mejora de velocidad.

En la [ejecución de referencia](evidence/resultados.txt), ambas versiones detectaron 6.178 productos con menos de diez unidades. De ellos, 622 estaban agotados. Los dos contadores se superponen.

### Comparación visual

Las capturas muestran el mismo valor total y los mismos indicadores al terminar. Para ver la diferencia durante el proceso, probá cancelar el cálculo en cada versión.

| Con Web Worker | En el hilo principal |
|---|---|
| ![Resultado con Web Worker en 10 segundos](evidence/actual-03-final.png) | ![Resultado en el hilo principal en 30 segundos](evidence/anterior-03-final.png) |
| La interfaz actualiza el progreso y permite cancelar. | El cálculo bloquea la interacción hasta que termina. |

[Ver el catálogo con sus filtros antes del análisis](evidence/actual-01-inicio.png)

## Inicio rápido con Docker

Necesitás Docker con Compose v2 y los puertos 4200, 3000 y 5432 libres. Desde la raíz del proyecto, con una base de demostración descartable, ejecutá el siguiente comando.

```sh
docker compose up --build
```

La API aplica las migraciones y prepara 300.000 productos por defecto antes de atender solicitudes. Aunque la web ya abra, esperá a que [el control de estado](http://localhost:3000/health) devuelva `"status":"ok"`. Si tarda, revisá `docker compose logs -f api`. Para detener los servicios y conservar el volumen, usá `docker compose down`.

| Cuenta local | Correo | Contraseña de demostración |
|---|---|---|
| Operador | `operator@nexostock.local` | `Operator123!` |
| Administrador | `admin@nexostock.local` | `Admin123!` |

### Configuración y datos

[Compose](compose.yaml) incluye valores locales y usa el host interno `postgres`. Para una primera carga reducida, creá un archivo `.env` en la raíz con `SEED_COUNT=1000` antes de arrancar. Si ya existe, conservá las demás variables.

> **Atención.** En cada arranque, [el inicializador](apps/api/scripts/ensure-seed.mjs) compara la cantidad de productos con `SEED_COUNT`. Si difieren, [la carga](apps/api/prisma/seed.ts) elimina los análisis y productos anteriores antes de regenerarlos. Si coinciden, omite la carga. Mantené el mismo valor entre reinicios.

Para ejecutar herramientas de Prisma fuera de Docker, copiá [.env.example](.env.example) a `.env` si todavía no existe. Usá `DATABASE_URL` con el host `localhost` para acceder al puerto publicado. La plantilla también documenta `PORT`, `CORS_ORIGIN` y `JWT_SECRET`. Compose fija el puerto y el origen en el YAML y admite reemplazar `JWT_SECRET` desde el entorno. Reservá las credenciales de ejemplo para uso local.

## API REST

Con la API activa, consultá [Swagger UI](http://localhost:3000/api/docs) o [el documento OpenAPI](http://localhost:3000/api/docs-json). Para comprobar el acceso y el formato de una página vacía en PowerShell, ejecutá este ejemplo.

```powershell
$api = 'http://localhost:3000/api/v1'
$sesion = Invoke-RestMethod "$api/auth/login" -Method Post -ContentType 'application/json' -Body '{"email":"operator@nexostock.local","password":"Operator123!"}'
$headers = @{ Authorization = "Bearer $($sesion.accessToken)" }
Invoke-RestMethod "$api/products?query=ZZZ-NEXO&page=1&size=1" -Headers $headers | ConvertTo-Json
```

Respuesta de ejemplo con el catálogo inicial. El tiempo de consulta varía.

```json
{"data":[],"meta":{"page":1,"size":1,"total":0,"pages":0,"durationMs":157}}
```

Quitá `query=ZZZ-NEXO&` para obtener un producto. Si omitís la autorización, `curl.exe -i http://localhost:3000/api/v1/products` devuelve HTTP 401.

```json
{"message":"Unauthorized","statusCode":401}
```

## Arquitectura

```mermaid
flowchart LR
  A["Angular 22 y Angular Material"] -->|HTTP| N["Nginx"]
  N -->|/api y /health| B["NestJS 11 y JWT"]
  B -->|Prisma 7| P[(PostgreSQL 18)]
  A <-->|Mensajes en /main| W["Web Worker"]
  A -->|Cálculo en /old| H["Hilo principal"]
```

- [apps/web](apps/web) contiene la aplicación y la configuración de Nginx. Compará el [Web Worker](apps/web/src/app/analysis.worker.ts) con el [cálculo síncrono](apps/web/src/app/pages/old/old-analysis.ts).
- [apps/api](apps/api) reúne autenticación, catálogo y análisis en un monolito modular. El [servicio de catálogo](apps/api/src/modules/catalog/catalog.ts) aplica filtros, orden y paginación.
- [packages/api-contract](packages/api-contract) define tipos compartidos. La API expone rutas para registrar análisis. Las pantallas de demostración calculan y muestran los resultados en memoria, sin enviarlos a esas rutas ni guardarlos en PostgreSQL.

### Secuencia del análisis en segundo plano

```mermaid
sequenceDiagram
    actor U as Operador
    participant A as Angular en /main
    participant W as Web Worker
    U->>A: Procesar 300.000 registros
    A->>W: Enviar cantidad, semilla y duración
    loop Mientras sigue el cálculo
        W-->>A: progress
        A-->>U: Actualizar la barra
    end
    alt El operador cancela
        U->>A: Cancelar
        A->>W: terminate()
        A-->>U: Cerrar el diálogo y reiniciar el progreso
    else El cálculo termina
        W-->>A: complete con los resultados
        A->>W: terminate()
        A-->>U: Mostrar indicadores y duración
    end
```

### Decisiones de arquitectura

| Decisión | Alternativa | Beneficio y costo |
|---|---|---|
| Paginar y filtrar en PostgreSQL | Descargar el catálogo y filtrar en el navegador | Se transfieren menos filas por solicitud. Cambiar de página requiere otra consulta. |
| Usar un Web Worker en `/main` | Calcular en el hilo principal como en `/old` | Se puede cancelar durante el cálculo. La aplicación debe gestionar mensajes y liberar el trabajador. |
| Reunir los módulos en una API NestJS | Desplegar servicios independientes | Un solo proceso simplifica el arranque. Los módulos se despliegan juntos. |
| Generar el lote de análisis en el navegador | Analizar los productos filtrados de la base | Permite repetir la comparación con la misma semilla. Los indicadores carecen de relación con la selección del operador. |

## Desarrollo y pruebas

Con Node.js 24, npm y el archivo `.env` preparado según la sección de configuración, ejecutá desde la raíz los comandos en orden.

```sh
npm ci
npm run db:generate
npm test
npm run build
```

Para desarrollar con recarga automática, levantá solo PostgreSQL con `docker compose up -d postgres`. En una base de prueba nueva, ejecutá `npm run db:migrate` y luego `npm run db:seed`. La carga manual reemplaza productos y análisis en cada ejecución. La variable `SEED` controla la secuencia del generador y vale 42 por defecto. Ejecutá `npm run dev:api` y `npm run dev:web` en terminales separadas con los puertos libres.

`npm test` ejecuta las pruebas unitarias de ambas aplicaciones. Ejecutá `npm run test:e2e -w api` para comprobar también la [respuesta de GET /health](apps/api/test/app.e2e-spec.ts).

## Antes de usarlo en producción

Habría que retirar las cuentas de demostración, configurar secretos propios, separar la carga de datos del arranque y definir qué conjunto de productos debe analizarse. Para medir rendimiento, habría que igualar la carga de ambas versiones y medir por separado la duración del cálculo y la respuesta de la interfaz.
