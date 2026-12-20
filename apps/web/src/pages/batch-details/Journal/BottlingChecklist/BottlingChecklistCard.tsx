import { useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Chip,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';
import {
  CheckCircleOutline,
  ExpandMore,
  HelpOutline,
  WarningAmber,
} from '@mui/icons-material';
import { summarizeChecklist, type ChecklistItem, type ChecklistStatus, type ChecklistSummaryTone } from '../../../../utils/bottlingChecklist';

const STATUS_ICON: Record<ChecklistStatus, React.ReactNode> = {
  ok: <CheckCircleOutline color="success" titleAccess="Looks good" />,
  warning: <WarningAmber color="warning" titleAccess="Worth checking" />,
  unknown: <HelpOutline color="disabled" titleAccess="Not enough data" />,
};

const SUMMARY_COLOR: Record<ChecklistSummaryTone, 'warning' | 'default' | 'success'> = {
  warning: 'warning',
  neutral: 'default',
  ok: 'success',
};

interface BottlingChecklistCardProps {
  items: ChecklistItem[];
  defaultExpanded?: boolean;
}

export function BottlingChecklistCard({ items, defaultExpanded = false }: BottlingChecklistCardProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const summary = summarizeChecklist(items);

  return (
    <Accordion
      variant="outlined"
      expanded={expanded}
      onChange={(_, next) => setExpanded(next)}
      disableGutters
      sx={{ mb: 3, borderRadius: 1, '&:before': { display: 'none' } }}
    >
      <AccordionSummary expandIcon={<ExpandMore />} aria-controls="bottling-checklist-content" id="bottling-checklist-header">
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            Before you bottle
          </Typography>
          <Chip size="small" color={SUMMARY_COLOR[summary.tone]} variant="outlined" label={summary.label} />
        </Box>
      </AccordionSummary>
      <AccordionDetails sx={{ pt: 0 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Based on the readings and additions in your journal.
        </Typography>
        <List dense disablePadding>
          {items.map((item) => (
            <ListItem key={item.id} alignItems="flex-start" disableGutters>
              <ListItemIcon sx={{ minWidth: 36, mt: 0.5 }}>{STATUS_ICON[item.status]}</ListItemIcon>
              <ListItemText
                primary={item.title}
                secondary={item.detail}
                slotProps={{ primary: { sx: { fontWeight: 500 } } }}
              />
            </ListItem>
          ))}
        </List>
      </AccordionDetails>
    </Accordion>
  );
}
