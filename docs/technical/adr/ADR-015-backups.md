# ADR-015: Las copias de seguridad

**Estado:** propuesto: el lugar de las copias lo confirma Carlos.

## Contexto

Hay copias de los datos (constitución, VI). Las copias no son un capítulo: las resuelve el diseño
técnico (09 · «Lo que no está acá»). Costo cero. Los datos de la aplicación no entran en el
repositorio. Todo lo que importa está en PostgreSQL: compras, productos, comercios, lecturas, ajustes
y las copias chicas de los tickets (ADR-011); las fotos de los tickets en curso son de paso.

## Decisión

- **Un contenedor `backup`** en el compose (la imagen de PostgreSQL con `rclone` y `age`), que corre
  todas las noches a las 4 (hora de Argentina):
  1. `pg_dump --format=custom` de la base entera.
  2. Lo cifra con `age` para una **llave pública** que va en el `.env` (`BACKUP_AGE_RECIPIENT`). La
     llave privada la guarda Carlos fuera de la máquina (en su gestor de contraseñas): quien entre a
     la VM o al bucket no puede leer las copias.
  3. Lo sube a un bucket de **Object Storage de Oracle** (capa siempre gratuita, 20 GB), con
     `rclone` por su API compatible con S3, con una llave que solo puede **crear** objetos en ese
     bucket: no los lee, no los pisa ni los borra. Cada copia tiene un nombre nuevo (con la fecha);
     la del primer día de cada mes va además bajo `monthly/`, y las otras bajo `daily/`.
  4. **Las copias viejas las borra el bucket, no la VM:** dos reglas de vida del bucket (de Oracle)
     borran lo de `daily/` a los 14 días y lo de `monthly/` a los 400. Así quien entre a la VM no
     puede borrar ni pisar las copias que ya están afuera. A unos 10 MB por copia, entran de sobra.
  5. Si algo falla, lo anota en el registro y manda un aviso a un canal privado de ntfy, como los
     despliegues. El aviso dice solo que falló y en qué paso: ningún dato ni secreto (los canales de
     ntfy.sh son públicos para quien sepa su nombre).
- **Además, una copia local** del último volcado en un volumen de la VM, para volver rápido de un
  error que no sea perder la máquina.
- **Cómo se vuelve:** `deploy/oracle/README.md` explica bajar la copia, descifrarla con la llave
  privada y `pg_restore`. Se prueba en la entrega que crea las copias, volviendo una copia al ambiente
  de pruebas.
- **La planilla** (capítulo 09) es para que Carlos se lleve sus datos; no es una copia para volver.

## Opciones descartadas

- **Solo la copia local en la VM:** si se pierde la máquina, se pierde todo.
- **Google Drive de Carlos con `rclone`:** también gratis, pero el permiso de escribir en el Drive
  personal le da a la VM acceso a todo el Drive.
- **Un repositorio privado de GitHub:** la constitución no deja datos en el repositorio, y un
  repositorio no es un lugar para copias que crecen.
- **Las copias del proveedor de la base:** no hay proveedor: la base es nuestra (ADR-004).

## Consecuencias

- Carlos crea el bucket, sus dos reglas de vida y la llave que solo crea objetos en la consola de
  Oracle, y guarda la llave privada de `age` (tareas de la entrega de las copias).
- Una copia vieja de 14 días como mucho, salvo los primeros de mes: un error que se nota tarde se
  puede recuperar del mes.
