# 00 · La aplicación: reglas

El marco de toda la aplicación: el menú, Inicio, los estados de cada pantalla, cómo se avisan los
errores y los cambios, y cómo se escriben los importes, las fechas y las cantidades. Cada capítulo
nombra estas reglas por su número (00 · R3.2) en lugar de repetirlas.

**Lo que no está acá, y por qué:**

- **No hay notificaciones** ni avisos fuera de la aplicación: no hay presupuesto ni alertas, y la
  aplicación oculta no pide nada (constitución, III).
- **No se trabaja sin conexión:** cargar un ticket necesita conexión (03 · R1.4), y lo demás muestra
  lo último que se vio (R3.2).
- **No hay más de un usuario** ni nada que compartir (constitución, VI; capítulo 01).

## 1. La aplicación

- **R1.1** **Una sola aplicación web,** para un solo usuario, que se instala en el celular y se abre
  como cualquier otra aplicación. En la computadora se usa desde el navegador, con las mismas
  pantallas; alcanza con que funcione (constitución, III).
- **R1.2** **Primero el celular:** todo se hace con una mano y sin desplazarse al costado. Los textos
  se escriben para una pantalla angosta.
- **R1.3** **El menú** está siempre a la vista, abajo, con cinco destinos: **Inicio**, **Compras**
  (04), **Gastos** (07), **Productos** (06) y **Más**. Más lleva a Comercios (05), Exportar (09),
  Configuración (08) y Salir (01 · R3.4); en la versión 2, también a Comparar lectores (10).
- **R1.4** **Al abrirla,** después de entrar (01), se ve Inicio.
- **R1.5** **La versión nueva** se toma sola la próxima vez que se abre la aplicación, sin preguntar.
  Un ticket que se estaba leyendo no se pierde por eso.
- **R1.6** **Tema claro y oscuro:** la aplicación tiene los dos, y se cambia con un selector de día y
  noche siempre a la vista. La primera vez toma el del sistema; después vale el que eligió Carlos,
  guardado en ese dispositivo. Los colores los fija el diseño, no estas reglas.

## 2. Inicio

- **R2.1** **«Cargar ticket»**, grande y arriba, abre la cámara (03 · R1.1). Sin conexión está
  apagado y dice «Hace falta conexión para cargar un ticket».
- **R2.2** **Debajo, el gasto del mes en curso** (07 · R1.1), con «a esta altura del mes pasado
  llevabas $ X» (07 · R1.3). Tocarlo lleva a Gastos.
- **R2.3** **Los tickets en curso** (03 · R2.2): los que se están leyendo, los que esperan revisión,
  los repetidos y los que no se pudieron leer, el más nuevo arriba. Sin ninguno, esta parte no se ve.
- **R2.4** **La primera vez,** sin ninguna compra, en lugar del gasto del mes: «Sacale una foto a tu
  primer ticket» y «También podés reenviar un ticket por mail», con un acceso a la dirección para
  reenviarlo (08 · R5.1).

## 3. Estados, errores y avisos

- **R3.1** **Cargando:** lo que tarda más de medio segundo en aparecer muestra que se está cargando,
  en el lugar donde va a aparecer, sin tapar la pantalla.
- **R3.2** **Sin conexión:** no se entra a la aplicación (01 · R2.5). Si la conexión se corta con la
  aplicación ya abierta, la pantalla muestra lo último que se vio y, arriba, «Sin conexión» y de
  cuándo son los datos: «Última actualización: hoy 10:45». Todo lo que cambia datos (cargar un
  ticket, corregir, borrar, renombrar, exportar) queda apagado hasta que vuelve. Al volver, se
  actualiza sola.
- **R3.3** **Vacía:** cada pantalla sin datos dice qué hacer para que los tenga (por ejemplo, Compras
  sin compras: «Todavía no cargaste ningún ticket», con «Cargar ticket»).
- **R3.4** **Los errores** van en el lugar donde pasó lo que falló, en castellano, y dicen qué hacer.
  Nunca muestran un código ni un mensaje técnico.
- **R3.5** **Un cambio se guarda al hacerlo,** sin botón «Guardar», y aparece «Deshacer» durante 5
  segundos, que lo deja como estaba. **La única excepción son los servicios** (08 · R7.6): se
  guardan con «Guardar» y la huella, sin «Deshacer». Hay un solo aviso a la vez: uno nuevo reemplaza al anterior, y
  el cambio anterior queda hecho.
- **R3.6** **Confirmación, solo para lo que no se recupera:** borrar una compra (04 · R5.1),
  descartar un ticket en curso (03 · R4.6), reemplazar una compra por un repetido (03 · R5.3, donde
  la elección misma es la confirmación), unir dos productos (06 · R3.4) y unir dos sucursales
  (05 · R2.5). Guardar un servicio pide la huella (08 · R7.5), que es su confirmación. Nada más pide
  confirmación.
