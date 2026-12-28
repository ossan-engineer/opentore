import Download from '@mui/icons-material/Download';
import { Button, Divider, Menu, MenuItem, Snackbar } from '@mui/material';
import { useState } from 'react';
import type { Workout } from '../../models/model';
import { type HistoryFormat, historyText } from './historyText';

export const HistoryExport = ({ workouts, label }: { workouts: Workout[]; label: string }) => {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const close = () => setAnchor(null);
  const [message, setMessage] = useState('');
  const copy = async (format: HistoryFormat) => {
    close();
    try {
      await navigator.clipboard.writeText(historyText(workouts, format));
      setMessage('コピーしました');
    } catch {
      setMessage('コピーできませんでした。ファイル保存をお試しください。');
    }
  };
  const download = (format: HistoryFormat) => {
    const type = format === 'md' ? 'text/markdown' : 'text/plain';
    const file = new Blob([historyText(workouts, format)], { type: `${type};charset=utf-8` });
    const link = document.createElement('a');
    const url = URL.createObjectURL(file);
    link.href = url;
    link.download = `opentore-history-${new Date().toISOString().slice(0, 10)}.${format}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    close();
  };

  return (
    <>
      <Button
        startIcon={<Download />}
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        onClick={(event) => setAnchor(event.currentTarget)}
      >
        {label}
      </Button>
      <Menu anchorEl={anchor} open={!!anchor} onClose={close}>
        <MenuItem onClick={() => copy('md')}>Markdown でコピー</MenuItem>
        <MenuItem onClick={() => copy('txt')}>プレーンテキストでコピー</MenuItem>
        <Divider />
        <MenuItem onClick={() => download('txt')}>ファイル保存（.txt）</MenuItem>
        <MenuItem onClick={() => download('md')}>ファイル保存（.md）</MenuItem>
      </Menu>
      <Snackbar
        open={!!message}
        message={message}
        autoHideDuration={3000}
        onClose={() => setMessage('')}
      />
    </>
  );
};
