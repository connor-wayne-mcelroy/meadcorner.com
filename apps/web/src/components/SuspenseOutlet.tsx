import { Suspense, type ReactNode } from 'react';
import { Box, CircularProgress } from '@mui/material';

// Fallback for lazily loaded screens, placed inside each layout so the header
// or drawer stays on screen while a page's code downloads.
export function PageLoader() {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
      <CircularProgress aria-label="Loading" />
    </Box>
  );
}

export function SuspenseOutlet({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}
