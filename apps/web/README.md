# Interfaz de NexoStock

Para iniciar el sistema y acceder con una cuenta de prueba, seguí el [README principal](../../README.md). En desarrollo, `npm run dev:web` desde la raíz inicia Angular en el puerto 4200. El [proxy](proxy.conf.json) apunta al puerto 3000 de la API local.

## Cómo seguir una ejecución

Las [rutas](src/app/app.routes.ts) cargan cada pantalla bajo demanda. La raíz redirige a `/welcome`. El [interceptor](src/app/auth-interceptor.ts) lee el JWT de `localStorage` con la clave `nexostock-token`. Si recibe un 401 con una sesión guardada fuera del inicio de sesión, elimina el token y recarga la página.

| Ruta | Dónde se ejecuta el análisis | Qué observar |
|---|---|---|
| [`/main`](src/app/pages/main/main-page.ts) | Un [Web Worker](src/app/analysis.worker.ts) recibe cantidad, semilla y duración. | La pantalla recibe mensajes `progress` y `complete`. Cancelar termina el trabajador. |
| [`/old`](src/app/pages/old/old-page.ts) | La página llama a [calculateAnalysis](src/app/pages/old/old-analysis.ts) en el hilo principal. | Mientras la función se ejecuta, el navegador demora en procesar clics y repintar la pantalla. |

## Cómo leer los resultados

El valor total suma las existencias multiplicadas por el precio unitario de cada producto simulado. **Stock bajo incluye los productos sin stock**. El primer contador abarca de cero a nueve unidades y el segundo solo cero. Sumarlos contaría dos veces los agotados.

En el Web Worker, el recorrido de los registros ocupa el primer 5 % de la escala. Luego el progreso depende del tiempo transcurrido durante una carga adicional de cálculo. Un 50 % en pantalla no significa que falte recorrer la mitad del catálogo.

## Comprobación manual

1. En `/main`, filtrá el catálogo y ejecutá el análisis. Cancelalo mientras avanza y comprobá que puedas volver a iniciarlo.
2. Dejá que termine. Cambiá el filtro y repetí la operación. El listado puede cambiar y los totales simulados deben mantenerse.
3. Repetí en `/old` y compará los indicadores con la [salida de referencia](../../evidence/resultados.txt). Observá cuándo responde la pantalla a los clics. Los tiempos están programados.

Ejecutá `npm test -w web` desde la raíz para correr las [pruebas de la aplicación](src/app/app.spec.ts) y del [cálculo síncrono](src/app/pages/old/old-analysis.spec.ts). La cancelación y la respuesta visual requieren una comprobación aparte.
