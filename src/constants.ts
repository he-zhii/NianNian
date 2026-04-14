import { Preferences } from './types';

export const DEFAULT_PREFS: Preferences = {
  fontSize: 48,
  speed: 2,
  lineStyle: 'SOLID',
  mode: 'scroll',
  theme: 'classic',
};

export const SPEED_MAP: Record<number, number> = {
  1: 15,
  2: 30,
  3: 50,
};

export const STORAGE_KEYS = {
  SCRIPTS: 'teleprompter_scripts',
  PREFS: 'teleprompter_prefs',
};
