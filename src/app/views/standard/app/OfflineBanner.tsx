// La franja de sin conexión (00 · R3.2; maqueta 3): ámbar, arriba, con de cuándo son los datos.
import type { ShellModel } from '../../../modules/app/model.ts';
import { Icon } from '../ui/Icon.tsx';

export const OfflineBanner = ({ shell }: { shell: ShellModel }) =>
  shell.offline ? (
    <div class="offline" role="status">
      <Icon name="off" />
      <span>{shell.offline}</span>
    </div>
  ) : null;
