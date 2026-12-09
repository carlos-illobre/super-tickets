// Cómo darle permiso a la cámara, según dónde corre la aplicación: instalada en Android (desde los
// ajustes del celular), en el iPhone o en cada navegador. No dice de qué aplicación es: el nombre lo
// da quien la usa.
export function permissionHelp(userAgent: string, installed: boolean, appName: string): string {
  if (/iPhone|iPad|iPod/.test(userAgent) || /Version\/[\d.]+ .*Safari/.test(userAgent))
    return 'Dáselo en el celular: Ajustes → Safari → Cámara → Permitir.';
  if (installed && /Android/.test(userAgent))
    return `Dáselo en el celular: Ajustes → Aplicaciones → ${appName} → Permisos → Cámara.`;
  if (/Firefox|FxiOS/.test(userAgent))
    return 'Tocá el candado al lado de la dirección y sacá el bloqueo de la cámara.';
  if (/Chrome|CriOS|Edg/.test(userAgent))
    return 'Tocá el candado al lado de la dirección, después «Permisos», y prendé «Cámara».';
  return 'Dale permiso de usar la cámara a esta página en los ajustes del navegador.';
}
