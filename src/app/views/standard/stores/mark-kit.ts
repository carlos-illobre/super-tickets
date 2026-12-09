// La marca de un comercio en las pruebas (ADR-005): «logo carrefour» si lleva el logo; si no, su
// inicial.
export const markOf = (root: Element) => {
  const mark = root.querySelector('.store-mark') as Element;
  return mark.querySelector('img') ? `logo ${mark.classList[2]}` : mark.textContent;
};
