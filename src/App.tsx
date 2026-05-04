import React, { useState, useEffect } from 'react';
import { Script, Preferences, AppState, User } from './types';
import { storage } from './lib/storage';
import ScriptList from './components/ScriptList';
import ScriptEditor from './components/ScriptEditor';
import Prompter from './components/Prompter';
import Login from './components/Login';
import AdminDashboard from './components/AdminDashboard';
import { AnimatePresence, motion } from 'motion/react';
import { DEFAULT_PREFS } from './constants';

export default function App() {
  const [view, setView] = useState<AppState>('LOGIN');
  const [scripts, setScripts] = useState<Script[]>([]);
  const [prefs, setPrefs] = useState<Preferences>(DEFAULT_PREFS);
  const [currentScript, setCurrentScript] = useState<Script | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  
  // Loading states
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
       try {
         const payload = JSON.parse(atob(token.split('.')[1]));
         const user: User = { id: payload.id, name: payload.name, role: payload.role };
         handleSuccessfulLogin(user);
       } catch (e) {
         setIsLoading(false);
         setView('LOGIN');
       }
    } else {
      setIsLoading(false);
      setView('LOGIN');
    }
  }, []);

  const handleSuccessfulLogin = async (user: User) => {
    setCurrentUser(user);
    try {
      const [fetchedScripts, fetchedPrefs] = await Promise.all([
        storage.getScripts(),
        storage.getPrefs()
      ]);
      setScripts(fetchedScripts);
      setPrefs(fetchedPrefs);
    } catch (e) {
      console.error(e);
    }
    setView('LIST');
    setIsLoading(false);
  };

  const handleLogin = async (id: string) => {
    setIsLoading(true);
    try {
      const user = await storage.login(id);
      await handleSuccessfulLogin(user);
    } catch (error) {
      setIsLoading(false);
      throw error;
    }
  };

  const handleLogout = () => {
    storage.logout();
    setCurrentUser(null);
    setScripts([]);
    setView('LOGIN');
  };

  const handleCreate = (ownerId?: string) => {
    setCurrentScript(null);
    setView('EDITOR');
    
    if (ownerId && currentUser?.role === 'admin') {
      setCurrentScript({
         id: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15),
         title: '',
         content: '',
         owner_id: ownerId,
         createdAt: Date.now(),
         updatedAt: Date.now()
      });
    }
  };

  const handleEdit = (script: Script) => {
    setCurrentScript(script);
    setView('EDITOR');
  };

  const handleSelect = (script: Script) => {
    setCurrentScript(script);
    setView('PROMPTER');
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('确定要删除这个文稿吗？')) {
      const success = await storage.deleteScript(id);
      if (success) {
        setScripts(prev => prev.filter(s => s.id !== id));
      }
    }
  };

  const handleAdminPanel = () => {
    setView('ADMIN');
  };

  const handleExitAdmin = () => {
    setView('LIST');
  };

  const handleSave = async (title: string, content: string, ownerId?: string) => {
    const now = Date.now();
    let scriptToSave: Script;

    if (currentScript?.id !== undefined) {
      scriptToSave = {
        ...currentScript,
        title,
        content,
        // if admin selected a new owner from the dropdown, update it
        owner_id: ownerId !== undefined ? ownerId : currentScript.owner_id,
        updatedAt: now,
      };
    } else {
      scriptToSave = {
        id: typeof crypto.randomUUID === 'function' 
          ? crypto.randomUUID() 
          : Math.random().toString(36).substring(2, 15),
        title,
        content,
        owner_id: ownerId !== undefined ? ownerId : (currentUser?.id || '000'),
        createdAt: now,
        updatedAt: now
      };
    }

    const saved = await storage.saveScript(scriptToSave);
    if (saved) {
      setScripts(prev => {
        const existingIndex = prev.findIndex(s => s.id === saved.id);
        if (existingIndex >= 0) {
          const newScripts = [...prev];
          newScripts[existingIndex] = saved;
          return newScripts;
        } else {
          return [saved, ...prev];
        }
      });
    }

    setView('LIST');
    setCurrentScript(null);
  };

  const handleUpdatePrefs = (newPrefs: Preferences) => {
    setPrefs(newPrefs);
    storage.savePrefs(newPrefs);
  };

  const handleCancelEditor = () => {
    setView('LIST');
    setCurrentScript(null);
  };

  if (isLoading) {
    return <div className="min-h-screen bg-black text-white flex justify-center items-center">加载中...</div>;
  }

  return (
    <div className="min-h-screen bg-black text-white selection:bg-white/20">
      <AnimatePresence mode="wait">
        {view === 'LOGIN' && (
          <motion.div key="login-view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full">
            <Login onLogin={handleLogin} />
          </motion.div>
        )}

        {view === 'ADMIN' && (
          <motion.div key="admin-view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full">
            <AdminDashboard 
              scripts={scripts} 
              onLogout={handleExitAdmin} 
              onEdit={handleEdit} 
              onCreate={handleCreate} 
              onDelete={handleDelete} 
              onStartPrompter={handleSelect}
            />
          </motion.div>
        )}

        {view === 'LIST' && (
          <motion.div key="list-view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full">
            <ScriptList 
              scripts={scripts}
              currentUser={currentUser}
              onCreate={() => handleCreate()}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onSelect={handleSelect}
              onLogout={handleLogout}
              onAdminPanel={handleAdminPanel}
            />
          </motion.div>
        )}

        {view === 'EDITOR' && (
          <motion.div key="editor-view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full">
            <ScriptEditor 
              script={currentScript}
              isAdmin={currentUser?.role === 'admin'}
              onSave={handleSave}
              onCancel={handleCancelEditor}
            />
          </motion.div>
        )}

        {view === 'PROMPTER' && currentScript && (
          <motion.div key="prompter-view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full">
            <Prompter 
              script={currentScript}
              prefs={prefs}
              onUpdatePrefs={handleUpdatePrefs}
              onExit={() => setView('LIST')}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
