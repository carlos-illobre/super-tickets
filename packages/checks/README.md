# @carlos-illobre/checks

Los controles propios de `pnpm check` que no tienen herramienta hecha. Cada función recibe la raíz
del repositorio, las carpetas y los límites, y devuelve la lista de problemas (vacía si está todo
bien). El proyecto los llama desde su propio punto de entrada (en Super Tickets, `tools/cli.ts`).

| Función                               | Qué controla                                                                                                                            |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `findBrokenLinks`                     | Que ningún enlace relativo de los `.md` apunte a un archivo que no existe                                                               |
| `findLongFiles`, `findCrowdedFolders` | Líneas por archivo y archivos por carpeta (sin contar pruebas)                                                                          |
| `findFilesWithoutHeader`              | Que cada archivo de código empiece con el comentario que dice de qué se encarga                                                         |
| `findLogicInViews`                    | Que las vistas solo muestren: sin `fetch`, temporizadores, `localStorage` ni `history`, y cada `useState` o `useRef` con su `// vista:` |
| `findHtmlInTests`                     | Que las pruebas no busquen por clase ni por selectores de CSS (eso es de los kits)                                                      |
| `findRawHtml`                         | Que la aplicación no arme HTML con texto ni ponga estilos en el HTML                                                                    |
| `findHeavyBoot`                       | El peso comprimido de lo que carga la página armada al abrir                                                                            |
| `findPhotoMetadata`                   | Que ninguna foto de una carpeta tenga EXIF, XMP ni texto (ubicación, modelo del celular)                                                |
| `findUnexplainedExclusions`           | Que cada archivo fuera de la cobertura en `vitest.config.ts` exista y diga por qué                                                      |

## De dónde sale

De `tools/checks/` de Ferrebress (su ADR-016). Qué cambió:

- Cada control recibe sus carpetas y su límite por parámetro, en lugar de tener escritos los caminos
  y los números de Ferrebress.
- Con sus pruebas acá, en lugar de en `tools/` de Ferrebress.
- No vienen el control del manual, el de horarios sueltos ni el del estado local (son del manual y
  del espejo de Ferrebress, que acá no existen).
- Nuevos: el de las fotos (`findPhotoMetadata`) y el de las excepciones a la cobertura
  (`findUnexplainedExclusions`).

Ferrebress puede usarlo y borrar los suyos.
