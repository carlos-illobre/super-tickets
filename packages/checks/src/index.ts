// Los controles propios de `pnpm check` que no tienen herramienta hecha: cada proyecto los llama
// con sus carpetas y sus límites (ADR-007 de Super Tickets, ADR-016 de Ferrebress).
export { findHeavyBoot } from './boot.ts';
export { findUnexplainedExclusions } from './coverage-list.ts';
export { findFilesWithoutHeader } from './headers.ts';
export { findBrokenLinks } from './links.ts';
export { findPhotoMetadata } from './photos.ts';
export { findRawHtml } from './raw-html.ts';
export { findCrowdedFolders, findLongFiles } from './sizes.ts';
export { findHtmlInTests } from './test-selectors.ts';
export { findLogicInViews } from './views.ts';
