'use client';

import { useState } from 'react';
import { IconButton, ListItemIcon, ListItemText, Menu, MenuItem, type SxProps, type Theme } from '@mui/material';
import ShareIcon from '@mui/icons-material/Share';
import WhatsApp from '@mui/icons-material/WhatsApp';
import Facebook from '@mui/icons-material/Facebook';
import LinkedIn from '@mui/icons-material/LinkedIn';
import Telegram from '@mui/icons-material/Telegram';
import XIcon from '@mui/icons-material/X';
import EmailOutlined from '@mui/icons-material/EmailOutlined';
import ContentCopy from '@mui/icons-material/ContentCopy';
import MoreHoriz from '@mui/icons-material/MoreHoriz';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/components/Toast';

/** Share a link: WhatsApp, Facebook, LinkedIn, X, Telegram, email, copy link, and the phone's own share sheet. */
export function ShareButton({ title, text, sx }: { title: string; text?: string; sx?: SxProps<Theme> }) {
  const { t } = useI18n();
  const toast = useToast();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const url = () => (typeof window !== 'undefined' ? window.location.href : '');
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const message = text ? `${title} – ${text}` : title;

  const open = (href: string) => {
    window.open(href, '_blank', 'noopener,noreferrer');
    setAnchor(null);
  };

  const u = () => encodeURIComponent(url());
  const m = () => encodeURIComponent(message);

  const options = [
    { key: 'whatsapp', label: 'WhatsApp', icon: <WhatsApp sx={{ color: '#25D366' }} />, go: () => open(`https://wa.me/?text=${encodeURIComponent(`${message}\n${url()}`)}`) },
    { key: 'facebook', label: 'Facebook', icon: <Facebook sx={{ color: '#1877F2' }} />, go: () => open(`https://www.facebook.com/sharer/sharer.php?u=${u()}`) },
    { key: 'linkedin', label: 'LinkedIn', icon: <LinkedIn sx={{ color: '#0A66C2' }} />, go: () => open(`https://www.linkedin.com/sharing/share-offsite/?url=${u()}`) },
    { key: 'x', label: 'X', icon: <XIcon />, go: () => open(`https://x.com/intent/post?text=${m()}&url=${u()}`) },
    { key: 'telegram', label: 'Telegram', icon: <Telegram sx={{ color: '#229ED9' }} />, go: () => open(`https://t.me/share/url?url=${u()}&text=${m()}`) },
    {
      key: 'email', label: t('share.email'), icon: <EmailOutlined />,
      go: () => { window.location.href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${message}\n\n${url()}`)}`; setAnchor(null); },
    },
    {
      key: 'copy', label: t('share.copy'), icon: <ContentCopy />,
      go: async () => {
        setAnchor(null);
        try {
          await navigator.clipboard.writeText(url());
          toast(t('share.copied'), 'success');
        } catch {
          toast(url(), 'info');
        }
      },
    },
  ];

  const nativeShare = async () => {
    setAnchor(null);
    try {
      await navigator.share({ title, text: message, url: url() });
    } catch {
      /* user closed the share sheet */
    }
  };

  return (
    <>
      <IconButton
        aria-label={t('job.share')}
        aria-haspopup="menu"
        aria-expanded={anchor ? 'true' : undefined}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{ border: 1, borderColor: 'divider', color: 'primary.main', ...sx }}
      >
        <ShareIcon />
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { minWidth: 220, borderRadius: 3 } } }}
      >
        {options.map((o) => (
          <MenuItem key={o.key} onClick={o.go}>
            <ListItemIcon>{o.icon}</ListItemIcon>
            <ListItemText>{o.label}</ListItemText>
          </MenuItem>
        ))}
        {canNativeShare && (
          <MenuItem onClick={nativeShare}>
            <ListItemIcon><MoreHoriz /></ListItemIcon>
            <ListItemText>{t('share.more')}</ListItemText>
          </MenuItem>
        )}
      </Menu>
    </>
  );
}
