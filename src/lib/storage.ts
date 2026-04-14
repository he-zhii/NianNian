import { Script, Preferences } from '../types';
import { STORAGE_KEYS, DEFAULT_PREFS } from '../constants';

export const storage = {
  getScripts: (): Script[] => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SCRIPTS);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to load scripts from localStorage:', error);
      return [];
    }
  },

  saveScripts: (scripts: Script[]) => {
    try {
      localStorage.setItem(STORAGE_KEYS.SCRIPTS, JSON.stringify(scripts));
    } catch (error) {
      console.error('Failed to save scripts to localStorage:', error);
    }
  },

  getPrefs: (): Preferences => {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PREFS);
      if (!data) return DEFAULT_PREFS;
      
      const prefs = JSON.parse(data);
      
      // Migration: speed > 3 becomes 3
      if (prefs.speed > 3) {
        prefs.speed = 3;
      }
      
      // Migration: default mode if missing
      if (!prefs.mode) {
        prefs.mode = 'scroll';
      }
      
      // Migration: default theme if missing
      if (!prefs.theme) {
        prefs.theme = 'classic';
      }
      
      return prefs;
    } catch (error) {
      console.error('Failed to load preferences from localStorage:', error);
      return DEFAULT_PREFS;
    }
  },

  savePrefs: (prefs: Preferences) => {
    try {
      localStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify(prefs));
    } catch (error) {
      console.error('Failed to save preferences to localStorage:', error);
    }
  },
};
