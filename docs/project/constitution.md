# Constitución de Super Tickets

Lo que no se negocia. Todo capítulo, diseño, tarea y línea de código se revisa contra este
documento; si algo lo contradice, se cambia ese algo o se cambia la constitución con la
aprobación de Carlos.

**Qué es Super Tickets:** una aplicación personal para cargar las compras del supermercado sacándole
una foto al ticket, guardarlas y analizar cuánto se gasta, en qué y dónde. La usa una sola persona,
Carlos, y no se comparte ni se vende.

## Principios

### I. La documentación manda y no depende del código

Lo fijo son las reglas; el código puede rehacerse en cualquier momento. La documentación tiene que
alcanzar para que alguien que nunca vio el código construya de nuevo un sistema que cumpla todas las
reglas, funcionales y no funcionales.

- **El orden de autoridad.** Ante una diferencia, manda lo de más arriba y se corrige lo de abajo:
  1. Las reglas (`docs/chapters/`).
  2. La maqueta aprobada, en cómo se ve y cómo se usa.
  3. El diseño técnico (`docs/technical/`).
  4. Las pruebas, que se escriben desde los escenarios y antes que el código.
  5. El código, que se escribe para pasar las pruebas ya armadas.

  Una prueba nunca se cambia para que pase el código; si una prueba está mal, se corrige contra la
  regla.
- **La documentación está en `docs/`, fuera de `src/`.** Si se borra `src/`, no se pierde nada de
  las reglas ni del diseño técnico. Dentro de `src/` puede haber documentación que ayude a entender
  el código, nunca una regla que no esté también en `docs/`.
- **Los capítulos (`docs/chapters/`) dicen qué tiene que pasar y nunca cómo está hecho:** no
  nombran archivos, tablas, rutas ni componentes, y no dicen si algo está construido. El diseño
  técnico de cada módulo vive en `docs/technical/modules/`.
- **No se escribe código de un módulo sin sus reglas, la maqueta aprobada y su diseño técnico.**
- **Ningún cambio queda solo en el código.** Si otro agente reconstruyera el sistema leyendo solo
  `docs/`, le tiene que salir igual.

### II. La vara es anotar a mano

Cargar un ticket tiene que ser más rápido y más cómodo que anotarlo en una libreta. La foto hace el
trabajo: un ticket que cierra se guarda solo, con un aviso corto para mirarlo si se quiere; solo el
que no cierra, o tiene algo dudoso, pasa por revisión.

- Lo que se lee bien no se toca: revisar y corregir es la excepción, no un paso obligatorio.
- Se aprende sin manual: cada pantalla se explica sola y su estado vacío dice qué hacer.
- Sin ventanas de confirmación, salvo para lo que no se puede recuperar.
- Los errores van en el lugar, en castellano, y dicen qué hacer.
- Lo que tarda (leer un ticket) muestra su avance y no bloquea la aplicación.

### III. Primero el celular

La aplicación se usa en el celular, con una mano y sin desplazarse al costado. Es una sola
aplicación web que se instala en el celular. En la computadora se tiene que poder usar, pero no se
diseña para ella: si sale mejor sin trabajo extra, bienvenido; si no, alcanza con que funcione.

El celular usa datos móviles, que se pagan. La aplicación abierta y sin usarse no le pide nada al
servidor, y oculta no pide nada nunca.

### IV. El lector de tickets se puede cambiar

Leer el ticket es una pieza aparte, detrás de una interfaz única: recibe la foto y devuelve la
compra leída, con lo que no pudo leer marcado. Hoy la lee una IA; después se prueba con OCR. Pasar
de uno a otro es cambiar una configuración, sin tocar el resto de la aplicación, y los dos se pueden
comparar con los mismos tickets: cuánto aciertan, cuánto tardan y cuánto cuestan.

- **Todo ticket leído se controla solo:** los ítems menos los descuentos tienen que dar el total. Si
  no cierra, se marca para revisar.
