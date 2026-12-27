import type { MouseEvent } from 'react'

const INTERACTIVE_ROW_TARGET_SELECTOR =
  'a, button, input, select, textarea, [role="button"], [role="link"], [role="menuitem"]'

/**
 * Returns true when a click on a table row should trigger row-level navigation,
 * ignoring modified clicks, text selections, portal clicks, and interactive descendants.
 */
export function shouldNavigateOnRowClick(
  event: MouseEvent<HTMLTableRowElement>,
): boolean {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return false
  }

  const target = event.target
  if (!(target instanceof Element) || !event.currentTarget.contains(target)) {
    return false
  }

  if (target.closest(INTERACTIVE_ROW_TARGET_SELECTOR) !== null) {
    return false
  }

  const selection = window.getSelection()
  if (selection !== null && selection.toString().length > 0) {
    return false
  }

  return true
}
