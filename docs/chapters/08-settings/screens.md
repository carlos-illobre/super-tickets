# 08 · Configuración: pantallas

Qué muestra cada pantalla y qué se puede hacer en ella, por su funcionalidad; el aspecto lo fija la
maqueta aprobada, la [maqueta 2](../../design/mockups/v2/index.html). Las reglas están en [rules.md](rules.md). Valen las generales de
[00 · pantallas](../00-app/screens.md). Se llega desde Más (00 · R1.3).

## 1. Configuración

**Muestra y se puede, de arriba abajo:**

- **Lector de tickets** (solo en la versión 2): la IA o el OCR, para elegir (R1).
- **Tolerancia para que un ticket cierre:** el monto, para cambiarlo, con una línea que explica para
  qué sirve (R2).
- **Lo que cuesta leer tickets:** el gasto del mes en curso, con un acceso a la pantalla 2 (R3).
- **Tickets por mail:** la dirección, con «Copiar» (R5).
- **Tema:** claro u oscuro (R6.1).
- **Celulares con la huella:** la lista, con «Quitar», y «Usar la huella en este celular» si
  corresponde (R4).

**Errores:** una tolerancia fuera de rango no se guarda y dice el rango (E04).

## 2. Lo que cuesta leer tickets

**Muestra:** el gasto del mes elegido y la lista de sus lecturas (R3.2), con «anterior» y «siguiente»
para cambiar de mes.

**Se puede:** tocar una lectura con compra para abrirla (R3.3).

**Vacía:** «Todavía no se leyó ningún ticket este mes».
