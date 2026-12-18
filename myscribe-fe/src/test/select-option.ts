import { fireEvent, screen } from '@testing-library/react'

/**
 * Open a `@base-ui/react/select` combobox and choose an option by accessible
 * name. Base UI selects items on the `pointerDown` → `mouseUp` → `click`
 * sequence rather than a bare `click` in jsdom.
 */
export async function selectOption(
  trigger: HTMLElement,
  optionName: string | RegExp,
): Promise<void> {
  fireEvent.click(trigger)
  const option = await screen.findByRole('option', { name: optionName })
  fireEvent.pointerDown(option)
  fireEvent.mouseUp(option)
  fireEvent.click(option)
}
