import { useEffect, useRef, useState } from 'react';

interface Props {
  label: string;
  value: number;
  max: number;
  min?: number;
  integer?: boolean;
  emptyZero?: boolean;
  placeholder?: string;
  disabled: boolean;
  onValueChange: (value: number) => void;
}

/** Editing text may be empty or contain an unfinished decimal; persisted data stays numeric. */
export default function SetNumberInput({
  label,
  value,
  max,
  min = 0,
  integer = false,
  emptyZero = false,
  placeholder,
  disabled,
  onValueChange,
}: Props) {
  const format = (n: number) => (emptyZero && n === 0 ? '' : String(n));
  const [text, setText] = useState(() => format(value));
  const lastValue = useRef(value);
  useEffect(() => {
    // Own keystrokes must not be replaced by their normalized numeric echo.
    // External changes (for example Usar sugerencia) still update the field.
    if (value !== lastValue.current) {
      lastValue.current = value;
      setText(emptyZero && value === 0 ? '' : String(value));
    }
  }, [value, emptyZero]);
  return (
    <input
      aria-label={label}
      type="text"
      role="spinbutton"
      inputMode={integer ? 'numeric' : 'decimal'}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={text === '' ? undefined : value}
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      disabled={disabled}
      placeholder={placeholder}
      value={text}
      onPointerDown={(event) => {
        if (event.pointerType === 'touch') {
          // Cancel native tap caret placement, then focus within the user gesture.
          event.preventDefault();
          event.currentTarget.focus();
          event.currentTarget.select();
        }
      }}
      onFocus={(event) => event.currentTarget.select()}
      // Text inputs support reliable selection on Safari; inputMode supplies the numeric keyboard.
      onClick={(event) => event.currentTarget.select()}
      onChange={(event) => {
        const raw = event.currentTarget.value;
        if (!(integer ? /^\d*$/ : /^\d*(?:[.,]\d*)?$/).test(raw)) return;
        const parsed = Number(raw.replace(',', '.'));
        const next = Number.isFinite(parsed)
          ? Math.min(max, Math.max(0, integer ? Math.floor(parsed) : parsed))
          : 0;
        lastValue.current = next;
        setText(raw);
        onValueChange(next);
      }}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        event.preventDefault();
        const step = integer ? 1 : 0.01;
        const next = Math.min(
          max,
          Math.max(
            min,
            Math.round((lastValue.current + (event.key === 'ArrowUp' ? step : -step)) * 100) / 100,
          ),
        );
        lastValue.current = next;
        setText(format(next));
        onValueChange(next);
      }}
      onBlur={() => setText(format(lastValue.current))}
    />
  );
}
