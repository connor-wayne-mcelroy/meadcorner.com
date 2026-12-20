import { createTheme } from '@mui/material/styles';
import { studio as c } from '@meadcorner/brewing/studio';

const heading = { fontWeight: 700, letterSpacing: '-0.035em', lineHeight: 1.2 };
export const meadTheme = createTheme({
  palette: {
    primary: { main: c.primary, contrastText: c.onPrimary },
    secondary: { main: c.secondary },
    text: { primary: c.text, secondary: c.muted },
    background: { default: c.background, paper: c.surface },
    divider: c.divider,
    info: { main: c.secondary },
    success: { main: c.success },
    warning: { main: c.warning },
    error: { main: c.error },
    action: { hover: '#414E900A', selected: '#414E9010' },
  },
  typography: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif',
    h1: { ...heading, fontSize: 'clamp(2rem,4vw,3.25rem)' },
    h2: { ...heading, fontSize: 'clamp(1.65rem,3.5vw,2.4rem)' },
    h3: { ...heading, fontSize: 'clamp(1.65rem,3vw,2rem)' },
    h4: { ...heading, fontSize: 'clamp(1.6rem,3vw,2rem)' },
    h5: { ...heading, fontSize: '1.24rem', letterSpacing: '-0.02em' },
    h6: { ...heading, fontSize: '1.05rem', letterSpacing: '-0.01em' },
    button: { textTransform: 'none', fontWeight: 600 },
    body1: { fontSize: '.96rem' },
    subtitle1: { fontWeight: 600 },
  },
  shape: { borderRadius: 6 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { fontVariantNumeric: 'tabular-nums' },
        ':focus-visible': { outline: '2px solid ' + c.primary, outlineOffset: 3 },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: 38 }, outlined: { borderColor: c.outline } },
    },
    MuiButtonBase: {
      styleOverrides: {
        root: { '&.Mui-focusVisible': { outline: '2px solid ' + c.primary, outlineOffset: -2 } },
      },
    },
    MuiTextField: { defaultProps: { size: 'small' } },
    MuiFormControl: { defaultProps: { size: 'small' } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { backgroundColor: c.surface },
        notchedOutline: { borderColor: c.outline },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: { padding: '12px 10px', borderColor: c.divider },
        head: { color: c.muted, fontWeight: 600, backgroundColor: c.background },
      },
    },
    MuiListItemIcon: { styleOverrides: { root: { minWidth: 34, color: 'inherit' } } },
    MuiTab: {
      styleOverrides: {
        root: { minHeight: 44, padding: '10px 14px', textTransform: 'none', fontWeight: 600 },
      },
    },
    MuiTabs: {
      styleOverrides: { root: { minHeight: 44, borderBottom: '1px solid ' + c.divider } },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600, fontSize: '0.78rem' } } },
    MuiAccordion: {
      defaultProps: { disableGutters: true, elevation: 0, square: true },
      styleOverrides: {
        root: {
          backgroundColor: 'transparent',
          borderBottom: '1px solid ' + c.divider,
          '&:before': { display: 'none' },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 0,
          background: 'transparent',
          boxShadow: 'none',
          borderBottom: '1px solid ' + c.divider,
        },
      },
    },
    MuiCardContent: {
      styleOverrides: { root: { padding: '14px 0', '&:last-child': { paddingBottom: 14 } } },
    },
    MuiPaper: { defaultProps: { elevation: 0 } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 10 } } },
    MuiMenu: { defaultProps: { slotProps: { paper: { elevation: 5 } } } },
    MuiAlert: { styleOverrides: { root: { alignItems: 'center' } } },
  },
});
