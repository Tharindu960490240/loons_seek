import Link from 'next/link';
import { Button, Container, Typography } from '@mui/material';

export default function NotFound() {
  return (
    <Container maxWidth="sm" sx={{ py: 12, textAlign: 'center' }}>
      <Typography variant="h1" color="primary" sx={{ fontSize: '6rem' }}>404</Typography>
      <Typography variant="h5" sx={{ mb: 3 }}>Page not found</Typography>
      <Button component={Link} href="/jobs" variant="contained">Find jobs</Button>
    </Container>
  );
}
