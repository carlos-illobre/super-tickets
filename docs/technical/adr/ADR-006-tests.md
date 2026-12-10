# ADR-006: Pruebas rápidas, sin Docker, con cobertura total

**Estado:** aceptado. Toma el ADR-005 de Ferrebress.

## Contexto

La constitución (VIII) pide: una prueba por escenario, que lo nombra (`purchases-E05`) y se escribe
antes que el código; probar el módulo como lo usa el resto (el servidor por su API, la aplicación por
lo que ve y toca la persona); todas las unitarias en menos de 30 segundos, sin Docker; cobertura del
100 % de líneas y ramas; el lector probado con tickets de verdad sin llamar a la IA; pocas de punta a
punta.

## Decisión

- **Vitest** para todo, en tres proyectos: Node (`src/server`, `src/shared`, `tools`), el navegador
  simulado con `happy-dom` y Testing Library para Preact (`src/app`), y cada paquete de `packages/`.
- **PGlite** como base de las pruebas: PostgreSQL de verdad dentro del proceso. Se crea una plantilla
  migrada una vez al empezar y cada archivo arranca la suya copiándola (`packages/storage`). La
  cadena `DATABASE_URL=memory://` lo elige.
- **Las pruebas del servidor** le hablan por HTTP en memoria (`app.request(...)` de Hono), con un
  reloj fijo (hoy: 08/12/2026, la fecha de los escenarios) y el lector de tickets grabado.
- **El lector grabado** (ADR-009): las pruebas comunes nunca llaman a la IA. Repiten la respuesta HTTP
  que la IA dio a cada ticket de `tests/receipts/`, grabada a mano con `pnpm receipts:record` (que sí
  cuesta). Los casos que no hay en el juego (un renglón borroso, la cuenta sin saldo, una lectura que
  no termina) usan respuestas armadas a mano en `src/server/testing/readings/`.
- **Pruebas que cuentan consultas:** cada pedido importante comprueba cuántas consultas hace, para
  que no aparezcan consultas dentro de un bucle (constitución, XII).
- **Cobertura del 100 % de líneas y ramas** en `pnpm check`. Las únicas excepciones son los archivos
  que solo arrancan algo o solo hablan con el hardware o el sistema (constitución, VIII). Están en
  una lista corta, en `vitest.config.ts`, cada uno con su porqué al lado; su lógica va en otro
  archivo, con unitarias:

  | Archivo | Por qué queda fuera |
  |---|---|
  | `src/server/main.ts` | Solo arranca: lee el `.env`, conecta los adaptadores y escucha. Lo que arma está probado en el servidor de prueba |
  | `src/app/main.ts` | Solo monta la aplicación en la página |
  | `tools/cli.ts` | Solo elige el control de `pnpm check` y lo llama con las carpetas de Super Tickets; los controles se prueban en `packages/checks` y `packages/storage` |
  | `src/server/tools/receipts/cli.ts` | Solo lee los argumentos de `pnpm receipts:record` y `receipts:compare` y escribe el informe; los comandos están en `commands.ts`, con pruebas |
  | `src/app/sw.ts` | El service worker: lo corre el navegador, no happy-dom. Qué se guarda de antemano es una lista probada aparte |
  | `src/app/google-button.ts` | Solo arranca el marco del botón de Google; lo que hace está en `packages/sign-in`, con pruebas |
  | `src/server/testing/e2e.ts` | Solo arranca el servidor de las pruebas de punta a punta, con la base en memoria y un Google de prueba que firma pases; lo que arma se prueba con el servidor de prueba |
  | `packages/camera/src/device.ts` | Solo habla con la cámara (`getUserMedia`, `ImageCapture`) y el canvas. Leer el QR, el tamaño y el orden de las partes se prueban aparte |
  | `packages/images/src/worker-entry.ts` | La entrada del contenedor `images`: solo llama a sharp y poppler. Lo que decide (formatos, topes, calidad) se prueba aparte |

  Un archivo nuevo entra en la lista solo si cumple lo mismo, y lo revisa `pnpm check` (cada entrada
  con su comentario).
- **De punta a punta, con Playwright,** pocas, antes de cerrar cada entrega: entrar con Google
  simulado, cargar el ticket de Diarco con la cámara simulada (las fotos del juego de prueba) hasta
  verlo guardado en Compras y en Gastos, y un mail reenviado. Corren contra el compose levantado en la
  computadora, con un servidor de Google y una IA de mentira; no van en `pnpm check`.
- **Meta:** todas las unitarias en menos de 30 segundos.

## Opciones descartadas

- **PostgreSQL en Docker para las unitarias:** obliga a tener Docker y tarda en arrancar.
- **Datos falsos en lugar de la base:** no prueban las consultas.
- **Llamar a la IA en las pruebas:** lentas, cuestan y no repiten el mismo resultado.
- **Grabar lo ya interpretado en lugar de la respuesta HTTP:** dejaría sin probar el adaptador de la
  IA (cómo se arma el pedido, cómo se leen los pasos y el costo).

## Consecuencias

- Cambiar el modelo o el pedido de la IA obliga a grabar de nuevo las respuestas, a mano y pagando;
  las pruebas que usan las grabaciones viejas siguen pasando hasta entonces, porque prueban el resto.
