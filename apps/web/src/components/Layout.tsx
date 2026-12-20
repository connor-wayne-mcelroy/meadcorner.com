import { independent } from '../config/instance';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import {
  Box,
  Toolbar,
  Divider,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Drawer,
  IconButton,
  Button,
  AppBar,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  AutoAwesome,
  Menu as MenuIcon,
  Logout as LogoutIcon,
  Launch as LaunchIcon,
  Collections as CollectionsIcon,
  Sensors as SensorsIcon,
} from '@mui/icons-material';
import { SuspenseOutlet } from './SuspenseOutlet';
import { Outlet, Link as RouterLink, useNavigate, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Icons } from './Icons';

const drawerWidth = 216;
const navigation = [
  { to: '/', icon: Icons.batch, label: 'Batches' },
  { to: '/insights', icon: Icons.insights, label: 'Insights' },
  { to: '/ingredients', icon: Icons.ingredients, label: 'Ingredients' },
  { to: '/tools', icon: Icons.tools, label: 'Tools' },
  ...(!independent ? [{ to: '/mcp', icon: AutoAwesome, label: 'AI apps (MCP)' }] : []),
  { to: '/community', icon: Icons.community, label: 'Community (Beta)' },
  { to: '/tags', icon: Icons.labels, label: 'Magic Tags' },
  { to: '/labels', icon: CollectionsIcon, label: 'Labels' },
  { to: '/affiliate-links', icon: Icons.affiliate, label: 'Supplies' },
  { to: '/hydrometers', icon: SensorsIcon, label: 'Hydrometers' },
  { to: '/account', icon: Icons.account, label: 'Settings' },
  { to: '/feedback', icon: Icons.feedback, label: 'Feedback' },
];
export function Layout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { logout } = useAuth();
  const desktop = useMediaQuery(useTheme().breakpoints.up('md'));
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const brand = (
    <Box
      component={RouterLink}
      to="/"
      onClick={close}
      sx={{ display: 'flex', alignItems: 'center', px: 2, height: 62, flexShrink: 0 }}
    >
      {import.meta.env.VITE_OFFICIAL === '1' ? <Box component="img" src="/grayscale-horizontal-cropped.svg" alt="Mead Corner" sx={{ height: 26, display: 'block', mb: 0 }} /> : <Box component="span" sx={{ fontWeight: 800, fontSize: 19, color: 'text.primary', letterSpacing: -0.6, display: 'block' }}>Batch Journal</Box>}
    </Box>
  );
  return (
    <Box sx={{ display: 'flex' }}>
      {!desktop && (
        <AppBar color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Toolbar variant="dense">
            <IconButton aria-label="Open navigation" edge="start" onClick={() => setOpen(true)}>
              <MenuIcon />
            </IconButton>
            {brand}
          </Toolbar>
        </AppBar>
      )}
      <Drawer
        variant={desktop ? 'permanent' : 'temporary'}
        open={desktop || open}
        onClose={close}
        sx={{
          width: desktop ? drawerWidth : 0,
          flexShrink: 0,
          '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box' },
        }}
      >
        {brand}
        <List component="nav" aria-label="Main" sx={{ px: 1.25, flex: 1 }}>
          {navigation.map(({ to, icon: Icon, label }) => {
            const active =
              to === '/'
                ? pathname === '/' || pathname.startsWith('/batches/')
                : pathname === to || pathname.startsWith(to + '/');
            return (
              <ListItem key={to} disablePadding component="div">
                <ListItemButton
                  component={RouterLink}
                  to={to}
                  selected={active}
                  aria-current={active ? 'page' : undefined}
                  onClick={close}
                  sx={{
                    px: 1.5,
                    py: 0.55,
                    my: 0.1,
                    borderRadius: 1,
                    color: active ? 'primary.main' : 'text.primary',
                    '& .MuiSvgIcon-root': { fontSize: 20 },
                  }}
                >
                  <ListItemIcon>
                    <Icon />
                  </ListItemIcon>
                  <ListItemText
                    primary={label}
                    slotProps={{ primary: { fontSize: 14, fontWeight: active ? 700 : 500 } }}
                  />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
        <Divider />
        <Box sx={{ display: 'grid', gap: 0.5, p: 1.5 }}>
          <Button
            href="https://x.com/i/communities/0000000000000000000"
            target="_blank"
            rel="noopener noreferrer"
            endIcon={<LaunchIcon />}
            size="small"
          >
            Mead community on X
          </Button>
          <Button
            color="inherit"
            onClick={async () => {
              await logout();
              navigate('/signin');
            }}
            startIcon={<LogoutIcon />}
          >
            Sign out
          </Button>
        </Box>
      </Drawer>
      <Box
        component="main"
        className="studio"
        sx={{ flex: 1, minWidth: 0, px: { xs: 0, md: 1.5, lg: 3 }, py: { xs: 1, md: 2 } }}
      >
        {!desktop && <Box sx={{ height: 62 }} />}
        <SuspenseOutlet>
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <Outlet />
          </LocalizationProvider>
        </SuspenseOutlet>
      </Box>
    </Box>
  );
}