- **Nada se inventa:** lo que el lector no pudo leer queda vacío y marcado, nunca completado con un
  valor supuesto.

### V. Todo número dice de dónde sale

Cada gasto, total o promedio que muestra la aplicación se puede abrir hasta llegar a la compra y a
los ítems de donde sale, y la compra, hasta su ticket. **La foto original no se guarda:** se lee, y
de ella queda solo una copia muy chica, en blanco y negro y apenas legible (unos 5 MB por año), como
respaldo para mirar un dato dudoso después. Así se ahorra espacio sin perder el respaldo.

### VI. Los datos son de Carlos

- La aplicación tiene un solo usuario. Nadie más entra, aunque tenga el enlace.
- Los datos solo salen hacia el lector de tickets elegido, y solo la foto que se lee.
- Siempre HTTPS. Ni datos de la aplicación ni secretos entran en el repositorio; el `.env` lleva solo
  lo que cambia entre ambientes, sin valores por omisión. La excepción son los tickets de prueba
  (VIII), que Carlos elige para el repositorio, sin los datos internos de la foto (modelo del
  celular, ubicación).
- **No hay copias de seguridad automáticas:** es una aplicación personal y Carlos prefiere no
  mantenerlas. Si se pierde la máquina, se pierden los datos; Carlos puede llevarse todo en la
  planilla cuando quiera.
- **Hay un solo ambiente, producción:** la aplicación la usa solo Carlos.

### VII. Costo cero, salvo leer tickets

La infraestructura no cuesta nada. El único gasto aceptado es leer tickets con la IA, y la
aplicación muestra cuánto se gastó en eso.

### VIII. Primero la prueba, y «hecho» solo con evidencia

- Cada escenario de un capítulo tiene una prueba que lo nombra (`purchases-E05`), escrita antes que
  el código.
- **Las pruebas usan el módulo como lo usa el resto del sistema:** el servidor por su API, la
  aplicación por lo que ve y toca la persona. No prueban cómo está hecho por dentro.
- **Pruebas unitarias rápidas:** todas juntas en menos de 30 segundos, sin Docker.
- **Cobertura del 100 % de líneas y ramas.** Una línea que ninguna prueba necesita, sobra. Las
  únicas excepciones son los archivos que solo arrancan algo o solo hablan con el hardware o el
  sistema (el arranque, la cámara), en una lista corta y con su porqué; su lógica va aparte y
  se prueba.
- **El lector de tickets se prueba con tickets de verdad:** un juego de fotos con lo que debería
  leerse de cada una, en `tests/receipts/`, que sirve para probar y para comparar lectores. Las pruebas comunes no llaman
  a la IA: usan lo que ya respondió, guardado.
- Las pruebas de punta a punta son pocas: solo los caminos principales y lo que una unitaria no
  puede probar.

### IX. Lo técnico, en librerías reutilizables

Todo lo tecnológico que no depende del negocio (el teclado, la entrada, la auditoría, los controles
de calidad, el lector de imágenes) se construye como una capa enchufable en `packages/<capa>/`, sin
nombrar nada del supermercado. Estas librerías se piensan para que Ferrebress las use más adelante:
Super Tickets es donde se prueba si sirven. Mientras tanto viven en este repositorio; se pasan a uno
propio cuando Carlos lo decida.

- Lo que se toma de Ferrebress se lee de su repositorio, que es solo de lectura: se copia acá y se
  adapta. Ferrebress no se toca.
- Cada paquete dice en su README de dónde sale y qué cambió respecto de Ferrebress, para que llevarlo
  de vuelta sea fácil.

### X. Cada idioma en su lugar

- **Código en inglés:** nombres de variables, funciones, tipos, archivos, carpetas, tablas,
  columnas, rutas de la API y sus parámetros. También los nombres de archivos y carpetas de la
  documentación.
