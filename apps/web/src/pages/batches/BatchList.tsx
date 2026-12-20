import { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Link,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Stack,
  Menu,
} from '@mui/material';
import {
  KeyboardArrowDown as KeyboardArrowDownIcon,
  AutoAwesome as AutoAwesomeIcon,
  Add as AddIcon,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import dayjs from 'dayjs';
import { Icons } from '../../components/Icons';
import { Search } from '@mui/icons-material';
import type { MeadBatch } from '../../api/batches';
import { formatVolumeDisplay } from '../../utils/volumeUtils';
import { useUnits } from '../batch-details/useUnits';
import { getResizedUrl } from '../../utils/imageUtils';
import { FermentationStatusChip } from '../../components/FermentationStatusChip';

interface BatchListProps {
  batches: MeadBatch[];
  filter: string;
  onFilterChange: (value: string) => void;
  sort: 'newest' | 'oldest' | 'name-asc' | 'name-desc';
  onSortChange: (value: 'newest' | 'oldest' | 'name-asc' | 'name-desc') => void;
  onCreateNew: () => void;
  onOpenWizard: () => void;
}

export function BatchList({
  batches,
  filter,
  onFilterChange,
  sort,
  onSortChange,
  onCreateNew,
  onOpenWizard,
}: BatchListProps) {
  const { data: units } = useUnits();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const showPhotos = batches.some((batch) => batch.latestPhoto);
  const menuOpen = Boolean(anchorEl);

  const handleMenuClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleWizard = () => {
    handleMenuClose();
    onOpenWizard();
  };

  const handleCreate = () => {
    handleMenuClose();
    onCreateNew();
  };

  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} mb={3}>
        <Typography variant="h4" component="h1">
          Batches
        </Typography>
        <Box>
          <Button
            variant="contained"
            color="primary"
            onClick={handleMenuClick}
            endIcon={<KeyboardArrowDownIcon />}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            startIcon={<AddIcon />}
          >
            New batch
          </Button>
          <Menu
            anchorEl={anchorEl}
            open={menuOpen}
            onClose={handleMenuClose}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          >
            <MenuItem onClick={handleWizard} sx={{ gap: 1.5 }}>
              <AutoAwesomeIcon fontSize="small" color="primary" />
              <Stack>
                <Typography variant="body2" fontWeight={600}>
                  Beginner Wizard
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Guided setup with recipes
                </Typography>
              </Stack>
            </MenuItem>
            <MenuItem onClick={handleCreate} sx={{ gap: 1.5 }}>
              <AddIcon fontSize="small" />
              <Stack>
                <Typography variant="body2" fontWeight={600}>
                  Blank Batch
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Start from scratch
                </Typography>
              </Stack>
            </MenuItem>
          </Menu>
        </Box>
      </Stack>

      <Stack direction="row" spacing={1.5} mb={2.5}>
        <TextField
          placeholder="Search batches"
          type="search"
          value={filter}
          onChange={(e) => onFilterChange(e.target.value)}
          slotProps={{
            htmlInput: { 'aria-label': 'Search batches' },
            input: {
              startAdornment: <Search fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} />,
            },
          }}
          sx={{ flex: 1, minWidth: 0 }}
        />
        <FormControl sx={{ width: { xs: 112, sm: 176 } }}>
          <InputLabel id="batch-sort">Sort by</InputLabel>
          <Select
            labelId="batch-sort"
            label="Sort by"
            value={sort}
            onChange={(e) =>
              onSortChange(e.target.value as 'newest' | 'oldest' | 'name-asc' | 'name-desc')
            }
          >
            <MenuItem value="newest">Newest</MenuItem>
            <MenuItem value="oldest">Oldest</MenuItem>
            <MenuItem value="name-asc">Name (A-Z)</MenuItem>
            <MenuItem value="name-desc">Name (Z-A)</MenuItem>
          </Select>
        </FormControl>
      </Stack>

      <Box
        component="ul"
        sx={{ m: 0, p: 0, listStyle: 'none', borderTop: 1, borderColor: 'divider' }}
      >
        {batches.map((batch) => {
          const date = dayjs(batch.startDate);
          const age = dayjs().diff(date, 'day');
          const volume = formatVolumeDisplay(
            batch.gallons,
            units?.find((u) => u.id === batch.preferredVolumeUnitId)
          );
          return (
            <Box component="li" key={batch.id} sx={{ borderBottom: 1, borderColor: 'divider' }}>
              <Link
                component={RouterLink}
                to={'/batches/' + batch.id}
                underline="none"
                color="text.primary"
                sx={{
                  display: 'grid',
                  gridTemplateColumns: {
                    xs: 'minmax(0,1fr) auto',
                    sm: 'minmax(0,1fr) auto 115px 85px',
                  },
                  alignItems: 'center',
                  columnGap: { xs: 1, sm: 2 },
                  rowGap: 1,
                  py: 1.75,
                  '&:hover': { bgcolor: 'action.hover' },
                  '&:hover .batchTitle': { color: 'primary.main' },
                }}
              >
                <Stack
                  direction="row"
                  gap={1.5}
                  alignItems="center"
                  sx={{ minWidth: 0, gridColumn: { xs: '1/-1', sm: 'auto' } }}
                >
                  {batch.latestPhoto ? (
                    <Box
                      component="img"
                      src={getResizedUrl(batch.latestPhoto, 256)}
                      loading="lazy"
                      alt=""
                      sx={{
                        width: 56,
                        flexShrink: 0,
                        height: 56,
                        borderRadius: 1,
                        objectFit: 'cover',
                      }}
                    />
                  ) : showPhotos ? (
                    <Box
                      sx={{
                        display: { xs: 'none', sm: 'grid' },
                        width: 56,
                        flexShrink: 0,
                        placeItems: 'center',
                        color: batch.color || 'text.secondary',
                      }}
                    >
                      <Icons.batch />
                    </Box>
                  ) : null}
                  <Box minWidth={0}>
                    <Typography
                      className="batchTitle"
                      sx={{
                        fontSize: '1.05rem',
                        lineHeight: 1.3,
                        fontWeight: 650,
                        letterSpacing: '-.02em',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {batch.color && (
                        <Box
                          component="span"
                          sx={{
                            display: 'inline-block',
                            width: 9,
                            height: 9,
                            borderRadius: '50%',
                            bgcolor: batch.color,
                            mr: 1,
                          }}
                        />
                      )}
                      {batch.name}
                    </Typography>
                    {batch.description && (
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mt: 0.35, overflowWrap: 'anywhere' }}
                      >
                        {batch.description}
                      </Typography>
                    )}
                  </Box>
                </Stack>
                <Box>
                  {batch.fermentationStatus ? (
                    <FermentationStatusChip
                      status={batch.fermentationStatus}
                      fermentationCompleted={batch.fermentationCompleted}
                      size="small"
                    />
                  ) : (
                    <Typography
                      variant="body2"
                      color={batch.fermentationCompleted ? 'success.main' : 'warning.main'}
                    >
                      {batch.fermentationCompleted ? 'Complete' : 'Fermenting'}
                    </Typography>
                  )}
                </Box>
                <Box textAlign="right" sx={{ display: { xs: 'none', sm: 'block' } }}>
                  <Typography variant="body2">{date.format('MMM D, YYYY')}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {age} {age === 1 ? 'day' : 'days'}
                  </Typography>
                </Box>
                <Typography variant="body2" textAlign="right" fontWeight={600}>
                  <Box
                    component="span"
                    sx={{ display: { sm: 'none' }, fontWeight: 400, color: 'text.secondary' }}
                  >
                    {date.format('MMM D, YYYY')} · {age}d ·{' '}
                  </Box>
                  {volume}
                </Typography>
              </Link>
            </Box>
          );
        })}
      </Box>
      {!batches.length && (
        <Typography role="status" color="text.secondary" py={3}>
          No batches match your search.
        </Typography>
      )}
    </Box>
  );
}
