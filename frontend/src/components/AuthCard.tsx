'use client';
import { Box, Container, Paper, Typography } from '@mui/material';
import { Logo } from './Header';

export default function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box sx={{ py: { xs: 4, md: 8 }, background: 'radial-gradient(800px 400px at 50% 0%, rgba(37,99,235,.10), transparent 70%)' }}>
      <Container maxWidth="xs">
        <Paper variant="outlined" sx={{ p: { xs: 3, sm: 4 } }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}><Logo /></Box>
          <Typography variant="h5" align="center" sx={{ mb: 3 }}>{title}</Typography>
          {children}
        </Paper>
      </Container>
    </Box>
  );
}
