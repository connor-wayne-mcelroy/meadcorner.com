import { Alert, Button } from '@mui/material';

export function UnitsLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <Alert
      severity="warning"
      action={
        <Button color="inherit" size="small" onClick={onRetry}>
          Retry
        </Button>
      }
    >
      Couldn&apos;t load volume units. Check your connection and retry.
    </Alert>
  );
}
