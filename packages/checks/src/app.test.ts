import { describe, expect, it } from 'vitest';
import { findRawHtml } from './raw-html.ts';
import { findHtmlInTests } from './test-selectors.ts';
import { project } from './testing.ts';
import { findLogicInViews } from './views.ts';

describe('findLogicInViews', () => {
  it('avisa una vista que usa fetch, temporizadores, localStorage o history', () => {
    const root = project({
      'app/views/a/A.tsx': 'fetch("/x");',
      'app/views/a/B.tsx': 'history.back();',
      'app/views/a/C.tsx': 'export const C = () => null;',
      'app/views/a/a-kit.tsx': 'setTimeout(go);',
      'app/views/a/A.test.tsx': 'setTimeout(go);',
    });
    expect(findLogicInViews(root, 'app/views')).toEqual([
      'app/views/a/A.tsx: usa fetch, temporizadores, localStorage o history (la vista solo muestra)',
      'app/views/a/B.tsx: usa fetch, temporizadores, localStorage o history (la vista solo muestra)',
    ]);
  });

  it('cada estado dice con «// vista:» por qué es de cómo se ve', () => {
    const root = project({
      'app/views/a/A.tsx': [
        'const [a] = useState(1);',
        '// vista: el panel abierto',
        'const b = useRef(null);',
        'const c = useRef(null);',
        'const [d] = useState(2); // vista: la animación',
        'const e = 1;',
        'const f = useRef(null);',
      ].join('\n'),
    });
    expect(findLogicInViews(root, 'app/views')).toEqual([
      'app/views/a/A.tsx: renglón 1: estado sin «// vista:» que diga por qué (la vista solo muestra)',
      'app/views/a/A.tsx: renglón 7: estado sin «// vista:» que diga por qué (la vista solo muestra)',
    ]);
  });

  it('lo pendiente no falla; lo pendiente ya limpio o que no existe, sí; sin vistas, nada', () => {
    const root = project({
      'app/views/a/A.tsx': 'localStorage.x;',
      'app/views/a/C.tsx': 'export const C = () => null;',
    });
    const pending = ['app/views/a/A.tsx', 'app/views/a/C.tsx', 'app/views/a/Gone.tsx'];
    expect(findLogicInViews(root, 'app/views', pending)).toEqual([
      'app/views/a/C.tsx: ya está separado; sacalo de la lista de pendientes',
      'app/views/a/Gone.tsx: no existe; sacalo de la lista de pendientes',
    ]);
    expect(findLogicInViews(project({}), 'app/views')).toEqual([]);
  });
});

describe('findHtmlInTests', () => {
  it('avisa una prueba que busca por el HTML, salvo las de las piezas y los kits', () => {
    const root = project({
      'app/modules/a/a.test.tsx': "document.querySelector('.x');",
      'app/modules/a/b.test.tsx': "screen.getByRole('button');",
      'app/views/ui/x/x.test.tsx': "el.classList.contains('on');",
      'app/views/a/kit.tsx': "document.querySelector('.x');",
    });
    expect(findHtmlInTests(root, 'app', 'app/views/ui/')).toEqual([
      'app/modules/a/a.test.tsx: busca por el HTML; que lo haga su kit',
    ]);
    expect(findHtmlInTests(project({}), 'app', 'app/views/ui/')).toEqual([]);
  });
});

describe('findRawHtml', () => {
  it('avisa HTML armado con texto y estilos puestos en el HTML, salvo en las pruebas', () => {
    const root = project({
      'app/a.ts': 'el.innerHTML = x;\nok();\nel.setAttribute("style", "left:0");',
      'app/b.tsx': "box.insertAdjacentHTML('beforeend', x); el.style.setProperty('--x', '1');",
      'app/c.test.tsx': 'document.body.innerHTML = html;',
      'app/d.ts': 'el.setAttribute("aria-label", "x");\ndocument.writeln(x);',
      'app/e.ts': ['frame.srcdoc = x;', 'el.style.cssText = x;'].join('\n'),
    });
    const problem = (where: string) =>
      `app/${where}: no se arma HTML con texto ni estilos en el HTML`;
    expect(findRawHtml(root, ['app', 'missing']).sort()).toEqual(
      ['a.ts:1', 'a.ts:3', 'b.tsx:1', 'd.ts:2', 'e.ts:1', 'e.ts:2'].map(problem),
    );
  });
});
