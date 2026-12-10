# 01 · Entrar: pantallas

Qué muestra cada pantalla y qué se puede hacer en ella, por su funcionalidad; el aspecto lo fija la
maqueta aprobada, la [maqueta 3](../../design/mockups/v3/index.html). Las reglas están en [rules.md](rules.md). Valen las generales de
[00 · pantallas](../00-app/screens.md), salvo el menú, que no se ve sin entrar.

## 1. Entrar

**Muestra:**

- El nombre de la aplicación.
- En un celular con la huella habilitada: el pedido de la huella enseguida (R2.1); si se cancela o
  falla, «Usar la huella» y «Entrar con Google».
- En un celular sin la huella o en la computadora: solo «Entrar con Google» (R2.2, R2.4).
- Sin conexión: solo «Hace falta conexión para entrar», con «Reintentar» (R2.5).
- Si se intentó con otra cuenta de Google: «Esta cuenta no puede entrar a Super Tickets» (R1.2).

**Se puede:**

- Entrar con la huella o con Google. Al entrar se va a Inicio, o a la pantalla donde se estaba si se
  pidió por haber estado oculta (R3.3).

## 2. ¿Usar la huella en este celular?

Aparece una vez, después de entrar con Google en un celular que puede usar la huella (R2.3).

**Se puede:** «Sí», que la habilita y sigue a Inicio, o «Ahora no», que sigue a Inicio sin volver a
preguntar.

Los celulares con la huella se ven y se quitan en Configuración (08 · pantalla 1).
