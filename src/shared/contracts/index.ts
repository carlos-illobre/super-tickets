// La forma de lo que entra y sale por la API que no es de ningún módulo: la versión de los contratos
// con que se armó la aplicación y la cabecera que la lleva en cada pedido. Si el servidor ya no la
// acepta, contesta 426 y la aplicación toma la versión nueva (modules/README, «La versión del
// contrato»). Sube cuando un cambio de la API deja de servirle a la aplicación vieja.
export const contractVersion = 1;
export const contractHeader = 'X-Contract-Version';
