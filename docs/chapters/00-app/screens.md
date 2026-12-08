# 00 · La aplicación: pantallas

Qué muestra cada pantalla y qué se puede hacer en ella, por su funcionalidad. No dice cómo se ve: eso
lo fija la maqueta aprobada, la [maqueta 2](../../design/mockups/v2/index.html). Las reglas están en
[rules.md](rules.md); acá se nombran por su número.

Valen para todas las pantallas de la aplicación, salvo que un capítulo diga otra cosa:

- **Celular primero:** con una mano, sin desplazarse al costado (R1.2). En la computadora, las mismas
  pantallas, más anchas.
- **Los estados de siempre:** cargando (R3.1), sin conexión (R3.2) y vacía, que dice qué hacer
  (R3.3).
- **Los cambios** se guardan al hacerlos, con «Deshacer» (R3.5); confirmación solo para lo de R3.6.
- **El menú** abajo, siempre a la vista (R1.3), con el destino actual marcado.
- **El selector de tema,** día o noche, siempre a la vista (R1.6).
- **Sin conexión con la aplicación abierta,** arriba «Sin conexión · Última actualización: <cuándo>»
  (R3.2).

## 1. Inicio

Lo que se ve al abrir la aplicación (R1.4).

**Muestra:**

- «Cargar ticket», grande y arriba (R2.1).
- El gasto del mes en curso: «Diciembre: $ 412.300,00» y, debajo, «A esta altura del mes pasado
  llevabas $ 380.150,20 (+8,5 %)» (R2.2; 07 · R1.3).
- Los tickets en curso (R2.3), cada uno con su estado: «Leyendo…», «Para revisar: no cierra por
  $ 1.250,00», «Repetido», «No se pudo leer» (03 · pantalla 2).

**Se puede:**

- Tocar «Cargar ticket» para abrir la cámara (03 · pantalla 1).
- Tocar el gasto del mes para ir a Gastos (07 · pantalla 1).
- Tocar un ticket en curso para revisarlo, decidir qué hacer con el repetido o reintentar
  (03 · pantallas 2 a 4).

**Vacía:**

- Sin ninguna compra todavía: en lugar del gasto del mes, «Sacale una foto a tu primer ticket», junto
  a «Cargar ticket», y «También podés reenviar un ticket por mail», con un acceso a la dirección
  (R2.4; 08 · pantalla 1).

## 2. Más

**Muestra y se puede:** ir a Comercios (05), Exportar (09), Configuración (08) y, en la versión 2,
Comparar lectores (10); y «Salir» (01 · R3.4).
