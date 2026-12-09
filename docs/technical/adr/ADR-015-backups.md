# ADR-015: Sin copias de seguridad

**Estado:** aceptado.

## Contexto

La constitución (VI) dice que no hay copias de seguridad automáticas: es una aplicación personal y
Carlos prefiere no mantenerlas. Si se pierde la máquina, se pierden los datos; Carlos puede llevarse
todo en la planilla cuando quiera (09). Hay un solo ambiente, producción (ADR-001).

Todo lo que importa está en PostgreSQL, en la VM de Oracle: compras, productos, comercios, lecturas,
ajustes y las copias chicas de los tickets (ADR-011).

## Decisión

- **No hay copias automáticas:** ni contenedor de copias, ni volcado programado, ni almacenamiento
  fuera de la máquina, ni sus claves.
- **Los datos viven en un volumen de Docker** de la VM. Sobreviven a los despliegues, a reiniciar los
  contenedores y a reiniciar la VM; no sobreviven a perder la VM o su disco.
- **La forma de llevarse todo es la planilla** (09): las compras y los ítems con todos sus datos, en
  un archivo que Carlos baja cuando quiere. No sirve para volver a cargar los datos en la aplicación
  (09, «Lo que no está acá»).
- **Lo que protege de un error propio,** sin copias, es el camino al desplegar: `pnpm check` con las
  pruebas sobre PostgreSQL (PGlite), migraciones que solo agregan (ADR-004) y la vuelta sola a la
  versión anterior si el despliegue no queda sano (ADR-001). Una migración que cambia o borra datos
  existentes se escribe y se prueba con una base armada con datos parecidos a los de verdad.

## Opciones descartadas

- **Volcado nocturno cifrado a Object Storage de Oracle:** gratis, pero es un contenedor, una llave
  de cifrado y un bucket más que mantener; Carlos eligió no tenerlo.
- **Una copia local en la misma VM:** no protege de lo único que la justificaría, perder la máquina.

## Consecuencias

- **El riesgo aceptado:** si Oracle reclama o pierde la VM, o se rompe su disco, se pierden todas las
  compras. Lo que Carlos haya bajado en la planilla es lo único que queda.
- Agregar copias más adelante es sumar un contenedor al compose y este ADR se reescribe; nada del
  resto del diseño cambia.
