import { Preferences } from './types';

export const DEFAULT_PREFS: Preferences = {
  fontSize: 48,
  speed: 5,
  lineStyle: 'SOLID',
};

export const SPEED_MAP: Record<number, number> = {
  1: 20,
  2: 35,
  3: 50,
  4: 70,
  5: 90,
  6: 115,
  7: 140,
  8: 170,
  9: 200,
  10: 240,
};

export const STORAGE_KEYS = {
  SCRIPTS: 'teleprompter_scripts',
  PREFS: 'teleprompter_prefs',
};
