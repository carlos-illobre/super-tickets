// La fachada del módulo app para la vista (ADR-005): los modelos del marco, Inicio y Más, y sus
// textos. El del marco vive en shell/.

export { type Screen, type ShellModel, type Tab, tabs, useShell } from '../../shell/useShell.ts';
export { texts } from './texts.ts';
export { type HomeModel, useHome } from './useHome.ts';
export { type MoreModel, useMore } from './useMore.ts';
export { type ThemeModel, useTheme } from './useTheme.ts';
