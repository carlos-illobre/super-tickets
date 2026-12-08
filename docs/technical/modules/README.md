# El diseño de cada módulo

Un archivo por módulo, con el mismo nombre que su capítulo, su carpeta del servidor y la de la
aplicación (ver [la arquitectura](../architecture.md)). Cada uno dice sus tablas, su API, sus eventos,
la lógica de cada pantalla (aparte de la vista), las cuentas que usa y su seguridad. Las reglas del
negocio no se repiten: se nombran por su número (03 · R2.3).

| Módulo | Capítulo | Servidor | Aplicación |
|---|---|---|---|
| [app](app.md) | 00 · La aplicación | sí, sin tablas (lo que pinta Inicio) | Inicio, Más, el menú, los avisos |
| [sign-in](sign-in.md) | 01 · Entrar | sí | Entrar, ¿Usar la huella? |
| [receipt-reader](receipt-reader.md) | 02 · Lector de tickets | sí | — (lo ve Configuración) |
| [receipt-upload](receipt-upload.md) | 03 · Cargar un ticket | sí | La cámara, los tickets en curso, Revisar, Repetido |
| [purchases](purchases.md) | 04 · Compras | sí | Compras, el detalle |
| [stores](stores.md) | 05 · Comercios | sí | Comercios, un comercio |
| [products](products.md) | 06 · Productos | sí | Productos, el detalle |
| [analysis](analysis.md) | 07 · Análisis | sí, sin tablas | Gastos, de dónde sale la inflación |
| [settings](settings.md) | 08 · Configuración | sí | Configuración, lo que cuesta leer |
| [export](export.md) | 09 · Exportar | sí, sin tablas | Exportar |
| [reader-comparison](reader-comparison.md) | 10 · Comparar lectores (v2) | sí | Comparar lectores |

## Lo que vale para todos

- **La API** vive bajo `/api/<module>/…`, con JSON validado en las dos puntas por los contratos de
  `src/shared/contracts/<module>.ts` (zod/mini). Toda ruta exige la sesión, salvo las de entrar y
  `/api/health`. Los cambios usan `POST`, `PUT`, `PATCH` o `DELETE` y, como en Ferrebress
  (`server-kit`), exigen además el encabezado `Origin` igual a `PUBLIC_ORIGIN` y el `Content-Type`
  esperado (`application/json`, o `application/octet-stream` en las fotos): con la cookie
  `SameSite=Strict`, son dos barreras contra pedidos de otro sitio. No se mandan cabeceras CORS.
- **La versión del contrato:** cada pedido de la aplicación lleva la versión de los contratos con
  que se armó; si el servidor ya no la acepta (se desplegó una versión que cambió la API), responde
  `426 update-required` y la aplicación toma la versión nueva y se recarga, sin perder nada: lo
  cambiado ya estaba guardado (00 · R3.5) y la sesión sigue.
- **Los errores** van como `{ error: '<código>' }` con su estado HTTP; la aplicación convierte cada
  código en el texto en castellano de su módulo (`texts.ts`) y nunca muestra el código (00 · R3.4).
- **Importes** en centavos, **cantidades** en milésimas, **fechas** `YYYY-MM-DD` y **horas** `HH:mm`
  locales de Argentina, **identificadores** UUID v7. El formato para leer (00 · R4) lo hace
  `src/shared/format/` en la aplicación.
- **«Deshacer»** (00 · R3.5): cada cambio devuelve lo que hace falta para volverlo atrás, y la
  aplicación, si se toca «Deshacer» en los 5 segundos, manda el cambio inverso: el contenido anterior
  con la versión nueva (`version`, un entero que sube con cada cambio; si no coincide, `409
  stale`). Lo que el cambio dejó sin compras (un producto, un comercio, una sucursal) no se borra en
  el momento: queda marcado (`orphaned_at`) y una tarea lo borra pasado un minuto si sigue sin
  compras, así «Deshacer» lo recupera con su nombre (04 · R4.6; 06 · R1.7; 05 · R1.5). Lo marca
  `purchases`, que es quien sabe qué quedó sin ítems, llamando a la fachada de `products` y de
  `stores` en la misma transacción. Desde que está marcado **no se ve** en ninguna lista ni
  búsqueda (deja de existir para Carlos, 05 · E09, E10). **Solo «Deshacer» lo recupera:** el cambio
  inverso lleva los identificadores que vuelve a usar (producto, comercio, sucursal) y les quita la
  marca; un ticket nuevo que se guarda dentro de ese minuto no reutiliza lo marcado: lo borra y crea
  uno nuevo, con el nombre leído (05 · E10; 06 · E19). La tarea también corre al arrancar el servidor,
  por si se reinició dentro del minuto.
- **Lo último que se vio** (00 · R3.2) lo guarda la plataforma de la aplicación en memoria, por
  pedido; sin conexión se muestra con «Última actualización».
- **Seguridad común:** sesión obligatoria, cuerpo validado con tope de tamaño (64 KB; 256 KB el
  borrador de la revisión, que puede traer 300 renglones; las fotos, lo suyo), un límite de pedidos
  por sesión en todas las rutas (`server-kit`: 300 por minuto, de sobra para una persona y corto para
  un pase robado o un error en un bucle), consultas con parámetros (Kysely), ningún secreto ni dato de
  los tickets en las respuestas de error ni en los registros, y la política de contenido estricta
  (ADR-005, ADR-012). Cada módulo agrega lo suyo en «Seguridad».
- **Pedidos por pantalla:** cada pantalla se pinta con **un** pedido al abrirla (Inicio, Compras, el
  detalle, Gastos, Productos, Comercios, Configuración, Exportar); lo que pesa (las fotos, las copias)
  se pide recién cuando Carlos lo abre. Cada respuesta se arma con una cantidad fija de consultas, que
  las pruebas cuentan (ADR-006).
