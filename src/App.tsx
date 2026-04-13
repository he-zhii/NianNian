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
  const [scripts, setScripts] = useState<Script[]>([]);
  const [prefs, setPrefs] = useState<Preferences>(storage.getPrefs());
  const [currentScript, setCurrentScript] = useState<Script | null>(null);

  // Load scripts on mount
  useEffect(() => {
    setScripts(storage.getScripts());
  }, []);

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
      const updated = scripts.filter(s => s.id !== id);
      setScripts(updated);
      storage.saveScripts(updated);
    }
  };

  const handleSave = (title: string, content: string) => {
    let updated: Script[];
    const now = Date.now();

    if (currentScript) {
      updated = scripts.map(s => s.id === currentScript.id ? {
        ...s,
        title,
        content,
        updatedAt: now
      } : s);
    } else {
      const newScript: Script = {
        id: crypto.randomUUID(),
        title,
        content,
        createdAt: now,
        updatedAt: now
      };
      updated = [newScript, ...scripts];
    }

    setScripts(updated);
    storage.saveScripts(updated);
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