- **Castellano en todo lo demás:** el contenido de la documentación, los comentarios, los commits,
  los mensajes de error y los textos de la aplicación.
- Cada palabra del negocio tiene una sola traducción, la del [glosario](glossary.md); una palabra
  nueva se agrega ahí antes de usarla.

### XI. La documentación describe el presente

- **Lo que decide Carlos se escribe donde corresponde,** como estado actual: una regla, en el
  capítulo que toca; cómo se trabaja, en esta constitución; una decisión técnica, en su ADR. Si
  cambia, se reescribe el texto: no se agregan enmiendas ni se guardan versiones viejas.
- **Sin fechas ni historia.** Cuándo y por qué cambió algo está en los commits, y cada commit explica
  el porqué.
- **El porqué que sigue valiendo sí se escribe:** un ADR dice las opciones descartadas y por qué; un
  capítulo puede decir qué no se hace y por qué, para que nadie lo vuelva a proponer.

### XII. Cómo se escribe el código

En este orden, y ante un empate se mira la siguiente:

1. **Simple:** los nombres de carpetas, archivos, tipos, funciones y variables funcionan como el
   índice de un libro. Baja complejidad, funciones cortas, un archivo por responsabilidad. Los
   comentarios dicen el porqué, no el qué.
2. **Rápido, sobre todo en disco y red:** nada de consultas dentro de un bucle, una cantidad fija de
   consultas por pedido e índices para cada búsqueda frecuente.
3. **Sin repetir:** la lógica está una sola vez; lo que usan el servidor y la aplicación, en
   `src/shared/`.
4. **Menos líneas y declarativo,** nunca a costa de que se entienda.

Además:

- **Organizado por funcionalidad, no por capa técnica.** Un módulo tiene el mismo nombre en el
  capítulo, en el servidor y en la aplicación.
- **La vista es intercambiable:** toda la lógica y el estado de una pantalla están fuera de los
  componentes gráficos; los componentes solo muestran lo que les dan y avisan lo que toca la persona.
- **Cada archivo empieza con un comentario** que dice de qué se encarga y por qué existe.
- **La regla de negocio nunca está en el mismo archivo que la tecnología.**
- **Carpetas chicas, agrupadas por concepto:** como mucho 20 archivos por carpeta, sin contar las
  pruebas.
- **Los límites se controlan con herramientas** en `pnpm check`, no con la buena voluntad.

## Restricciones técnicas

- **Cada tecnología elegida tiene su ADR**, con las opciones, sus pros y contras, y el porqué.
- **Todo en TypeScript**, en un espacio de trabajo de pnpm, como Ferrebress, así las librerías sirven
  para los dos.

## Cómo se trabaja

**Todo se sube directo a `main`**, sin ramas ni pull requests. En una sesión en la nube que arranca
en una rama `claude/…`, se sube igual a `main` (`git push origin HEAD:main`).

**Carlos es el dueño del producto.** El agente avanza solo todo lo que pueda y se detiene únicamente
cuando necesita una decisión de Carlos: una pregunta del análisis, una regla que Carlos definió y
que conviene cuestionar, la aprobación de la maqueta o probar una entrega. El alcance, las
prioridades y las reglas nuevas no los decide el agente. Una pregunta sin respuesta clara se vuelve
a hacer: nada queda supuesto.

**Toda regla que define Carlos se cuestiona:** cada vez se le ofrecen las alternativas mejores que
se encuentren y las desventajas de aplicarla tal cual; decide él.

### Los capítulos

Cada módulo es un capítulo en `docs/chapters/`, con un número fijo:

| Archivo | Qué tiene |
|---|---|
| `summary.md` | Una página para entrar rápido: cada regla en una línea, lo que más pesa y lo que falta decidir. Es lo primero que se lee |
| `rules.md` | Las reglas vigentes, con sus escenarios numerados (`E01`, `E02`…) en forma *dado / cuando / entonces*, incluidos los de error y de borde |
| `screens.md` | Las pantallas del capítulo: qué muestra cada una, qué se puede hacer y en qué orden. Describe la funcionalidad, no el aspecto; dice qué maqueta vale |

