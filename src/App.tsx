/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Script, Preferences, AppState } from './types';
import { storage } from './lib/storage';
import ScriptList from './components/ScriptList';
import ScriptEditor from './components/ScriptEditor';
import Prompter from './components/Prompter';
import { AnimatePresence, motion } from 'motion/react';

export default function App() {
  const [view, setView] = useState<AppState>('LIST');
  const [scripts, setScripts] = useState<Script[]>(() => storage.getScripts());
  const [prefs, setPrefs] = useState<Preferences>(storage.getPrefs());
  const [currentScript, setCurrentScript] = useState<Script | null>(null);

  // Sync scripts to storage whenever they change
  useEffect(() => {
    storage.saveScripts(scripts);
  }, [scripts]);

  const handleCreate = () => {
    setCurrentScript(null);
    setView('EDITOR');
  };

  const handleEdit = (script: Script) => {
    setCurrentScript(script);
    setView('EDITOR');
  };

  const handleSelect = (script: Script) => {
    setCurrentScript(script);
    setView('PROMPTER');
  };

  const handleDelete = (id: string) => {
    if (window.confirm('确定要删除这个文稿吗？')) {
      setScripts(prev => prev.filter(s => s.id !== id));
    }
  };

  const handleSave = (title: string, content: string) => {
    const now = Date.now();

    if (currentScript) {
      setScripts(prev => prev.map(s => s.id === currentScript.id ? {
        ...s,
        title,
        content,
        updatedAt: now
      } : s));
    } else {
      const newScript: Script = {
        id: typeof crypto.randomUUID === 'function' 
          ? crypto.randomUUID() 
          : Math.random().toString(36).substring(2, 15),
        title,
        content,
        createdAt: now,
        updatedAt: now
      };
      setScripts(prev => [newScript, ...prev]);
    }

    setView('LIST');
    setCurrentScript(null);
  };

  const handleUpdatePrefs = (newPrefs: Preferences) => {
    setPrefs(newPrefs);
    storage.savePrefs(newPrefs);
  };

  return (
    <div className="min-h-screen bg-black text-white selection:bg-white/20">
      <AnimatePresence mode="wait">
        {view === 'LIST' && (
          <motion.div
            key="list-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full"
          >
            <ScriptList 
              scripts={scripts}
              onCreate={handleCreate}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onSelect={handleSelect}
            />
          </motion.div>
        )}

        {view === 'EDITOR' && (
          <motion.div
            key="editor-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full"
          >
            <ScriptEditor 
              script={currentScript}
              onSave={handleSave}
              onCancel={() => setView('LIST')}
            />
          </motion.div>
        )}

        {view === 'PROMPTER' && currentScript && (
          <motion.div
            key="prompter-view"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full"
          >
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
