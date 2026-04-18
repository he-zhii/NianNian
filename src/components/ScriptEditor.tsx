import React, { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import { Script, User } from '../types';
import { motion } from 'motion/react';

interface ScriptEditorProps {
  script?: Script | null;
  isAdmin?: boolean;
  onSave: (title: string, content: string, ownerId?: string) => void;
  onCancel: () => void;
}

export default function ScriptEditor({ script, isAdmin = false, onSave, onCancel }: ScriptEditorProps) {
  const [title, setTitle] = useState(script?.title || '');
  const [content, setContent] = useState(script?.content || '');
  const [ownerId, setOwnerId] = useState(script?.owner_id || '000');
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    if (isAdmin) {
      import('../lib/storage').then(({ storage }) => {
        storage.getUsers().then(setUsers);
      });
    }
  }, [isAdmin]);

  const handleSave = () => {
    if (!title.trim() && !content.trim()) return;
    onSave(title || '未命名文稿', content, ownerId);
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black flex flex-col"
    >
      <header className="flex justify-between items-center px-4 py-4 border-b border-zinc-800">
        <button onClick={onCancel} className="p-2 text-zinc-400 hover:text-white transition-colors">
          <X size={24} />
        </button>
        <div className="flex flex-1 justify-center items-center gap-4">
          <h2 className="text-lg font-medium">{script ? '编辑文稿' : '新建文稿'}</h2>
          {isAdmin && (
            <select
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              className="bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-white text-sm text-white max-w-[200px]"
            >
              <option value="000">000 - 未分配(仅管理员)</option>
              {users.filter(u => u.role === 'coach').map(c => (
                <option key={c.id} value={c.id}>
                  {c.id} - {c.name || '教练'}
                </option>
              ))}
            </select>
          )}
        </div>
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
