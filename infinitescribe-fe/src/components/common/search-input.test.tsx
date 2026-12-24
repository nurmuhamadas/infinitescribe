import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { SearchInput } from './search-input'

describe('SearchInput', () => {
  it('renders a searchbox and calls onValueChange when typing', () => {
    const onValueChange = vi.fn()

    render(
      <SearchInput
        value=""
        onValueChange={onValueChange}
        ariaLabel="Search projects"
        placeholder="Search projects…"
      />,
    )

    const input = screen.getByRole('searchbox', { name: 'Search projects' })
    expect(input).toHaveAttribute('placeholder', 'Search projects…')
    expect(
      screen.queryByRole('button', { name: 'Clear search' }),
    ).not.toBeInTheDocument()

    fireEvent.change(input, { target: { value: 'podcast' } })
    expect(onValueChange).toHaveBeenCalledWith('podcast')
  })

  it('shows a clear button when value is non-empty and clears on click', () => {
    const onValueChange = vi.fn()

    render(
      <SearchInput
        value="podcast"
        onValueChange={onValueChange}
        ariaLabel="Search projects"
      />,
    )

    const clearButton = screen.getByRole('button', { name: 'Clear search' })
    fireEvent.click(clearButton)
    expect(onValueChange).toHaveBeenCalledWith('')
  })
})
