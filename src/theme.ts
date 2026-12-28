import { createTheme } from '@mui/material';

function makeTheme(dark: boolean) {
  return createTheme({
    palette: {
      mode: dark ? 'dark' : 'light',
      primary: dark
        ? { main: '#a8e4c9', contrastText: '#102920' }
        : { main: '#214f44', contrastText: '#fff' },
      secondary: { main: '#d4fa81', contrastText: '#162f2b' },
      background: dark
        ? { default: '#101815', paper: '#1b2924' }
        : { default: '#f6f7f5', paper: '#fff' },
      text: dark
        ? { primary: '#f0f6f2', secondary: '#b6c8bf' }
        : { primary: '#162f2b', secondary: '#65746e' },
      divider: dark ? '#40544c' : '#e6eae5',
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
            border: dark ? '1px solid #40544c' : '1px solid #e1e7e1',
            boxShadow: 'none',
            borderRadius: 18,
          },
        },
      },
      MuiTextField: { defaultProps: { size: 'small' } },
      MuiIconButton: { styleOverrides: { root: { borderRadius: 12 } } },
    },
  });
}
export const lightTheme = makeTheme(false);
export const darkTheme = makeTheme(true);
