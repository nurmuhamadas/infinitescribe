export function stubNavigatorLanguages(
  languages: readonly string[],
  language = languages[0] ?? 'en-US',
): void {
  Object.defineProperty(window.navigator, 'languages', {
    value: languages,
    configurable: true,
  })
  Object.defineProperty(window.navigator, 'language', {
    value: language,
    configurable: true,
  })
}
