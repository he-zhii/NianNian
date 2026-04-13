import { Script, Preferences } from '../types';
import { STORAGE_KEYS, DEFAULT_PREFS } from '../constants';

export const storage = {
  getScripts: (): Script[] => {
    const data = localStorage.getItem(STORAGE_KEYS.SCRIPTS);
    return data ? JSON.parse(data) : [];
  },

  saveScripts: (scripts: Script[]) => {
    localStorage.setItem(STORAGE_KEYS.SCRIPTS, JSON.stringify(scripts));
  },

  getPrefs: (): Preferences => {
    const data = localStorage.getItem(STORAGE_KEYS.PREFS);
    return data ? JSON.parse(data) : DEFAULT_PREFS;
  },

  savePrefs: (prefs: Preferences) => {
    localStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify(prefs));
  },
};
