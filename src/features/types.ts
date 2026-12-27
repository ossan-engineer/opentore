import type { ReactNode } from 'react';
import type { State } from '../models/model';
export type UpdateState = (fn: (state: State) => State, onSaved?: () => void) => void;
export type Confirmation = {
  title: string;
  body: ReactNode;
  cancelLabel?: string;
  actionLabel?: string;
  action: () => void;
};
