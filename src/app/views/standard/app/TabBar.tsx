// El menú de abajo (00 · R1.3; maqueta 3), con los destinos que ya existen y el actual marcado.
import { type ShellModel, type Tab, tabs, texts } from '../../../modules/app/model.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';

const icons: Record<Tab, IconName> = {
  home: 'home',
  purchases: 'receipt',
  spending: 'chart',
  products: 'tag',
  more: 'more',
};

export const TabBar = ({ shell }: { shell: ShellModel }) => (
  <nav class="tabbar" aria-label={texts.menu}>
    {tabs.map((tab) => (
      <button
        key={tab}
        type="button"
        aria-current={shell.tab === tab ? 'page' : undefined}
        onClick={() => shell.go(tab)}
      >
        <Icon name={icons[tab]} />
        <span>{texts.tabs[tab]}</span>
      </button>
    ))}
  </nav>
);
