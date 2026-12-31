import Download from '@mui/icons-material/Download';
import { Button, Menu, MenuItem, Snackbar } from '@mui/material';
import { useState } from 'react';
import type { Workout } from '../../models/model';
import { downloadFile } from '../downloadFile';
import { historyText } from './historyText';

export const HistoryExport = ({ workouts, label }: { workouts: Workout[]; label: string }) => {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const close = () => setAnchor(null);
  const [message, setMessage] = useState('');
  const copy = async () => {
    close();
    try {
      await navigator.clipboard.writeText(historyText(workouts));
      setMessage('コピーしました');
    } catch {
      setMessage('コピーできませんでした。ファイル保存をお試しください。');
    }
  };
  const download = () => {
    const file = new Blob([historyText(workouts)], { type: 'text/markdown;charset=utf-8' });
    downloadFile(file, `opentore-history-${new Date().toISOString().slice(0, 10)}.md`);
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
        <MenuItem onClick={copy}>Markdown でコピー</MenuItem>
        <MenuItem onClick={download}>ファイル保存（.md）</MenuItem>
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
