export const downloadFile = (file: Blob, filename: string) => {
  const link = document.createElement('a');
  const url = URL.createObjectURL(file);
  try {
    link.href = url;
    link.download = filename;
    link.click();
  } finally {
    // ブラウザがファイルを読み始めるまで解放を遅らせる。
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
};
