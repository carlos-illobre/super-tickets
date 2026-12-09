// La fachada del módulo app para la vista (ADR-005): los modelos del marco y sus textos. El del marco
// vive en shell/.

export { type ShellModel, useShell } from '../../shell/useShell.ts';
export { texts } from './texts.ts';
export { type ThemeModel, useTheme } from './useTheme.ts';
