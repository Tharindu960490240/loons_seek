'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Autocomplete, Box, Button, Divider, InputAdornment, Paper, TextField } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PlaceOutlined from '@mui/icons-material/PlaceOutlined';
import { DISTRICTS } from '@/lib/constants';
import { useI18n } from '@/lib/i18n';

/**
 * Job search box.
 * - Desktop: one rounded bar (keywords | district | Search).
 * - Phone: a card with two clearly separated fields and a full-width button.
 */
export default function SearchBar({ initialQ = '', initialDistrict = '', onSearch, elevated = false }: {
  initialQ?: string;
  initialDistrict?: string;
  onSearch?: (q: string, district: string) => void;
  elevated?: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [q, setQ] = useState(initialQ);
  const [district, setDistrict] = useState<string | null>(initialDistrict || null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch) return onSearch(q.trim(), district ?? '');
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (district) p.set('district', district);
    router.push(`/jobs?${p}`);
  };

  // Phone: each field gets its own soft background + rounded box so they read as two inputs.
  // Desktop: fields are borderless and transparent inside the single search bar.
  const fieldSx = {
    '& .MuiInputBase-root': {
      height: { xs: 52, md: 56 },
      borderRadius: '12px',
      bgcolor: { xs: 'action.hover', md: 'transparent' },
      transition: 'background-color .15s ease, box-shadow .15s ease',
      '&.Mui-focused': { bgcolor: { xs: 'background.paper', md: 'transparent' }, boxShadow: { xs: '0 0 0 2px var(--mui-palette-primary-main)', md: 'none' } },
    },
    '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
    '& input::placeholder': { color: 'text.secondary', opacity: 1 },
  };

  return (
    <Paper
      component="form"
      onSubmit={submit}
      role="search"
      elevation={0}
      sx={{
        p: { xs: 1.25, md: 1 },
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: 'stretch',
        gap: 1,
        bgcolor: 'background.paper',
        backgroundImage: 'none', // no dark-mode elevation tint
        border: 1,
        borderColor: 'divider',
        borderRadius: { xs: '20px', md: '999px' },
        boxShadow: elevated ? '0 18px 40px -18px rgba(15,23,42,.30)' : 'none',
      }}
    >
      <TextField
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('search.keywords')}
        aria-label={t('search.keywords')}
        sx={{ ...fieldSx, flex: 2 }}
        slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon color="primary" /></InputAdornment> } }}
      />
      <Divider orientation="vertical" flexItem sx={{ display: { xs: 'none', md: 'block' }, my: 1 }} />
      <Autocomplete
        options={DISTRICTS}
        value={district}
        onChange={(_, v) => setDistrict(v)}
        sx={{ flex: 1.2 }}
        renderInput={(params) => (
          <TextField
            {...params}
            placeholder={t('search.where')}
            aria-label={t('search.where')}
            sx={fieldSx}
            slotProps={{ input: { ...params.InputProps, startAdornment: <InputAdornment position="start"><PlaceOutlined color="primary" /></InputAdornment> } }}
          />
        )}
      />
      <Box sx={{ display: 'flex' }}>
        <Button
          type="submit"
          variant="contained"
          size="large"
          startIcon={<SearchIcon sx={{ display: { md: 'none' } }} />}
          sx={{ px: 4, width: { xs: '100%', md: 'auto' }, minHeight: { xs: 50, md: 56 }, borderRadius: { xs: '12px', md: '999px' } }}
        >
          {t('search.button')}
        </Button>
      </Box>
    </Paper>
  );
}
