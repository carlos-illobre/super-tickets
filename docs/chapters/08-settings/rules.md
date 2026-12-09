# 08 · Configuración: reglas

Lo que Carlos ajusta y mira de la aplicación: el lector elegido, la tolerancia para que un ticket
cierre, cuánto se gastó en leer tickets, los celulares con la huella y la dirección para mandar
tickets por mail.

**Lo que no está acá, y por qué:**

- **La clave de la IA no se ve ni se cambia desde la aplicación:** se carga en el servidor. Es lo
  único que, si se filtra, cuesta plata.
- **No hay tope para el gasto en la IA en la aplicación:** solo se muestra (constitución, VII). El
  límite de gasto se pone en la cuenta de Anthropic, que es donde se paga.
- **El gasto en la IA no se pasa a pesos:** habría que traer una cotización de afuera todos los días,
  para unos pocos dólares por mes.
- **La cuenta de Google que entra y la dirección de Carlos para los mails** se fijan en el servidor,
  no en la aplicación (01 · R1.1; 03 · R3.2).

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
