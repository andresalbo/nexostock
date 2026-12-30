# API de NexoStock

Seguí el [inicio rápido](../../README.md) para levantar los servicios y obtener `$api` y `$headers` con el ejemplo de PowerShell. La base de las rutas de esta guía es `http://localhost:3000/api/v1`. El [contrato OpenAPI](http://localhost:3000/api/docs-json) enumera las rutas. Los filtros que recibe el controlador como diccionario se detallan abajo.

## Sesión y catálogo

`POST /auth/login` recibe `email` y `password`. Usá el campo `accessToken` como `Authorization: Bearer <token>` en las demás rutas. El JWT vence a los 30 minutos. Podés comprobar la sesión con `GET /auth/me`. El control público `GET /health` queda fuera del prefijo y devuelve el estado del proceso y la hora, sin consultar PostgreSQL.

Para consultar productos activos con menos de diez unidades, ejecutá lo siguiente en la misma sesión de PowerShell.

```powershell
$pagina = Invoke-RestMethod "$api/products?status=ACTIVE&stockMax=9&sort=stock&direction=asc&size=5" -Headers $headers
$pagina.meta
$pagina.data
```

| Parámetros de `GET /products` | Comportamiento |
|---|---|
| `query` | Busca parte del SKU o nombre sin distinguir mayúsculas. Usa hasta 100 caracteres. |
| `categoryId`, `supplierId`, `warehouseId` | Tomá los identificadores de `GET /categories`, `GET /suppliers` y `GET /warehouses`, respectivamente. |
| `status` | Admite `ACTIVE`, `PAUSED` o `DISCONTINUED`. |
| `stockMin`, `stockMax` | Enteros no negativos, extremos incluidos. Con ambos en cero se buscan productos agotados. |
| `page`, `size` | Primera página 1, tamaño predeterminado 50 y máximo 200. |
| `sort`, `direction` | Orden por `sku`, `name`, `stock`, `unitPrice` o `updatedAt`, con `asc` o `desc`. Por defecto usa `updatedAt` descendente. |

Para ver un producto individual usá `GET /products/{id}`. Si invertís los límites, el [controlador](src/modules/catalog/catalog.ts) responde con HTTP 400.

```powershell
curl.exe -i -H "Authorization: Bearer $($sesion.accessToken)" "$api/products?stockMin=10&stockMax=2"
```

```json
{"code":"INVALID_FILTER","message":"stockMin must be lower than stockMax","details":[]}
```

Aunque el mensaje dice `must be lower than`, la API acepta límites iguales. La consulta `GET /products?stockMin=0&stockMax=0` devuelve HTTP 200 con una sesión válida.

## Historial por usuario

El [módulo de análisis](src/modules/analysis/analysis.ts) guarda resultados que le envía un cliente. Las pantallas actuales hacen el cálculo en el navegador y omiten este circuito.

1. `POST /analyses` crea un registro con `filters` y `mode` opcionales. El modo predeterminado es `WEB_WORKER` y la otra opción es `MAIN_THREAD`. Conservá el `id` devuelto.
2. `PATCH /analyses/{id}/complete` actualiza un registro propio con `durationMs`, `processedCount` y `result`. El estado `status` admite `CANCELLED` o `COMPLETED` por defecto.
3. `GET /analyses?limit=5` devuelve los últimos cinco registros del usuario. El máximo es 20.

## Pruebas desde la raíz

- `npm test -w api` comprueba el estado del [controlador](src/app.controller.ts).
- `npm run test:e2e -w api` ejecuta la [prueba de extremo a extremo](test/app.e2e-spec.ts) por separado. Comprueba que `GET /health` devuelva HTTP 200, el estado `ok` y una fecha ISO. Esta ruta no requiere una conexión activa a PostgreSQL.
