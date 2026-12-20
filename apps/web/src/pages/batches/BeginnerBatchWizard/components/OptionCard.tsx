import { Box, Paper, Typography } from '@mui/material';
import {
  RadioButtonUnchecked as RadioButtonUncheckedIcon,
  CheckCircle as CheckCircleIcon,
  Hive as HiveIcon,
  Apple as AppleIcon,
  LocalDrink as LocalDrinkIcon,
  Whatshot as WhatshotIcon,
  Straighten as StraightenIcon,
  Science as ScienceIcon,
} from '@mui/icons-material';

// Icon mapping for different presets
const iconMap: Record<string, React.ElementType> = {
  Hive: HiveIcon,
  Apple: AppleIcon,
  LocalDrink: LocalDrinkIcon,
  Whatshot: WhatshotIcon,
  Straighten: StraightenIcon,
  Science: ScienceIcon,
};

interface OptionCardProps {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  iconName?: string;
}

export function OptionCard({ title, subtitle, selected, onPress, iconName }: OptionCardProps) {
  const IconComponent = iconName ? iconMap[iconName] : null;

  return (
    <Paper
      component="button"
      onClick={onPress}
      elevation={selected ? 2 : 0}
      sx={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        p: 1.5,
        mt: 1.25,
        border: 2,
        borderColor: selected ? 'primary.main' : 'grey.200',
        borderRadius: 2,
        bgcolor: selected ? 'rgba(255, 167, 38, 0.04)' : 'background.paper',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        textAlign: 'left',
        '&:hover': {
          borderColor: selected ? 'primary.main' : 'grey.400',
          bgcolor: selected ? 'rgba(255, 167, 38, 0.08)' : 'grey.50',
        },
        '&:focus': {
          outline: 'none',
          borderColor: 'primary.main',
        },
      }}
    >
      {IconComponent && (
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: 'primary.main',
            flexShrink: 0,
          }}
        >
          <IconComponent sx={{ fontSize: 20, color: 'white' }} />
        </Box>
      )}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body1" fontWeight={700} color="text.primary">
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, lineHeight: 1.4 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {selected ? (
        <CheckCircleIcon sx={{ fontSize: 24, color: 'primary.main', flexShrink: 0 }} />
      ) : (
        <RadioButtonUncheckedIcon sx={{ fontSize: 24, color: 'grey.300', flexShrink: 0 }} />
      )}
    </Paper>
  );
}
