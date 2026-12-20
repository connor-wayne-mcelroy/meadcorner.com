import {
  Container,
  Alert,
  Typography,
  Box,
  Button,
  Grid,
  IconButton,
  Tooltip,
  TextField,
} from '@mui/material';
import {
  Add as AddIcon,
  Download as DownloadIcon,
} from '@mui/icons-material';
import { useState } from 'react';
import { useTags } from './useTags';
import { downloadTagsPDF } from '../../api/tags';
import type { TagWithBatch } from '../../schemas/tags';
import { TagCard } from './TagCard';
import { useCreateTag } from './useCreateTag';

export function MagicTags() {
  const { data: tags, error, isLoading, refetch } = useTags({});
  const [selectedPart, setSelectedPart] = useState(1);
  const pdfParts = Math.ceil((tags?.length ?? 0) / 200);
  const pdfPart = Math.min(selectedPart, pdfParts);
  const [searchTerm, setSearchTerm] = useState('');
  const createTagMutation = useCreateTag();
  const [actionError, setActionError] = useState<string | null>(null);

  const showActionError = (error: unknown, fallback: string) => {
    setActionError(error instanceof Error && error.message ? error.message : fallback);
  };

  const handleCreateTag = () => {
    setActionError(null);
    createTagMutation.mutate(undefined, {
      onError: (error) => {
        console.error('Failed to create tag:', error);
        showActionError(error, 'Failed to create tag. Please try again.');
      }
    });
  };

  const handleDownloadPDF = async () => {
    setActionError(null);
    try {
      const blob = await downloadTagsPDF(pdfParts > 1 ? pdfPart : undefined);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `mead-corner-labels-${pdfPart}-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download PDF:', error);
      showActionError(error, 'Failed to download tags PDF. Please try again.');
    }
  };

  const filteredTags = tags?.filter((tag: TagWithBatch) => {
    if (!searchTerm.trim()) return true;
    const search = searchTerm.toLowerCase();
    return (
      tag.token.toLowerCase().includes(search) ||
      tag.batch?.name.toLowerCase().includes(search) ||
      tag.recipientName?.toLowerCase().includes(search)
    );
  }) || [];

  if (error) {
    return (
      <Container maxWidth="lg">
        <Alert severity="error" sx={{ mt: 2 }}>
          {error instanceof Error ? error.message : 'An error occurred'}
        </Alert>
      </Container>
    );
  }

  if (isLoading) {
    return (
      <Container maxWidth="lg">
        <Alert severity="info" sx={{ mt: 2 }}>
          Loading tags...
        </Alert>
      </Container>
    );
  }


  return (
    <Container maxWidth="lg" sx={{ py: 2 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Magic Tags
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {pdfParts > 1 && (
            <TextField select size="small" label="PDF" value={pdfPart}
              onChange={event => setSelectedPart(Number(event.target.value))}
              slotProps={{ select: { native: true } }}>
              {Array.from({ length: pdfParts }, (_, i) => (
                <option key={i} value={i + 1}>{i + 1} of {pdfParts}</option>
              ))}
            </TextField>
          )}
          <Tooltip title="Download PDF">
            <IconButton onClick={handleDownloadPDF}>
              <DownloadIcon />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleCreateTag}
            disabled={createTagMutation.isPending}
          >
            {createTagMutation.isPending ? 'Creating...' : 'Add Tag'}
          </Button>
        </Box>
      </Box>

      {actionError && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setActionError(null)}>
          {actionError}
        </Alert>
      )}

      <Box sx={{ mb: 3 }}>
        <TextField
          fullWidth
          placeholder="Search by tag code, batch name, or recipient..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          size="small"
          sx={{
            '& .MuiOutlinedInput-root': {
              backgroundColor: '#ffffff',
              boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
              '&:hover': {
                boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
              },
              '&.Mui-focused': {
                boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
              },
            },
          }}
        />
      </Box>

      <Grid container spacing={2}>
        {filteredTags.map((tag: TagWithBatch) => (
          <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={tag.id}>
            <TagCard
              tag={tag}
              onRefetch={refetch}
            />
          </Grid>
        ))}
      </Grid>

    </Container>
  );
}


