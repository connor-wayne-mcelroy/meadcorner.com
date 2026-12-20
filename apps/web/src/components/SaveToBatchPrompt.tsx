import { Button } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { redirectQuery } from '../utils/safeRedirect';

// Stands in for a calculator's "Add to Recipe" button when the visitor can't
// save yet: signed out, or signed in with an unverified email.
export function SaveToBatchPrompt() {
  const { currentUser } = useAuth();
  const location = useLocation();

  const query = redirectQuery(location.pathname);

  if (currentUser) {
    return (
      <Button variant="contained" component={RouterLink} to={`/verify-email${query}`} sx={{ flex: 1 }}>
        Verify your email to save to a batch
      </Button>
    );
  }

  return (
    <Button variant="contained" component={RouterLink} to={`/signup${query}`} sx={{ flex: 1 }}>
      Create a free account to save schedules to your batches
    </Button>
  );
}
