'use client';
import { Box, Checkbox, FormControlLabel, FormHelperText, Link as MuiLink, Typography } from '@mui/material';
import { useI18n } from '@/lib/i18n';

/** "I agree to the {terms} and {privacy}" with both placeholders as links. Word order differs per language, so split on the tokens. */
function AgreeText() {
  const { t } = useI18n();
  // Links open in a new tab so the half-filled form is not lost. Clicking them must not tick the box.
  const link = (href: string, label: string) => (
    <MuiLink key={href} href={href} target="_blank" rel="noopener" fontWeight={600} onClick={(e) => e.stopPropagation()}>{label}</MuiLink>
  );
  return (
    <>
      {t('auth.agree').split(/(\{terms\}|\{privacy\})/).map((part, i) =>
        part === '{terms}' ? link('/terms', t('legal.terms')) : part === '{privacy}' ? link('/privacy', t('legal.privacy')) : <span key={i}>{part}</span>,
      )}
    </>
  );
}

/** Required consent to the Terms of Use and Privacy Policy, used on every sign-up form. */
export default function ConsentCheckbox({ checked, onChange, error }: { checked: boolean; onChange: (v: boolean) => void; error: boolean }) {
  const { t } = useI18n();
  return (
    <Box>
      <FormControlLabel
        sx={{ alignItems: 'flex-start', mx: 0, gap: 0.5 }}
        control={
          <Checkbox
            checked={checked}
            onChange={(e) => onChange(e.target.checked)}
            sx={{ p: 0.75, mt: -0.5, ml: -0.75, ...(error && { color: 'error.main' }) }}
            slotProps={{ input: { 'aria-describedby': error ? 'agree-error' : undefined } }}
          />
        }
        label={<Typography variant="body2" sx={{ lineHeight: 1.6 }}><AgreeText /></Typography>}
      />
      {error && <FormHelperText id="agree-error" error sx={{ ml: 4 }}>{t('auth.agreeRequired')}</FormHelperText>}
    </Box>
  );
}
