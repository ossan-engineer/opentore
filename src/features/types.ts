import type { State } from '../models/model';
export type UpdateState = (fn: (state: State) => State, onSaved?: () => void) => void;
export type Confirmation = { title: string; body: string; action: () => void };
