import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Button } from '../ui/Button';
import type { PersonInput } from './client';

type CalendarColor = NonNullable<PersonInput['calendar_color']> | '';

const colors = {
  '': 'Default',
  red: 'Red',
  orange: 'Orange',
  green: 'Green',
  teal: 'Teal',
  blue: 'Blue',
  purple: 'Purple',
} satisfies Record<CalendarColor, string>;
const options = Object.keys(colors) as CalendarColor[];

export function CalendarColorField({
  value,
  onChange,
  disabled,
}: {
  value: CalendarColor;
  onChange: (value: CalendarColor) => void;
  disabled: boolean;
}) {
  const id = useId();
  const labelId = `${id}-label`;
  const listId = `${id}-options`;
  const optionRef = useRef<HTMLLIElement>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const open = !disabled && activeIndex !== null;

  useEffect(() => {
    if (open) optionRef.current?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  function choose(index: number) {
    onChange(options[index]!);
    setActiveIndex(null);
  }

  return (
    <div className="calendar-color-picker stack stack--small">
      <label id={labelId} htmlFor={id}>
        Calendar color
      </label>
      <Button
        id={id}
        className="calendar-color-picker__trigger"
        disabled={disabled}
        role="combobox"
        aria-labelledby={labelId}
        aria-describedby={`${id}-value`}
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${activeIndex}` : undefined}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          setActiveIndex(open ? null : options.indexOf(value));
        }}
        onBlur={() => setActiveIndex(null)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            setActiveIndex(
              open
                ? Math.max(0, Math.min(options.length - 1, activeIndex + step))
                : options.indexOf(value),
            );
          } else if (open && (event.key === 'Home' || event.key === 'End')) {
            event.preventDefault();
            setActiveIndex(event.key === 'Home' ? 0 : options.length - 1);
          } else if (open && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault();
            choose(activeIndex);
          } else if (open && event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            setActiveIndex(null);
          }
        }}
      >
        <span className="calendar-dot" data-color={value || undefined} aria-hidden="true" />
        <span id={`${id}-value`}>{colors[value]}</span>
        <ChevronDown className="calendar-color-picker__chevron" aria-hidden="true" size={18} />
      </Button>
      <ul id={listId} role="listbox" aria-labelledby={labelId} hidden={!open}>
        {options.map((color, index) => (
          <li
            key={color}
            ref={activeIndex === index ? optionRef : undefined}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={value === color}
            data-highlighted={activeIndex === index}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => choose(index)}
          >
            <span className="calendar-dot" data-color={color || undefined} aria-hidden="true" />
            {colors[color]}
            {value === color && (
              <Check className="calendar-color-picker__chevron" aria-hidden="true" size={18} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
