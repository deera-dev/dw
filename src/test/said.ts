export const said = (words: string) => (_content: string, element: Element | null) =>
  element?.classList.contains('font-bold') === true && element.textContent === words
