import { Box, Typography } from '@mui/material';
export const Metric = ({
  label,
  value,
  unit,
}: {
  label: string;
  value: string | number;
  unit?: string;
}) => {
  return (
    <Box sx={{ minWidth: 0, flex: 1 }}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography
        className="mono"
        sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.04em', lineHeight: 1.3 }}
      >
        {value}
        <Typography
          component="span"
          sx={{ fontSize: 12, ml: 0.5, fontWeight: 500, color: 'text.secondary' }}
        >
          {unit}
        </Typography>
      </Typography>
    </Box>
  );
};
