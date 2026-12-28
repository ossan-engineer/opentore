// 数字の初回入力は既存値を置き換える。削除は末尾から1文字ずつ。
export function keypadInput(value: string, key: string, replace: boolean) {
  if (key === '削除') return value.slice(0, -1);
  const base = replace ? '' : value;
  if (key === '.') return base.includes('.') ? base : `${base || '0'}.`;
  return base === '0' ? key : base + key;
}
