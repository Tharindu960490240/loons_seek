'use client';
import { useMemo, useState } from 'react';
import { Box, Collapse, IconButton, InputAdornment, Stack, TextField, Tooltip, Typography, type TextFieldProps } from '@mui/material';
import Visibility from '@mui/icons-material/VisibilityOutlined';
import VisibilityOff from '@mui/icons-material/VisibilityOffOutlined';
import CheckCircle from '@mui/icons-material/CheckCircleRounded';
import RadioButtonUnchecked from '@mui/icons-material/RadioButtonUncheckedRounded';
import KeyboardCapslock from '@mui/icons-material/KeyboardCapslockRounded';
import { checkPassword, STRENGTH_COLORS, type Strength } from '@/lib/password';
import { useI18n } from '@/lib/i18n';

type Props = Omit<TextFieldProps, 'onChange' | 'value' | 'type'> & {
  value: string;
  onChange: (value: string) => void;
  /** Show the strength meter and checklist (use for new passwords). */
  showStrength?: boolean;
  /** Name / email to warn against using inside the password. */
  context?: { email?: string; name?: string };
  onStrength?: (s: Strength) => void;
};

/** Password input with show/hide, Caps Lock warning and an optional live strength meter. */
export default function PasswordField({ value, onChange, showStrength, context, onStrength, helperText, ...rest }: Props) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const [caps, setCaps] = useState(false);
  const [focused, setFocused] = useState(false);
  const strength = useMemo(() => checkPassword(value, context), [value, context?.email, context?.name]);

  const labels = [t('pw.tooWeak'), t('pw.weak'), t('pw.fair'), t('pw.good'), t('pw.strong')];
  const color = STRENGTH_COLORS[strength.score];

  return (
    <Box>
      <TextField
        {...rest}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          onStrength?.(checkPassword(e.target.value, context));
        }}
        onKeyUp={(e) => setCaps(e.getModifierState?.('CapsLock') ?? false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        helperText={caps ? undefined : helperText}
        slotProps={{
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <Tooltip title={visible ? t('pw.hide') : t('pw.show')}>
                  <IconButton onClick={() => setVisible((v) => !v)} edge="end" aria-label={visible ? t('pw.hide') : t('pw.show')}>
                    {visible ? <VisibilityOff /> : <Visibility />}
                  </IconButton>
                </Tooltip>
              </InputAdornment>
            ),
          },
        }}
      />
      {caps && (
        <Stack direction="row" spacing={0.5} sx={{ mt: 0.75, ml: 1.5, alignItems: 'center', color: 'warning.main' }}>
          <KeyboardCapslock sx={{ fontSize: 16 }} />
          <Typography variant="caption" fontWeight={600}>{t('pw.capsLock')}</Typography>
        </Stack>
      )}

      {showStrength && (
        <Collapse in={focused || value.length > 0}>
          <Box sx={{ mt: 1.25, px: 0.5 }}>
            <Stack direction="row" spacing={0.75} aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <Box
                  key={i}
                  sx={{
                    flex: 1, height: 6, borderRadius: '12px', bgcolor: 'action.hover', overflow: 'hidden', position: 'relative',
                    '&::after': {
                      content: '""', position: 'absolute', inset: 0, borderRadius: '12px', bgcolor: color,
                      transform: `scaleX(${value && i < Math.max(1, strength.score) ? 1 : 0})`,
                      transformOrigin: 'left', transition: 'transform .3s ease, background-color .3s ease',
                    },
                  }}
                />
              ))}
            </Stack>
            <Stack direction="row" sx={{ mt: 0.75, justifyContent: 'space-between' }}>
              <Typography variant="caption" color="text.secondary">{t('pw.strength')}</Typography>
              <Typography variant="caption" fontWeight={700} sx={{ color: value ? color : 'text.disabled' }} aria-live="polite">
                {value ? labels[strength.score] : '—'}
              </Typography>
            </Stack>
            <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 1, display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 0.5 }}>
              {strength.rules.map((r) => (
                <Stack component="li" key={r.key} direction="row" spacing={0.75} sx={{ alignItems: 'center', color: r.ok ? 'success.main' : 'text.secondary', transition: 'color .2s' }}>
                  {r.ok ? <CheckCircle sx={{ fontSize: 17 }} /> : <RadioButtonUnchecked sx={{ fontSize: 17 }} />}
                  <Typography variant="caption" sx={{ fontWeight: r.ok ? 600 : 400 }}>{t(`pw.rule.${r.key}`)}</Typography>
                </Stack>
              ))}
            </Box>
          </Box>
        </Collapse>
      )}
    </Box>
  );
}
