# 08 · Configuración: reglas

Lo que Carlos ajusta y mira de la aplicación: el lector elegido, la tolerancia para que un ticket
cierre, cuánto se gastó en leer tickets, los celulares con la huella, la dirección para mandar
tickets por mail y los servicios de afuera que usa la aplicación (la IA y la casilla de los mails).

**Lo que no está acá, y por qué:**

- **Las claves de los servicios no se ven nunca, ni siquiera desde la aplicación:** se escriben y se
  reemplazan o se borran (R7.2). La clave de la IA es lo único que, si se filtra, cuesta plata.
- **No hay tope para el gasto en la IA en la aplicación:** solo se muestra (constitución, VII). El
  límite de gasto se pone en la cuenta de Anthropic, que es donde se paga.
- **El gasto en la IA no se pasa a pesos:** habría que traer una cotización de afuera todos los días,
  para unos pocos dólares por mes.
- **La cuenta de Google que entra** se fija en el servidor, no en la aplicación (01 · R1.1): si se
  pudiera cambiar desde adentro, quien entrara una vez podría dejar entrar a otra cuenta. Tampoco se
  cambian desde la aplicación el dominio, la base ni lo demás de la instalación.
- **Los servicios no tienen «Deshacer»:** volver atrás obligaría a devolverle al celular la clave
  anterior. Se guardan con «Guardar» y la huella, que es la confirmación (R7.5).

## 1. El lector

- **R1.1** **El lector elegido** es el que lee los tickets (02 · R7.1). En la versión 1 hay uno solo,
  la IA, y esta opción no se ve; aparece en la versión 2, con la IA y el OCR.
- **R1.2** **Cambiarlo** vale para los tickets que se carguen desde entonces (02 · R7.2), con
  «Deshacer».

## 2. La tolerancia

- **R2.1** **La tolerancia** es cuánto pueden diferir los ítems menos los descuentos del total impreso
  para que el ticket cierre (02 · R3.3). Es un monto entero en pesos, de $ 0 a $ 100.000, y arranca en
  $ 100. Se guarda al cambiarlo, con «Deshacer».
- **R2.2** **Cambiarla vale para todo:** para los tickets que se lean y para la marca «no cierra» de
  las compras ya guardadas, que se vuelve a calcular (04 · R1.4). Un ticket que ya espera revisión
  no se guarda solo por el cambio: la revisión muestra si ahora cierra, y lo guarda Carlos
  (03 · R4.4).

## 3. Lo que cuesta leer tickets

- **R3.1** **El gasto del mes en curso** en lecturas, en dólares, y el de los meses anteriores
  (00 · R4.5).
- **R3.2** **Las lecturas del mes,** la más nueva arriba: la fecha y la hora, el lector, cuántas
  imágenes, cuánto tardó, cuánto costó y cómo terminó (la compra que se guardó, «para revisar», «no se
  pudo leer» o «descartado») (02 · R1.5). Las fallidas que el lector cobró, también (02 · R5.4). Si la
  compra se borró o se reemplazó después, la lectura sigue en la lista con su costo y dice «compra
  borrada».
- **R3.3** **Una lectura con compra** se abre en esa compra (04 · pantalla 2).

## 4. Los celulares con la huella

- **R4.1** **La lista de celulares con la huella habilitada,** con «Quitar» en cada uno (01 · R4). En
  un celular que puede usar la huella y no la tiene habilitada, «Usar la huella en este celular».

## 5. Los tickets por mail

- **R5.1** **La dirección a la que se reenvían los tickets** (03 · R3.1), con «Copiar», y una línea que
  explica que solo se aceptan los que se reenvían desde la dirección de Carlos.

## 6. El tema

- **R6.1** **El tema, claro u oscuro,** también se elige acá; es el mismo que el selector de día y
  noche del marco (00 · R1.6) y se guarda en ese dispositivo.

## 7. Los servicios

Los datos de los dos servicios de afuera que usa Super Tickets, que Carlos carga y cambia desde acá
sin entrar al servidor.

- **R7.1** **Qué se configura:**
  - **La IA que lee los tickets:** la clave de Anthropic y el modelo que lee los tickets, elegido de
    la lista de los modelos con precio conocido (02 · R1.5): Claude Haiku 5.5, Claude Sonnet 5.5 o
    Claude Opus 5.5.
  - **Los tickets por mail:** el servidor de la casilla (`imap.gmail.com`), la casilla, su contraseña
    de aplicación, la dirección de los tickets (R5.1; 03 · R3.1) y la dirección de Carlos, desde la
    que reenvía (03 · R3.2).
