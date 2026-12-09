# 03 · Cargar un ticket: pantallas

Qué muestra cada pantalla y qué se puede hacer en ella, por su funcionalidad; el aspecto lo fija la
maqueta aprobada, la [maqueta 3](../../design/mockups/v3/index.html). Las reglas están en [rules.md](rules.md). Valen las generales de
[00 · pantallas](../00-app/screens.md).

## 1. La cámara

Se abre desde «Cargar ticket» (R1.1). Ocupa toda la pantalla, sin el menú.

**Muestra:**

- Lo que ve la cámara, con una guía para que el ticket entre derecho.
- Cuántas fotos lleva este ticket: «Parte 2».

**Se puede:**

- Sacar la foto, con el botón al alcance del pulgar.
- Después de la primera foto, verla y elegir «Leer ticket · 1 foto», «Agregar otra parte», «Volver
  a sacar» o «Cancelar» (R1.2).
- Desde la segunda foto, la lista de partes (R1.6): cada parte en orden, con su número, su miniatura,
  «Repetir» y «Borrar»; abajo, «Agregar otra parte» y «Leer ticket · N fotos».
- «Leer ticket» vuelve a Inicio (R2.1).

**Errores:** sin permiso para usar la cámara, dice cómo darlo en el celular. Con 20 fotos, «Agregar otra parte» se
apaga y dice el tope (R1.3).

## 2. Los tickets en curso

En Inicio, debajo del gasto del mes (00 · R2.3).

**Muestra, para cada ticket:** cuándo se cargó, cuántas fotos tiene o si vino por mail, y su estado:

- «Leyendo…», con los tres pasos que se van tildando: «Comercio y fecha», «Productos y descuentos»
  y «Comprobar el total», sin porcentaje (R2.9).
- «Para revisar: <motivo>» (R4.1), con el comercio y el total si se leyeron.
- «Repetido: Diarco Barrio · 06/12 · $ 77.082,15» (R5).
- «Se cerró la aplicación antes de mandar las fotos: sacá las fotos de nuevo», solo con «Descartar»
  (R1.8).
- «No se pudo leer: <motivo>» o «No se pudo mandar el ticket», con sus opciones: «Reintentar»,
  «Sacar otra», «Completar a mano», «Descartar» (02 · R5; R1.4).

**Se puede:** tocar uno para revisarlo (pantalla 3) o decidir sobre el repetido (pantalla 4); en uno
que no se pudo leer o mandar, usar sus opciones: «Sacar otra» abre la cámara (R2.7) y «Descartar»
pide confirmación (R2.8).

## 3. Revisar un ticket

**Muestra:**

- Arriba, la cuenta completa: Productos, Descuentos, Calculado, Total leído y la diferencia; se
  actualiza con cada corrección (R4.2, R4.3).
- Debajo, las etiquetas de lo que hay que mirar («1 dato dudoso», «Fecha a verificar», «Falta la
  sucursal»…); tocar una lleva a ese dato (R4.2).
- El comercio (con la cadena impresa en el ticket y su logo o su inicial, 05 · R1.6, R1.7), la
  sucursal, la fecha y la hora, el número de comprobante y el total, con lo marcado
  resaltado y lo que corrigió el QR señalado «según el QR».
- Los renglones: el nombre propuesto, la descripción del ticket, el código, la cantidad o el peso, el
  precio unitario, el importe y los descuentos, con lo marcado resaltado.
- Los descuentos sobre la compra entera.
- «Ver foto», que abre la foto original a pantalla completa, con zoom.

**Se puede:**

- Corregir cualquier dato tocándolo (R4.3); el comercio se elige de una lista.
- Agregar y quitar renglones y descuentos.
- «Guardar» (R4.4): vuelve a donde estaba, con el aviso de guardado (R2.3); si con lo corregido
  resulta repetido, pasa a la pantalla 4 (R5.7).
- «Descartar», con confirmación (R4.6).
- Salir sin decidir: el ticket queda para revisar (R4.5).

**Errores:** al guardar sin comercio, sin fecha o sin total, se marca lo que falta: «Falta la
fecha».

## 4. Ticket repetido

**Muestra:** «Ya cargaste este ticket» y, lado a lado, la compra guardada y el ticket nuevo: comercio (con su cadena y su logo o su inicial,
05 · R1.7),
sucursal, fecha, número de comprobante y total (R5.3).

**Se puede:** «Ver la anterior» (abre la compra, 04 · pantalla 2), «Reemplazar» (R5.4) o «Descartar
el nuevo» (R5.5).
