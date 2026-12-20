import { FormProvider, type UseFormReturn, type FieldValues } from 'react-hook-form';
import { Box, Typography, Container, Button, Stack } from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { findCalculator } from '../constants/calculators';
import { usePageMeta } from '../hooks/usePageMeta';
import type { ReactNode } from 'react';

interface CalculatorPageLayoutProps<T extends FieldValues> {
  title: string;
  description: string;
  formMethods: UseFormReturn<T>;
  children: ReactNode;
  headerContent?: ReactNode;
}

export function CalculatorPageLayout<T extends FieldValues>({
  title,
  description,
  formMethods,
  children,
  headerContent,
}: CalculatorPageLayoutProps<T>) {
  const { pathname } = useLocation();
  const calculator = findCalculator(pathname);
  usePageMeta({
    title: calculator?.metaTitle ?? `${title} | Batch Journal`,
    description: calculator?.metaDescription ?? description,
    path: calculator?.path,
  });

  return (
    <Container maxWidth="md">
      <Box sx={{ my: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <Button startIcon={<ArrowBack />} component={RouterLink} to="/tools" sx={{ mr: 2 }}>
            All calculators
          </Button>
        </Box>

        <Typography variant="h4" component="h1" gutterBottom>
          {title}
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          {description}
        </Typography>

        {headerContent}

        <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 3 }}>
          <FormProvider {...formMethods}>
            <Stack spacing={3}>{children}</Stack>
          </FormProvider>
        </Box>
      </Box>
    </Container>
  );
}
