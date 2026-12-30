import Download from '@mui/icons-material/Download';
import OpenInNew from '@mui/icons-material/OpenInNew';
import Upload from '@mui/icons-material/Upload';
import {
  Button,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Link,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { type ChangeEvent, useRef, useState } from 'react';
import { isRestEnabled, type State } from '../../models/model';
import { readBackup as parseBackup, toBackup } from '../../models/storage';
import { downloadFile } from '../downloadFile';
import type { UpdateState } from '../types';

const repository = `https://github.com/${import.meta.env.SOURCE_REPOSITORY}`;
const revision = import.meta.env.SOURCE_REVISION;

const ExternalLink = ({ href, label }: { href: string; label: string }) => (
  <Link
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={`${label}（新しいタブで開く）`}
    sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, minHeight: 44 }}
  >
    {label}
    <OpenInNew sx={{ fontSize: 16 }} />
  </Link>
);

export const SettingsScreen = ({
  state,
  latest,
  update,
  setToast,
}: {
  state: State;
  latest: React.RefObject<State | null>;
  update: UpdateState;
  setToast: (message: string) => void;
}) => {
  const [backup, setBackup] = useState<State | null>(null);
  const restEnabled = isRestEnabled(state);
  const upload = useRef<HTMLInputElement>(null);
  const download = () => {
    const file = new Blob([JSON.stringify(toBackup(latest.current ?? state), null, 2)], {
      type: 'application/json',
    });
    downloadFile(file, `opentore-backup-${new Date().toISOString().slice(0, 10)}.json`);
    setToast('バックアップを書き出しました');
  };
  const readBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const b: unknown = JSON.parse(await file.text());
      setBackup(parseBackup(b));
    } catch {
      setToast('有効なOpenToreのバックアップではありません');
    }
  };
  return (
    <>
      {' '}
      <Stack gap={2}>
        <Card sx={{ p: 2 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            休憩タイマー
          </Typography>
          <FormControlLabel
            control={
              <Switch
                checked={restEnabled}
                onChange={(e) =>
                  update((s) => ({
                    ...s,
                    restEnabled: e.target.checked,
                    rest: e.target.checked ? s.rest : null,
                  }))
                }
              />
            }
            label="休憩タイマーを使う"
          />
          <TextField
            select
            fullWidth
            label="デフォルト休憩時間"
            value={state.restSeconds}
            disabled={!restEnabled}
            onChange={(e) => update((s) => ({ ...s, restSeconds: +e.target.value }))}
          >
            {[15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 600].map((s) => (
              <MenuItem key={s} value={s}>
                {s} 秒
              </MenuItem>
            ))}
          </TextField>
        </Card>
        <Card sx={{ p: 2 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>
            データ管理
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            記録はこの端末のIndexedDBに保存されます。端末変更やブラウザデータ削除に備え、定期的にバックアップしてください。
          </Typography>
          <Stack gap={1}>
            <Button variant="outlined" startIcon={<Download />} onClick={download}>
              バックアップを書き出す
            </Button>
            <Button
              variant="outlined"
              startIcon={<Upload />}
              onClick={() => upload.current?.click()}
            >
              バックアップを復元
            </Button>
            <input
              type="file"
              accept=".json,application/json"
              hidden
              ref={upload}
              onChange={readBackup}
            />
          </Stack>
        </Card>
        <Card sx={{ p: 2 }}>
          <Typography variant="h6" sx={{ mb: 1 }}>
            ホーム画面に追加
          </Typography>
          <Typography variant="body2" color="text.secondary">
            iPhoneのSafariでは共有メニューから「ホーム画面に追加」。Androidではブラウザのメニューからインストールできます。起動や再読み込みにはインターネット接続が必要です。
          </Typography>
        </Card>
        <Card sx={{ p: 2 }}>
          <Typography variant="h6">アプリ情報</Typography>
          <Stack alignItems="flex-start" sx={{ mt: 1 }}>
            <ExternalLink href={`${repository}/tree/${revision}`} label="ソースコード" />
            <ExternalLink
              href={`${repository}/blob/${revision}/LICENSE`}
              label="ライセンス（AGPL v3）"
            />
          </Stack>
        </Card>
      </Stack>
      <Dialog open={!!backup} onClose={() => setBackup(null)}>
        <DialogTitle>バックアップを復元しますか？</DialogTitle>
        <DialogContent>
          現在のデータを置き換えます。復元する履歴は {backup?.history.length} 件、ルーティンは{' '}
          {backup?.routines.length} 件です。
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBackup(null)}>キャンセル</Button>
          <Button
            variant="contained"
            onClick={() => {
              if (backup) {
                update(
                  () => backup,
                  () => setToast('復元しました'),
                );
                setBackup(null);
              }
            }}
          >
            復元する
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
