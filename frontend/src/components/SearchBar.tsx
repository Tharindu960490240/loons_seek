'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Autocomplete, Box, Button, Divider, InputAdornment, Paper, TextField } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PlaceOutlined from '@mui/icons-material/PlaceOutlined';
import { DISTRICTS } from '@/lib/constants';
import { useI18n } from '@/lib/i18n';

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

  const fieldSx = { '& .MuiOutlinedInput-notchedOutline': { border: 'none' }, '& .MuiInputBase-root': { height: 56 } };

  return (
    <Paper
      component="form"
      onSubmit={submit}
      elevation={elevated ? 8 : 0}
      variant={elevated ? 'elevation' : 'outlined'}
      sx={{
        p: 1, display: 'flex', flexDirection: { xs: 'column', md: 'row' }, alignItems: 'stretch', gap: 1,
        borderRadius: { xs: 4, md: 999 }, boxShadow: elevated ? '0 20px 50px -20px rgba(37,99,235,.35)' : undefined,
      }}
    >
      <TextField
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('search.keywords')}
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
            sx={fieldSx}
            slotProps={{ input: { ...params.InputProps, startAdornment: <InputAdornment position="start"><PlaceOutlined color="primary" /></InputAdornment> } }}
          />
        )}
      />
      <Box sx={{ display: 'flex' }}>
        <Button type="submit" variant="contained" size="large" sx={{ px: 4, width: { xs: '100%', md: 'auto' }, minHeight: 52 }}>
          {t('search.button')}
        </Button>
      </Box>
    </Paper>
  );
}
