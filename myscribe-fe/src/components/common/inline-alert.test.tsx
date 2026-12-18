import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { InlineAlert } from './inline-alert'

describe('InlineAlert', () => {
  it('renders title and description inside an alert role', () => {
    render(
      <InlineAlert
        variant="destructive"
        title="Action failed"
        description="Something went wrong."
      />,
    )

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Action failed')
    expect(alert).toHaveTextContent('Something went wrong.')
  })

  it('renders warning styling and an optional trailing action', () => {
    const onRetry = vi.fn()

    render(
      <InlineAlert
        variant="warning"
        title="Setup incomplete"
        description="Install ffmpeg first."
        action={
          <button type="button" onClick={onRetry}>
            Retry
          </button>
        }
      />,
    )

    expect(screen.getByRole('alert')).toHaveClass('border-amber-500/40')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
