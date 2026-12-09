// La marca de un comercio en las pruebas (ADR-005): «logo carrefour» si lleva el logo; si no, su
// inicial. Y el texto que va con ella, sin la marca, que es decorativa.
export const markOf = (root: Element) => {
  const mark = root.querySelector('.store-mark') as Element;
  return mark.querySelector('img') ? `logo ${mark.classList[2]}` : mark.textContent;
};

export const textWithoutMark = (element: Element) =>
  [...element.childNodes]
    .filter((node) => !(node instanceof Element && node.classList.contains('store-mark')))
    .map((node) => node.textContent)
    .join('');
