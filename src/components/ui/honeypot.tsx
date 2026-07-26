'use client';

import { HONEYPOT_FIELD } from '@/lib/form-submission';

/**
 * A spam trap. Invisible and unreachable for people — off-screen, zero
 * opacity, excluded from the tab order and hidden from screen readers — but
 * a plain text input to a bot filling in every field it can find. The API
 * silently discards any submission that arrives with it filled.
 *
 * Deliberately not `display:none`: some bots skip hidden fields, and the
 * off-screen version catches more of them.
 */
export function HoneypotField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div aria-hidden="true" className="absolute left-[-9999px] top-0 h-0 w-0 overflow-hidden opacity-0">
      <label htmlFor={HONEYPOT_FIELD}>Leave this field empty</label>
      <input
        id={HONEYPOT_FIELD}
        name={HONEYPOT_FIELD}
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