- **R3.7** **Abierta y sin usarse, no le pide nada al servidor;** oculta, no pide nada nunca
  (constitución, III). Un ticket que se está leyendo sigue leyéndose aunque la aplicación se oculte;
  al volver, se ve cómo terminó. **La única excepción:** un envío de fotos ya empezado termina aunque
  la aplicación se oculte; mientras está oculta no se empieza a mandar ninguna parte nueva
  (03 · R1.7).
- **R3.8** **El aviso de un ticket guardado solo** dice que las cuentas cierran (03 · R2.3).

## 4. Cómo se escriben los números y las fechas

- **R4.1** **Los importes** van en pesos, con punto de miles, coma decimal y siempre dos decimales:
  «$ 77.082,15». Un descuento se escribe en negativo: «−$ 1.973,81».
- **R4.2** **Las fechas,** día, mes y año: «06/12/2026»; en las listas, sin el año si es el año en
  curso: «06/12». La hora, de 0 a 23: «18:54». Los meses, con su nombre: «diciembre 2026».
- **R4.3** **Las cantidades:** las unidades, enteras («3 un.»); el peso, en kilos con hasta tres
  decimales («1,095 kg»).
- **R4.4** **Los porcentajes,** con un decimal y su signo: «+8,2 %», «−3,0 %».
- **R4.5** **Lo que cuesta leer tickets** va en dólares: cada lectura con tres decimales
  («US$ 0,012»), los totales con dos («US$ 0,35») (08 · R3).

## Escenarios

### La aplicación e Inicio

- **E01** **Dado** que Carlos entra, **cuando** se abre la aplicación, **entonces** ve Inicio con
  «Cargar ticket» arriba y el gasto del mes debajo.
- **E02** **Dado** el celular sin conexión, **cuando** Carlos mira Inicio, **entonces** «Cargar
  ticket» está apagado y dice «Hace falta conexión para cargar un ticket».
- **E03** **Dado** que no hay ningún ticket en curso, **cuando** se mira Inicio, **entonces** no se ve
  la parte de tickets en curso.
- **E04** **Dado** un ticket leyéndose, **cuando** Carlos va a Compras y vuelve, **entonces** el
  ticket sigue en Inicio con su estado al día.
- **E05** **Dado** una versión nueva publicada mientras un ticket se lee, **cuando** se vuelve a abrir
  la aplicación, **entonces** está la versión nueva y el ticket sigue en curso.

### Estados, errores y avisos

- **E06** **Dado** que se corta la conexión con Compras abierta, **cuando** Carlos la mira,
  **entonces** ve las compras que ya estaban, «Sin conexión» arriba, y no puede corregir ni borrar.
- **E07** **Dado** que vuelve la conexión, **cuando** la pantalla lo nota, **entonces** desaparece
  «Sin conexión» y se actualiza sola, sin que Carlos toque nada.
- **E08** **Dado** que Carlos cambia el nombre de un producto, **cuando** toca «Deshacer» antes de 5
  segundos, **entonces** el nombre vuelve a ser el de antes.
- **E09** **Dado** un cambio con su «Deshacer» a la vista, **cuando** Carlos hace otro cambio,
  **entonces** el aviso nuevo reemplaza al anterior y el primer cambio queda hecho.
- **E10** **Dado** la aplicación abierta en Inicio y sin tocarla, **cuando** pasa una hora,
  **entonces** no le pidió nada al servidor.
- **E11** **Dado** una pantalla que no pudo traer sus datos, **cuando** falla, **entonces** dice en
  castellano qué pasó y qué hacer («No se pudo traer las compras. Reintentar»), sin códigos.

### Los números

- **E12** **Dado** el total del ticket de Diarco, **cuando** se muestra, **entonces** dice
  «$ 77.082,15».
- **E13** **Dado** el bife de chorizo, **cuando** se muestra su cantidad, **entonces** dice
  «2,060 kg»; la leche, «3 un.».
- **E14** **Dado** una compra del 06/12/2026 mirada en diciembre de 2026, **cuando** aparece en la
  lista, **entonces** dice «06/12»; mirada en 2027, «06/12/2026».
- **E15** **Dado** el celular sin conexión, **cuando** Carlos abre la aplicación, **entonces** no
  entra y ve «Hace falta conexión para entrar»; no ve lo último que había visto.
- **E16** **Dado** el celular con el sistema en modo oscuro, **cuando** Carlos abre la aplicación por
  primera vez, **entonces** se ve en tema oscuro.
- **E17** **Dado** que Carlos pasó a tema claro con el selector, **cuando** vuelve a abrir la
  aplicación en ese celular con el sistema en modo oscuro, **entonces** se ve en tema claro.
- **E18** **Dado** que la conexión se cortó a las 10:45 con Compras abierta, **cuando** Carlos la
  mira, **entonces** arriba dice «Sin conexión · Última actualización: hoy 10:45».
- **E19** **Dado** que no hay ninguna compra, **cuando** Carlos mira Inicio, **entonces** ve «Sacale una
  foto a tu primer ticket» y «También podés reenviar un ticket por mail», que lleva a la dirección.
- **E20** **Dado** un ticket de tres fotos que empezó a mandarse, **cuando** Carlos pasa a otra
  aplicación, **entonces** el envío termina igual, y la aplicación oculta no pide nada más.
