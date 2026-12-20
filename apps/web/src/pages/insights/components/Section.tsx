import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Box, Typography, Button, Alert, LinearProgress } from '@mui/material';

interface Props<T> {
  title: string;
  name: string;
  load: () => Promise<T>;
  children: (data: T) => ReactNode;
}

// Override the application's infinite stale time. A batch may have been
// updated on another device since the last visit to Insights.
export function Section<T>({ name, title, load, children }: Props<T>) {
  const query = useQuery({ queryKey: [name], queryFn: load, staleTime: 0 });
  return (
    <Box component="section" sx={{ minWidth: 0, mb: 3 }}>
      <Typography variant="h5" component="h2" mb={2}>
        {title}
      </Typography>
      {query.isPending && <LinearProgress aria-label={'Loading ' + title} />}
      {query.isError && (
        <Alert
          severity="error"
          action={
            <Button disabled={query.isFetching} onClick={() => void query.refetch()}>
              Retry
            </Button>
          }
        >
          {query.data === undefined
            ? 'Couldn’t load this section.'
            : 'Couldn’t refresh. Showing previous data.'}
        </Alert>
      )}
      {query.data !== undefined && children(query.data)}
    </Box>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <Typography variant="body2" color="text.secondary">
      {children}
    </Typography>
  );
}
