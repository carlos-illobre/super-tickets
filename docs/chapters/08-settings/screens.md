# 08 · Configuración: pantallas

Qué muestra cada pantalla y qué se puede hacer en ella, por su funcionalidad; el aspecto lo fija la
maqueta aprobada, la [maqueta 3](../../design/mockups/v3/index.html). Las reglas están en [rules.md](rules.md). Valen las generales de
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
- **Servicios** (R7): la IA y los tickets por mail, cada uno con sus datos, de dónde sale cada uno
  (R7.3) y, en las claves, «Configurada, termina en …XXXX» (R7.2); si los datos del mail están
  incompletos, «Faltan datos: …» (R7.7). Tocar un servicio abre la pantalla 3. Si el servidor no
  puede guardarlos, «Para guardar desde acá falta un paso en el servidor» y no se abren (R7.10).

**Errores:** una tolerancia fuera de rango no se guarda y dice el rango (E04).

## 2. Lo que cuesta leer tickets

**Muestra:** el gasto del mes elegido y la lista de sus lecturas (R3.2), con «anterior» y «siguiente»
para cambiar de mes.

**Se puede:** tocar una lectura con compra para abrirla (R3.3).

**Vacía:** «Todavía no se leyó ningún ticket este mes».

## 3. Cambiar un servicio

Una hoja sobre Configuración, una por servicio.

**Muestra:**

- **La IA:** la clave de Anthropic, en un campo que no muestra lo escrito, vacío, con «Configurada,
  termina en …XXXX» o «Sin configurar» y de dónde sale, y «Borrar la clave» si hay una guardada en
  la aplicación; el modelo, para elegir de la lista (R7.1).
- **El mail:** el servidor de la casilla, la casilla, la contraseña de aplicación (como la clave de
  la IA), la dirección de los tickets y la dirección de Carlos, cada uno con de dónde sale.
- Debajo, el resultado de «Probar»: «Probando…», «Anda» o «No anda: …» (R7.4).

**Se puede, en este orden:** cambiar los datos; «Probar» (R7.4); «Guardar», que pide la huella (o
Google) y guarda todo el servicio junto (R7.5, R7.6); cerrar la hoja sin guardar.

**La confirmación:** al tocar «Guardar», el celular pide la huella como al entrar; en un celular sin
la huella o en la computadora, aparece el botón de Google para entrar de nuevo (R7.5).

**Errores:** un dato que no cumple, al lado del dato (R7.9); la confirmación cancelada o fallida,
«No se guardó: hacía falta confirmar que sos vos» (R7.5); sin conexión, «Probar» y «Guardar»
apagados (R7.11).
