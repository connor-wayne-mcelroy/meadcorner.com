import { Avatar, Box, Link, Typography, type SxProps, type Theme } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

export interface OwnerBadgeProps {
  owner: {
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
  } | null;
  size?: 'sm' | 'md';
  sx?: SxProps<Theme>;
}

export function OwnerBadge({ owner, size = 'sm', sx }: OwnerBadgeProps) {
  const avatarSize = size === 'sm' ? 24 : 32;
  const fontSize = size === 'sm' ? 13 : 14;

  if (!owner) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ...sx }}>
        <Avatar sx={{ width: avatarSize, height: avatarSize, fontSize: fontSize - 2 }}>
          ?
        </Avatar>
        <Typography
          variant="body2"
          sx={{ fontSize, color: 'text.secondary', fontStyle: 'italic' }}
        >
          Anonymous brewer
        </Typography>
      </Box>
    );
  }

  const label = owner.displayName ?? `@${owner.username}`;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ...sx }}>
      <Avatar
        src={owner.avatarUrl ?? undefined}
        sx={{ width: avatarSize, height: avatarSize, fontSize: fontSize - 2 }}
      >
        {label.charAt(0).toUpperCase()}
      </Avatar>
      <Link
        component={RouterLink}
        to={`/u/${owner.username}`}
        underline="hover"
        sx={{ fontSize, color: 'text.primary', fontWeight: 500 }}
      >
        {label}
      </Link>
    </Box>
  );
}
