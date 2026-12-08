# 03 · Cargar un ticket: pantallas

Qué muestra cada pantalla y qué se puede hacer en ella, por su funcionalidad; el aspecto lo fija la
maqueta aprobada. Las reglas están en [rules.md](rules.md). Valen las generales de
[00 · pantallas](../00-app/screens.md).

## 1. La cámara

Se abre desde «Cargar ticket» (R1.1). Ocupa toda la pantalla, sin el menú.

**Muestra:**

- Lo que ve la cámara, con una guía para que el ticket entre derecho.
- Cuántas fotos lleva este ticket: «Parte 2».

**Se puede:**

- Sacar la foto, con el botón al alcance del pulgar.
- Después de cada foto, verla y elegir «Sacar otra parte», «Leer», «Volver a sacar» o «Cancelar»
  (R1.2).
- «Leer» vuelve a Inicio (R2.1).

**Errores:** sin permiso para usar la cámara, dice cómo darlo en el celular.

## 2. Los tickets en curso

En Inicio, debajo del gasto del mes (00 · R2.3).

**Muestra, para cada ticket:** cuándo se cargó, cuántas fotos tiene o si vino por mail, y su estado:

- «Leyendo…», con su avance.
- «Para revisar: <motivo>» (R4.1), con el comercio y el total si se leyeron.
- «Repetido: Diarco Barrio · 06/12 · $ 77.082,15» (R5).
- «No se pudo leer: <motivo>» o «No se pudo mandar el ticket», con sus opciones: «Reintentar»,
  «Sacar otra», «Completar a mano», «Descartar» (02 · R5; R1.4).

**Se puede:** tocar uno para revisarlo (pantalla 3) o decidir sobre el repetido (pantalla 4); en uno
que no se pudo leer o mandar, usar sus opciones: «Sacar otra» abre la cámara (R2.7) y «Descartar»
pide confirmación (R2.8).

## 3. Revisar un ticket

**Muestra:**

- Arriba, por qué está para revisar, en una línea, y si cierra o por cuánto no cierra; se actualiza
  con cada corrección (R4.2, R4.3).
- El comercio, la sucursal, la fecha y la hora, el número de comprobante y el total, con lo marcado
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

**Muestra:** «Ya cargaste este ticket» y la compra anterior: comercio, sucursal, fecha, total y
cuántos productos (R5.3).

**Se puede:** «Ver la anterior» (abre la compra, 04 · pantalla 2), «Reemplazar» (R5.4) o «No
reemplazar» (R5.5).
