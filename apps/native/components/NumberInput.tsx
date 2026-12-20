import { FormField } from '@/components/ui/Fields';
import { decimal } from '@/utils/decimal';
import { useState } from 'react';

interface Props {
  label: string;
  disabled?: boolean;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  error?: string;
}

// Keep the user's unfinished decimal (including trailing zeros) while editing,
// but follow a form reset or a change from another control.
export function NumberInput({ label, disabled, value, onChange, error }: Props) {
  const [draft, setDraft] = useState({ value, text: value?.toString() ?? '' });
  if (!Object.is(draft.value, value)) setDraft({ value, text: value?.toString() ?? '' });
  const update = (text: string) => {
    if (!/^[+-]?\d*(?:[.,]\d*)?$/.test(text)) return;
    const n = decimal(text);
    const next = Number.isFinite(n) ? n : undefined;
    setDraft({ text, value: next });
    onChange(next);
  };
  return (
    <FormField
      label={label}
      keyboardType="numeric"
      value={draft.text}
      onChangeText={update}
      editable={!disabled}
      error={error}
    />
  );
}
