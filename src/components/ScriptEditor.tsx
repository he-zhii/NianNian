import React, { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import { Script } from '../types';
import { motion } from 'motion/react';

interface ScriptEditorProps {
  script?: Script | null;
  onSave: (title: string, content: string) => void;
  onCancel: () => void;
}

export default function ScriptEditor({ script, onSave, onCancel }: ScriptEditorProps) {
  const [title, setTitle] = useState(script?.title || '');
  const [content, setContent] = useState(script?.content || '');

  const handleSave = () => {
    if (!title.trim() && !content.trim()) return;
    onSave(title || '未命名文稿', content);
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black flex flex-col"
    >
      <header className="flex justify-between items-center px-4 py-4 border-bottom border-white/5">
        <button onClick={onCancel} className="p-2 text-zinc-400 hover:text-white transition-colors">
          <X size={24} />
        </button>
        <h2 className="text-lg font-medium">{script ? '编辑文稿' : '新建文稿'}</h2>
        <button 
          onClick={handleSave}
          disabled={!title.trim() && !content.trim()}
          className="flex items-center gap-2 px-4 py-2 bg-white text-black rounded-full font-medium disabled:opacity-50 transition-opacity"
        >
          <Save size={18} />
          保存
        </button>
      </header>

      <main className="flex-1 flex flex-col p-4 gap-4 overflow-hidden">
        <input
          type="text"
          placeholder="文稿标题"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="text-2xl font-bold bg-transparent border-none outline-none placeholder:text-zinc-800"
          autoFocus
        />
        <textarea
          placeholder="在此输入你的提词内容..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="flex-1 bg-transparent border-none outline-none resize-none text-lg leading-relaxed placeholder:text-zinc-800"
        />
      </main>
    </motion.div>
  );
}
