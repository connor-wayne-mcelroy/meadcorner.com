import type { BatchHydrometerAttachment } from '@/api/hydrometers';
import { SheetModal } from '@/components/SheetModal';
import { useCalibrateAttachment } from '@/hooks/hydrometers/useHydrometers';
import { useAppTheme } from '@/theme';
import { AppText } from '@/components/ui/Typography';
import { FormField } from '@/components/ui/Fields';
import dayjs from 'dayjs';
import React, { useState } from 'react';

const MIN_SG = 0.98;
const MAX_SG = 1.2;

interface Props {
  attachment: BatchHydrometerAttachment | null;
  onClose: () => void;
}

export function CalibrateModal({ attachment, onClose }: Props) {
  const theme = useAppTheme();
  const calibrate = useCalibrateAttachment();
  const [value, setValue] = useState('');
  const latest = attachment?.latest ?? null;
  const reference = Number(value.replace(',', '.'));
  const valid = value.trim() !== '' && Number.isFinite(reference) && reference >= MIN_SG && reference <= MAX_SG;

  const close = () => {
    setValue('');
    calibrate.reset();
    onClose();
  };

  return (
    <SheetModal
      visible={attachment !== null}
      title={`Calibrate ${attachment?.hydrometer.name ?? ''}`}
      onClose={close}
      primary={{
        title: 'Calibrate',
        disabled: !valid || !latest,
        loading: calibrate.isPending,
        onPress: () =>
          attachment && latest &&
          calibrate.mutate(
            { attachmentId: attachment.id, referenceGravity: reference, at: latest.recordedAt },
            { onSuccess: close },
          ),
      }}
    >
      <AppText style={{ color: theme.colors.muted, marginBottom: 12, lineHeight: 20 }}>
        Take a reading with your manual hydrometer and enter it below. Batch Journal shifts this hydrometer’s readings for
        this batch by the difference (up to ±0.020). Raw readings are kept.
      </AppText>
      {latest && (
        <AppText style={{ color: theme.colors.text, marginBottom: 8 }}>
          Compared with its reading of {latest.specificGravityRaw.toFixed(3)} from {dayjs(latest.recordedAt).format('MMM D, h:mm A')}.
        </AppText>
      )}
      <FormField
        label="Manual hydrometer reading"
        placeholder="1.050"
        keyboardType="decimal-pad"
        value={value}
        onChangeText={setValue}
        error={value.trim() !== '' && !valid ? `Enter a gravity between ${MIN_SG.toFixed(3)} and ${MAX_SG.toFixed(3)}` : undefined}
        autoFocus
      />
      {calibrate.isError && <AppText style={{ color: theme.colors.error }}>{calibrate.error.message}</AppText>}
    </SheetModal>
  );
}