- **R7.2** **Las claves no se ven nunca:** la clave de Anthropic y la contraseña de la casilla se
  escriben, pero no se muestran ni vuelven al celular. Se ve «Configurada, termina en …XXXX» (los
  últimos cuatro caracteres) o «Sin configurar». Se pueden **reemplazar** (escribiendo otra) o
  **borrar**; dejar el campo vacío al guardar deja la que estaba.
- **R7.3** **De dónde sale cada dato:** si está guardado en la aplicación, vale ese; si no, el que se
  cargó al instalar el servidor, si hay. La pantalla dice de dónde sale cada uno: «Guardado en la
  aplicación», «Del servidor» o «Sin configurar». Borrar una clave guardada vuelve a la del servidor,
  si hay. Así lo que ya estaba instalado sigue andando sin tocar nada.
- **R7.4** **«Probar»,** en cada servicio, prueba los datos que se están por guardar, antes de
  guardarlos, y no guarda nada: muestra «Probando…» y después «Anda» o «No anda», con qué hacer.
  - **La IA:** una consulta sin costo a Anthropic que confirma que la clave anda y que el modelo
    existe. No lee ningún ticket. «No anda: la clave no sirve», «No anda: el modelo no existe» o «No
    anda: no se pudo llegar a Anthropic, probá de nuevo».
  - **El mail:** entra a la casilla. «No anda: la casilla no aceptó la contraseña» o «No anda: no se
    pudo llegar al servidor de la casilla».
  - Con una clave en blanco se prueba la que está. **Para probar otra casilla o en otro servidor hay
    que escribir la contraseña:** la guardada nunca se manda a otro lado que el suyo.
- **R7.5** **Guardar pide la huella otra vez,** aunque Carlos ya haya entrado: cambiar o borrar
  cualquier dato de un servicio es lo único, fuera de entrar, que pide confirmar que es él. En un
  celular sin la huella habilitada, o en la computadora, se pide entrar de nuevo con Google. Si se
  cancela o falla, no se guarda nada y dice «No se guardó: hacía falta confirmar que sos vos».
- **R7.6** **Se guarda todo el servicio junto,** con «Guardar», y aparece «Se guardó la IA» o «Se
  guardaron los datos del mail», sin «Deshacer» (ver «Lo que no está acá»). Guardar no exige haber
  probado: «Probar» es una ayuda.
- **R7.7** **Lo guardado vale enseguida,** sin reiniciar nada: la próxima lectura usa la clave y el
  modelo nuevos (una lectura que ya empezó termina con los anteriores), y la casilla se vuelve a
  conectar sola con los datos nuevos. Si los datos del mail quedan incompletos, la casilla queda
  apagada hasta completarlos, la pantalla dice «Faltan datos: …» y la dirección de los tickets no se
  muestra (R5.1).
- **R7.8** **Cada cambio queda en la auditoría:** qué servicio y qué datos se cambiaron o borraron, y
  cuándo; nunca el valor.
- **R7.9** **Los datos se validan al guardar:** las dos direcciones, que sean direcciones de mail;
  el servidor de la casilla, un nombre de servidor; el modelo, uno de la lista. Si algo no cumple,
  no se guarda nada y el error va al lado del dato.
- **R7.10** **Se guardan protegidos:** quien tenga solo una copia de la base no puede leer las
  claves ni los demás datos de los servicios. Si al servidor le falta lo que hace falta para
  protegerlos, la sección se ve pero no se puede guardar: «Para guardar desde acá falta un paso en
  el servidor» (es un paso de la instalación).
- **R7.11** **Sin conexión,** «Probar» y «Guardar» quedan apagados (00 · R3.2).

## Escenarios

- **E01** **Dado** la versión 1, **cuando** Carlos abre Configuración, **entonces** no ve la elección
  del lector.
- **E02** **Dado** la versión 2, **cuando** Carlos pasa al OCR, **entonces** el próximo ticket lo lee
  el OCR y las compras guardadas no cambian.
- **E03** **Dado** la tolerancia en $ 100 y una compra guardada que no cierra por $ 150, **cuando**
  Carlos sube la tolerancia a $ 200, **entonces** la compra deja de estar marcada.
- **E04** **Dado** la tolerancia, **cuando** Carlos escribe $ 150.000, **entonces** no se guarda y dice
  «La tolerancia va de $ 0 a $ 100.000».
- **E05** **Dado** 12 lecturas en diciembre por US$ 0,15 en total, **cuando** Carlos abre lo que cuesta
  leer, **entonces** ve «Diciembre: US$ 0,15» y las 12 lecturas, cada una con su costo.
