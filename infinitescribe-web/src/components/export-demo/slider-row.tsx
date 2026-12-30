import { useId } from 'react'

import { formatSplitCount, type NumericControl } from './export-demo-data'

function formatOptionValue(control: NumericControl, value: number): string {
  return `${control.step < 1 ? value.toFixed(1) : value}${control.unit}`
}

interface SliderRowProps {
  control: NumericControl
  value: number
  splits: number
  formatSplits?: (splits: number) => string
  onChange: (value: number) => void
}

export function SliderRow({
  control,
  value,
  splits,
  formatSplits = formatSplitCount,
  onChange,
}: SliderRowProps) {
  const inputId = useId()
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-foreground"
        >
          {control.label}
        </label>
        <output
          htmlFor={inputId}
          className="font-heading text-base font-semibold text-foreground tabular-nums"
        >
          {formatOptionValue(control, value)}
        </output>
      </div>
      <input
        id={inputId}
        type="range"
        min={control.min}
        max={control.max}
        step={control.step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-2 w-full accent-primary"
      />
      <div className="mt-1 flex justify-between gap-3 text-xs text-muted-foreground">
        <code className="font-mono">{control.param}</code>
        <span className="tabular-nums">{formatSplits(splits)}</span>
      </div>
    </div>
  )
}
