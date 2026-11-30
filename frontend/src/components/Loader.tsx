'use client';
import { Box, Stack, Typography, keyframes } from '@mui/material';

const spin = keyframes`to { transform: rotate(360deg); }`;
const dash = keyframes`
  0%   { stroke-dasharray: 1 150;  stroke-dashoffset: 0; }
  50%  { stroke-dasharray: 90 150; stroke-dashoffset: -35; }
  100% { stroke-dasharray: 90 150; stroke-dashoffset: -124; }
`;
const pulse = keyframes`0%,100% { transform: scale(1); opacity: 1; } 50% { transform: scale(.88); opacity: .75; }`;

/**
 * Loons Seek spinner: a gradient ring (blue → sky → teal).
 * `color="inherit"` makes it follow the text colour (use inside buttons).
 */
export function Spinner({ size = 24, color = 'brand', thickness = 4 }: { size?: number; color?: 'brand' | 'inherit'; thickness?: number }) {
  const id = `rl-grad-${size}-${color}`;
  return (
    <Box component="span" role="progressbar" aria-label="Loading" sx={{ display: 'inline-flex', width: size, height: size, animation: `${spin} 1.4s linear infinite` }}>
      <svg viewBox="0 0 50 50" width={size} height={size}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={color === 'inherit' ? 'currentColor' : '#2563EB'} />
            <stop offset=".6" stopColor={color === 'inherit' ? 'currentColor' : '#0EA5E9'} />
            <stop offset="1" stopColor={color === 'inherit' ? 'currentColor' : '#14B8A6'} />
          </linearGradient>
        </defs>
        <circle cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeOpacity={color === 'inherit' ? 0.25 : 0.08} strokeWidth={thickness} />
        <Box
          component="circle"
          cx="25" cy="25" r="20" fill="none"
          stroke={`url(#${id})`} strokeWidth={thickness} strokeLinecap="round"
          sx={{ animation: `${dash} 1.4s ease-in-out infinite` }}
        />
      </svg>
    </Box>
  );
}

/** Centered branded loader with the logo mark in the middle, for pages and sections. */
export default function Loader({ label, minHeight = 280 }: { label?: string; minHeight?: number | string }) {
  return (
    <Stack sx={{ minHeight, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
      <Box sx={{ position: 'relative', width: 64, height: 64, display: 'grid', placeItems: 'center' }}>
        <Box sx={{ position: 'absolute', inset: 0 }}><Spinner size={64} thickness={3.5} /></Box>
        <Box
          sx={{
            width: 34, height: 34, borderRadius: '10px', display: 'grid', placeItems: 'center', color: '#fff', fontWeight: 900, fontSize: 18,
            background: 'linear-gradient(135deg, #2563EB 0%, #0EA5E9 60%, #14B8A6 100%)', animation: `${pulse} 1.4s ease-in-out infinite`,
          }}
        >
          R
        </Box>
      </Box>
      {label && <Typography variant="body2" color="text.secondary" fontWeight={500}>{label}</Typography>}
    </Stack>
  );
}
