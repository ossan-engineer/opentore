import { createTheme } from '@mui/material';

export const lightTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#214f44', contrastText: '#fff' },
    secondary: { main: '#d4fa81', contrastText: '#162f2b' },
    background: { default: '#f6f7f5', paper: '#fff' },
    text: { primary: '#162f2b', secondary: '#65746e' },
    divider: '#e6eae5',
  },
  shape: { borderRadius: 16 },
  typography: {
    fontFamily: 'Arial, "Hiragino Kaku Gothic ProN", "Yu Gothic", Meiryo, sans-serif',
    button: { textTransform: 'none', fontWeight: 700 },
    h4: { fontWeight: 800, letterSpacing: '-.045em' },
    h5: { fontWeight: 800, letterSpacing: '-.035em' },
    h6: { fontWeight: 800 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 12, minHeight: 44 } },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          border: '1px solid #e1e7e1',
          boxShadow: 'none',
          borderRadius: 18,
        },
      },
    },
    MuiTextField: { defaultProps: { size: 'small' } },
    MuiIconButton: { styleOverrides: { root: { borderRadius: 12 } } },
  },
});
