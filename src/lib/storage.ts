import { Script, Preferences, User } from '../types';
import { DEFAULT_PREFS } from '../constants';

const getToken = () => localStorage.getItem('token');

export const storage = {
  login: async (id: string): Promise<User> => {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    if (!res.ok) throw new Error('Login failed');
    const data = await res.json();
    localStorage.setItem('token', data.token);
    return data.user;
  },

  logout: () => {
    localStorage.removeItem('token');
  },

  getScripts: async (): Promise<Script[]> => {
    const token = getToken();
    if (!token) return [];
    
    try {
      const res = await fetch('/api/scripts', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return [];
      return await res.json();
    } catch (err) {
      console.error(err);
      return [];
    }
  },

  saveScript: async (script: Script): Promise<Script | null> => {
    const token = getToken();
    if (!token) return null;
    
    try {
      const res = await fetch(`/api/scripts/${script.id}`, {
        method: 'PUT',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(script)
      });
      if (res.ok) return script;
      
      if (res.status === 404) {
        const createRes = await fetch('/api/scripts', {
          method: 'POST',
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(script)
        });
        if (createRes.ok) return script;
      }
      return null;
    } catch (err) {
      console.error(err);
      return null;
    }
  },

  deleteScript: async (id: string): Promise<boolean> => {
    const token = getToken();
    if (!token) return false;
    
    try {
      const res = await fetch(`/api/scripts/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      return res.ok;
    } catch (err) {
      console.error(err);
      return false;
    }
  },

  getPrefs: async (): Promise<Preferences> => {
    const token = getToken();
    if (!token) return DEFAULT_PREFS;
    
    try {
      const res = await fetch('/api/preferences', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return DEFAULT_PREFS;
      const data = await res.json();
      if (!data) return DEFAULT_PREFS;
      
      const prefs = { ...DEFAULT_PREFS, ...data };
      if (prefs.speed > 3) prefs.speed = 3;
      return prefs;
    } catch (error) {
      console.error(error);
      return DEFAULT_PREFS;
    }
  },

  savePrefs: async (prefs: Preferences) => {
    const token = getToken();
    if (!token) return;
    
    try {
      await fetch('/api/preferences', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(prefs)
      });
    } catch (error) {
      console.error(error);
    }
  },

  getUsers: async (): Promise<User[]> => {
    const token = getToken();
    if (!token) return [];
    
    try {
      const res = await fetch('/api/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return [];
      return await res.json();
    } catch (err) {
      console.error(err);
      return [];
    }
  }
};
