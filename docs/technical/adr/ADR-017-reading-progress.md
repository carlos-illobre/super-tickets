# ADR-017: Cómo llega a la pantalla el avance de una lectura

**Estado:** aceptado. Toma la forma «canal abierto mientras se espera» del ADR-003 de Ferrebress.

## Contexto

Mientras un ticket se lee, Inicio muestra tres pasos que se tildan a medida que el lector los termina
(03 · R2.9), el ticket pasa a guardado o para revisar sin esperar a los demás (03 · E06), aparece el
aviso de guardado en cualquier pantalla (03 · R2.3) y la pantalla que está a la vista se actualiza
(03 · E09). Pero la aplicación abierta y sin usarse no le pide nada al servidor, y oculta no pide
nada nunca (00 · R3.7): cada byte cuesta datos móviles.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **SSE solo mientras hay algo leyéndose y la aplicación está a la vista** | Tiempo real; nada cuando no hace falta; una sola conexión por pestaña | Hay que abrirlo y cerrarlo con cuidado |
| Preguntar cada 2 segundos mientras se lee | Simple | Más pedidos y más datos que un canal; demora hasta 2 s cada paso |
| WebSocket | Dos direcciones | Acá solo habla el servidor; Caddy y el proxy ya pasan SSE |
| Notificaciones push | Avisa con la aplicación cerrada | Las reglas no tienen notificaciones (00 · «Lo que no está acá») |

## Decisión

- **`packages/realtime`:** en el servidor, un hub con temas; en el navegador, un solo `EventSource`
  por pestaña (`/api/realtime`), que existe solo mientras alguna pantalla a la vista espera algún
  tema. Copiado del de Ferrebress, sin las otras formas.
- **El tema `receipt-upload`:** lo espera el marco de la aplicación mientras hay algún ticket en curso
  «mandándose» o «leyéndose» y la aplicación está a la vista. Lleva, para cada ticket que cambia, su
  estado nuevo y los pasos tildados; y, al guardarse uno, el aviso y la marca «cambiaron las
  compras». Con eso, la pantalla a la vista vuelve a pedir sus datos una vez.
- **Se cierra** al ocultarse la aplicación (`visibilitychange`) y cuando ya no queda ningún ticket
  leyéndose. Al volver a la vista, un solo pedido pone todo al día: en Inicio, el de Inicio
  (`/api/home`, que trae los tickets en curso y los avisos); en otra pantalla, el marco pide
  `/api/receipt-upload/pending` **solo si al ocultarse había algún ticket mandándose o leyéndose**
  (para mostrar el aviso de cómo terminó, 00 · R3.7). Después abre el canal de nuevo solo si alguno
  sigue leyéndose. Si la vuelta es después de los 5 minutos, nada de esto sale hasta entrar
  (ADR-012).
- **Las fotos que se están mandando** (03 · R2.1) no empiezan ninguna parte nueva con la aplicación
  oculta: la que ya salió termina, y las que faltan se mandan al volver a la vista.
- **Latido:** un comentario cada 25 s para que el proxy no corte el canal; el canal nunca dura más de
  lo que dura una lectura (2 minutos como mucho) más los tickets que se carguen detrás.

## Consecuencias

- Un mail que llega con la aplicación abierta y quieta no aparece hasta que Carlos cambie de pantalla
  o la vuelva a abrir: es lo que pide 03 · R3.4, y no gasta datos.
- Con varias pestañas abiertas (la computadora), cada una tiene su canal, solo mientras espera.
