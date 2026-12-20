import { supportEmail } from '../../config/instance';
import { Container, Typography, Link } from '@mui/material';
export function FeedbackPage() {
  return (
    <Container maxWidth="md" sx={{ py: 2 }}>
      <Typography variant="h4" component="h1" mb={3}>
        Feedback
      </Typography>
      <Typography variant="h5" component="h2" gutterBottom>
        What would make Batch Journal better?
      </Typography>
      <Typography color="text.secondary" mb={2}>
        Send us a suggestion or tell us what went wrong. For a bug, include your device, browser and
        the steps that led to the problem.
      </Typography>
      <Link href={'mailto:' + supportEmail}>{supportEmail}</Link>
    </Container>
  );
}
