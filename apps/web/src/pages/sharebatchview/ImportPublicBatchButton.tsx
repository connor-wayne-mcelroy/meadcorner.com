import { Button } from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import { useRef, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useImportPublicBatch } from './useImportPublicBatch';

interface ImportPublicBatchButtonProps {
  publicBatchId: string;
}

export function ImportPublicBatchButton({ publicBatchId }: ImportPublicBatchButtonProps) {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const importMutation = useImportPublicBatch(publicBatchId);
  const [hasClicked, setHasClicked] = useState(false);
  const lockRef = useRef(false);

  const handleClick = () => {
    if (!currentUser) {
      const redirect = encodeURIComponent(location.pathname + location.search);
      navigate(`/signin?redirect=${redirect}`);
      return;
    }
    if (lockRef.current || importMutation.isPending) return;
    lockRef.current = true;
    setHasClicked(true);
    importMutation.mutate(undefined, {
      onSuccess: (newBatch) => {
        navigate(`/batches/${newBatch.id}`);
      },
      onError: () => {
        // unlock so user can retry
        lockRef.current = false;
        setHasClicked(false);
      },
    });
  };

  const disabled = importMutation.isPending || lockRef.current;
  const label = importMutation.isPending || hasClicked ? 'Importing…' : 'Import to My Batches';

  return (
    <Button variant="contained" size="medium" onClick={handleClick} disabled={disabled}>
      {label}
    </Button>
  );
}

