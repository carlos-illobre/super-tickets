// La fachada del módulo app para la vista (ADR-005): los modelos del marco, Inicio y Más, sus textos,
// cómo se baja una pantalla al abrirla y la hoja para cambiar un nombre. El del marco vive en shell/.

export { useLazy } from '../../platform/lazy.ts';
export { type Screen, type ShellModel, type Tab, tabs, useShell } from '../../shell/useShell.ts';
export type { NameSheetModel } from './name-sheet.ts';
export { texts } from './texts.ts';
export { type HomeModel, useHome } from './useHome.ts';
export { type MoreModel, useMore } from './useMore.ts';
export { type ThemeModel, useTheme } from './useTheme.ts';