- **E06** **Dado** una lectura que falló y el lector cobró, **cuando** se mira la lista, **entonces**
  aparece con su costo y «no se pudo leer».
- **E07** **Dado** una lectura que terminó en la compra de Diarco, **cuando** Carlos la toca,
  **entonces** se abre esa compra.
- **E08** **Dado** la dirección para los tickets por mail, **cuando** Carlos toca «Copiar», **entonces**
  queda copiada para pegarla en el mail.
- **E09** **Dado** la tolerancia en $ 100 y una compra guardada sin marca, con $ 80 de diferencia,
  **cuando** Carlos baja la tolerancia a $ 50, **entonces** la compra pasa a decir «no cierra por
  $ 80,00».
- **E10** **Dado** un ticket «Para revisar: no cierra por $ 150,00» y nada más marcado, **cuando**
  Carlos sube la tolerancia a $ 200, **entonces** el ticket sigue en los tickets en curso; al abrirlo,
  la revisión dice «Cierra» y Carlos lo guarda.
- **E11** **Dado** una lectura que terminó en una compra, **cuando** Carlos borra esa compra,
  **entonces** la lectura sigue en la lista con su costo, dice «compra borrada» y no se abre.
- **E12** **Dado** el tema claro, **cuando** Carlos elige oscuro en Configuración, **entonces** la
  aplicación pasa a oscuro y el selector de día y noche lo muestra.
- **E13** **Dado** la clave de Anthropic cargada en el servidor y nada guardado en la aplicación,
  **cuando** Carlos abre Configuración, **entonces** la IA dice «Configurada, termina en …» con los
  últimos cuatro caracteres y «Del servidor», y la clave entera no llega al celular.
- **E14** **Dado** el formulario de la IA con una clave nueva que anda, **cuando** Carlos toca
  «Probar», **entonces** ve «Probando…» y después «Anda», y no se guardó nada.
- **E15** **Dado** una clave que Anthropic no acepta, **cuando** Carlos toca «Probar», **entonces** ve
  «No anda: la clave no sirve».
- **E16** **Dado** una clave nueva escrita, **cuando** Carlos toca «Guardar» y pone la huella,
  **entonces** ve «Se guardó la IA», la pantalla dice «Guardado en la aplicación» con los últimos
  cuatro caracteres de la nueva, y la próxima lectura usa la clave nueva sin reiniciar el servidor.
- **E17** **Dado** una clave nueva escrita, **cuando** Carlos toca «Guardar» y cancela la huella,
  **entonces** no se guarda nada y dice «No se guardó: hacía falta confirmar que sos vos».
- **E18** **Dado** un celular sin la huella habilitada, o la computadora, **cuando** Carlos guarda un
  servicio, **entonces** se le pide entrar de nuevo con Google y, con su cuenta, se guarda; con otra
  cuenta, no.
- **E19** **Dado** la clave guardada en la aplicación y otra en el servidor, **cuando** Carlos la
  borra y confirma, **entonces** vuelve a valer la del servidor y la pantalla dice «Del servidor».
- **E20** **Dado** los datos del mail, **cuando** Carlos toca «Probar», **entonces** se entra a la
  casilla y dice «Anda»; con una contraseña que la casilla no acepta, «No anda: la casilla no aceptó
  la contraseña».
- **E21** **Dado** la contraseña de la casilla guardada, **cuando** Carlos cambia el servidor de la
  casilla y toca «Probar» sin escribir la contraseña, **entonces** no se prueba y dice «Escribí la
  contraseña para probar otra casilla».
- **E22** **Dado** el buzón conectado, **cuando** Carlos guarda otra contraseña de la casilla,
  **entonces** el buzón se vuelve a conectar solo con la nueva, sin reiniciar el servidor, y los
  mails siguientes se toman.
- **E23** **Dado** un cambio en la IA, **cuando** se guarda, **entonces** la auditoría anota que se
  cambió la clave de la IA y cuándo, sin la clave.
- **E24** **Dado** la dirección de Carlos mal escrita («carlos@»), **cuando** Carlos guarda,
  **entonces** no se guarda nada y dice «Escribí una dirección de mail».
- **E25** **Dado** el servidor sin lo que hace falta para proteger los datos, **cuando** Carlos abre
  Configuración, **entonces** ve los servicios con de dónde sale cada dato, sin «Guardar», y «Para
  guardar desde acá falta un paso en el servidor».
- **E26** **Dado** los datos del mail sin la contraseña de la casilla en ningún lado, **cuando**
  Carlos abre Configuración, **entonces** el mail dice «Faltan datos: la contraseña de aplicación» y
  no se muestra la dirección de los tickets.
