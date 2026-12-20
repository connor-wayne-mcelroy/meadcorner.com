import { Box, IconButton, Tooltip, Typography } from '@mui/material';
import { Favorite, FavoriteBorder } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

interface LikeButtonProps {
  liked: boolean;
  count: number;
  onToggle: (next: boolean) => void;
  disabled?: boolean;
  size?: 'small' | 'medium';
}

export function LikeButton({ liked, count, onToggle, disabled, size = 'small' }: LikeButtonProps) {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const isAuthed = Boolean(currentUser);

  const handleClick = () => {
    if (!isAuthed) {
      const redirect = encodeURIComponent(window.location.pathname + window.location.search);
      navigate(`/signin?redirect=${redirect}`);
      return;
    }
    onToggle(!liked);
  };

  const tooltip = isAuthed
    ? (liked ? 'Unlike' : 'Like this recipe')
    : 'Sign in to like';

  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
      <Tooltip title={tooltip}>
        <span>
          <IconButton
            size={size}
            onClick={handleClick}
            disabled={disabled}
            color={liked ? 'error' : 'default'}
            aria-label={liked ? 'Unlike recipe' : 'Like recipe'}
          >
            {liked ? <Favorite fontSize={size === 'small' ? 'small' : 'medium'} /> : <FavoriteBorder fontSize={size === 'small' ? 'small' : 'medium'} />}
          </IconButton>
        </span>
      </Tooltip>
      <Typography variant="body2" color="text.secondary" sx={{ minWidth: 16 }}>
        {count}
      </Typography>
    </Box>
  );
}