### Las etapas del proyecto

**En cascada para las decisiones y por entregas para la construcción.** Primero se decide todo (qué
hace la aplicación, cómo se ve y cómo se construye) y recién después se programa. Cada rol lo hace un
subagente con el contexto limpio y su rol en el encargo.

| Etapa | Rol | Qué hace | Deja | Necesita a Carlos |
|---|---|---|---|---|
| 1. Análisis | Analista funcional | Escribe las reglas y las pantallas de **todos** los capítulos. Le pregunta a Carlos **todo** lo necesario: cada caso, cada borde, cada error, y lo que cruza capítulos. Las preguntas van todas juntas, en tandas, hasta que no quede nada sin respuesta. Cuestiona las reglas que define Carlos | `rules.md`, `screens.md` y `summary.md` de cada capítulo | Sí: contesta las preguntas |
| 1b | Revisor del análisis | Lee el análisis entero buscando lo que no cierra entre capítulos. Lo que encuentra vuelve al analista, y lo que es una decisión, a Carlos | Los capítulos corregidos | Solo si hay decisiones |
| 2. Maqueta | Diseñador | La maqueta navegable de **todas** las pantallas, en el celular, con su paleta, su letra y sus transiciones | `docs/design/mockups/` | **Sí: aprueba la maqueta** |
| 3. Diseño técnico | Arquitecto | Entidades, API, la lógica de cada pantalla separada de su vista, la sección «Seguridad», qué se toma de Ferrebress y qué paquetes nacen, las entregas y sus tareas. Un ADR por cada decisión técnica | `docs/technical/` | Solo si hay decisiones |
| 3b | Revisor del diseño | Busca puntos débiles, problemas de seguridad y de performance, contra esta constitución. El arquitecto corrige | El diseño corregido | No |
| 4. Construcción, por entregas | Desarrollador | Cada entrega: primero las pruebas, todas fallando; después el código que las hace pasar, con `pnpm check` en verde. Una entrega no cambia reglas: si hace falta, vuelve a la etapa 1 solo en eso | Pruebas y código | No |
| 4b | Revisor del código | Al final de cada entrega compara el código con las reglas, la maqueta y el diseño, y busca riesgos de seguridad. Lo que encuentra lo arregla el desarrollador | El código corregido | No |
| 4c | Carlos | Prueba la entrega desplegada; lo que no anda vuelve al desarrollador | — | Sí: cierra la entrega |

### Qué tamaño tiene un pedido

Un pedido que llega fuera de las etapas no las recorre todas. Antes de tocar nada se decide el
tamaño y se le dice a Carlos en una línea:

| Tamaño | Cuándo | Qué hace falta antes del código |
|---|---|---|
| Arreglo | El código no cumple lo que la documentación ya dice | Nada más que anotar la tarea |
| Ajuste | Un color, un texto, el orden de un menú | El documento actualizado; el pedido vale como aprobación |
| Cambio de regla | Una regla nueva o distinta en un capítulo que existe | Etapas 1 y 3, solo en lo que cambia |
| Funcionalidad nueva | Algo que no existe o que toca más de un capítulo | Las etapas 1 a 4, solo para eso |

Ante la duda, vale el más grande.

### Antes de subir

Desde la primera entrega, `pnpm check` corre los tipos, el formato, qué puede importar a qué, las
pruebas con su cobertura, los secretos y que los enlaces de la documentación funcionen. Si solo
cambian archivos `.md`, alcanza con `pnpm links && pnpm secrets`. GitHub lo corre en cada subida.
Hasta que existan esas herramientas, se revisan a mano los enlaces de lo que se cambió.

## Cómo se cambia

Se cambia con la aprobación de Carlos, en el mismo commit que explica por qué.
