# 01 · Entrar: reglas

Quién entra, cómo y cuándo se le vuelve a pedir. La aplicación tiene un solo usuario, Carlos, y
nadie más entra aunque tenga el enlace (constitución, VI).

**Lo que no está acá, y por qué:**

- **No hay contraseña:** se entra con la huella o con Google. Una contraseña es una cosa más que
  recordar y que se puede robar.
- **No hay altas de usuarios ni permisos:** hay uno solo.
- **La sesión no queda abierta:** se pide entrar cada vez (R3.1), por pedido de Carlos.

## 1. Quién entra

- **R1.1** **Solo Carlos:** con la huella de un celular que él habilitó (R4), o con **su** cuenta de
  Google, que es una sola y se fija en el servidor; no se elige ni se ve desde la aplicación.
- **R1.2** **Otra cuenta de Google** no entra: «Esta cuenta no puede entrar a Super Tickets». No
  queda nada guardado de ella.
- **R1.3** **Sin entrar no se ve nada:** quien abre el enlace ve solo la pantalla para entrar, aunque
  llegue a una dirección de adentro.

## 2. Cómo se entra

- **R2.1** **En un celular con la huella habilitada,** al abrir la aplicación se pide la huella (o la
  cara, o lo que use el celular para desbloquearse) enseguida, sin tocar nada. Si se cancela o falla,
  queda la pantalla para entrar, con «Usar la huella» y «Entrar con Google».
- **R2.2** **En un celular sin la huella habilitada, o en la computadora,** se entra con Google.
- **R2.3** **Después de entrar con Google en un celular que puede usar la huella,** se ofrece una vez
  «¿Usar la huella en este celular?», con «Sí» y «Ahora no». Con «Ahora no» no se vuelve a ofrecer;
  se puede habilitar desde Configuración (08 · R4.1).
- **R2.4** **En la computadora** se entra solo con Google.
- **R2.5** **Sin conexión no se entra,** ni con la huella: «Hace falta conexión para entrar», con
  «Reintentar». No se muestra nada de lo que se vio la última vez.

## 3. Cuándo se pide

- **R3.1** **Al abrir la aplicación,** siempre.
- **R3.2** **Al volver después de más de 5 minutos oculta** (otra aplicación, la pantalla apagada).
  Antes de los 5 minutos, sigue donde estaba, sin pedir nada.
- **R3.3** **Después de entrar de nuevo,** se vuelve a la misma pantalla. No se pierde nada: los
  cambios ya estaban guardados (00 · R3.5) y los tickets en curso siguen (03 · R2.2).
- **R3.4** **«Salir»** (en Más) cierra la sesión enseguida y deja la pantalla para entrar.
- **R3.5** **Al guardar un servicio** (08 · R7.5) se pide confirmar que es Carlos aunque la sesión
  esté abierta: la huella, en un celular que la tiene habilitada; si no, o en la computadora, entrar
  de nuevo con Google, con la misma cuenta de R1.1. La sesión sigue igual, se confirme o no.

## 4. Los celulares con la huella

- **R4.1** **Configuración muestra los celulares con la huella habilitada,** cada uno con su nombre
  (el que da el celular), cuándo se habilitó y cuándo se usó por última vez.
- **R4.2** **«Quitar»** deshabilita la huella en ese celular, con «Deshacer» (00 · R3.5); se puede
  volver a habilitar entrando con Google desde ese celular.
- **R4.3** **Si se pierde o se cambia el celular,** se entra con Google desde otro y se quita el
  perdido.

## Escenarios

- **E01** **Dado** un celular con la huella habilitada, **cuando** Carlos abre la aplicación,
  **entonces** se le pide la huella sin tocar nada y, con ella, ve Inicio.
- **E02** **Dado** un celular con la huella habilitada, **cuando** Carlos cancela la huella,
  **entonces** queda la pantalla para entrar con «Usar la huella» y «Entrar con Google».
- **E03** **Dado** un celular nuevo, **cuando** Carlos entra con su cuenta de Google, **entonces** ve
  Inicio y se le ofrece «¿Usar la huella en este celular?».
- **E04** **Dado** que Carlos contestó «Ahora no», **cuando** vuelve a entrar con Google, **entonces**
  no se le vuelve a ofrecer.
- **E05** **Dado** otra cuenta de Google, **cuando** alguien entra con ella, **entonces** ve «Esta
  cuenta no puede entrar a Super Tickets» y no ve nada más.
- **E06** **Dado** alguien sin entrar, **cuando** abre la dirección de una compra, **entonces** ve
  solo la pantalla para entrar.
- **E07** **Dado** la computadora, **cuando** se abre la aplicación, **entonces** la única forma de
  entrar es con Google.
- **E08** **Dado** que Carlos estaba en una compra, **cuando** pasa a otra aplicación y vuelve a los
  3 minutos, **entonces** sigue en esa compra sin que se le pida nada.
- **E09** **Dado** que Carlos estaba en una compra, **cuando** vuelve a los 6 minutos, **entonces** se
  le pide entrar y, al entrar, sigue en esa compra.
- **E10** **Dado** un ticket leyéndose, **cuando** se le pide entrar de nuevo, **entonces** al entrar
  el ticket sigue en curso.
- **E11** **Dado** dos celulares con la huella, **cuando** Carlos quita uno desde Configuración,
  **entonces** ese celular ya no entra con la huella y aparece «Deshacer»; el otro sigue igual.
- **E12** **Dado** que Carlos toca «Salir», **cuando** se cierra la sesión, **entonces** queda la
  pantalla para entrar y «atrás» no muestra nada de adentro.
- **E13** **Dado** el celular sin conexión y la huella habilitada, **cuando** Carlos abre la aplicación,
  **entonces** ve «Hace falta conexión para entrar» con «Reintentar», sin que se le pida la huella.
- **E14** **Dado** una sesión abierta con la huella, **cuando** Carlos guarda un servicio,
  **entonces** se le pide la huella otra vez; si la cancela, sigue adentro y no se guarda.
