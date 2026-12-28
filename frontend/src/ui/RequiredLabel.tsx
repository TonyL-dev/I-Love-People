import type { ComponentProps, ReactNode } from 'react';

export function RequiredText({ children }: { children: ReactNode }) {
  return (
    <span>
      {children}
      <span className="required-mark" aria-hidden="true" />
    </span>
  );
}

export function RequiredLabel({
  text,
  children,
  ...props
}: ComponentProps<'label'> & { text: ReactNode }) {
  return (
    <label {...props}>
      <RequiredText>{text}</RequiredText>
      {children}
    </label>
  );
}
