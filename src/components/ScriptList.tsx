import React from 'react';
import { Plus, Edit2, Trash2, FileText, LogOut, Settings } from 'lucide-react';
import { Script, User } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface ScriptListProps {
  scripts: Script[];
  currentUser?: User | null;
  onSelect: (script: Script) => void;
  onEdit: (script: Script) => void;
  onDelete: (id: string) => void;
  onCreate: () => void;
  onLogout: () => void;
  onAdminPanel?: () => void;
}

export default function ScriptList({ scripts, currentUser, onSelect, onEdit, onDelete, onCreate, onLogout, onAdminPanel }: ScriptListProps) {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <header className="flex justify-between items-center mb-12">
        <h1 className="text-4xl font-display font-bold tracking-tight">念念</h1>
        <div className="flex items-center gap-4">
          <div className="text-zinc-400 mr-2 flex items-center">
            {currentUser?.name ? `当前：${currentUser.name}` : `编号：${currentUser?.id || ''}`}
          </div>
          {currentUser?.role === 'admin' && onAdminPanel && (
            <button 
              onClick={onAdminPanel}
              className="px-3 py-2 text-sm text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-full transition-colors flex items-center gap-2"
            >
              <Settings size={16} />
              控制台
            </button>
          )}
          <button 
            onClick={onCreate}
            className="w-12 h-12 flex items-center justify-center bg-white text-black rounded-full hover:scale-105 transition-transform active:scale-95"
          >
            <Plus size={24} />
          </button>
          <button 
            onClick={onLogout}
            className="p-3 text-zinc-400 hover:text-white bg-zinc-800/50 hover:bg-zinc-800 rounded-full transition-colors"
          >
            <LogOut size={24} />
          </button>
        </div>
      </header>

      {scripts.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-20 text-center"
        >
          <div className="w-20 h-20 bg-zinc-900 rounded-3xl flex items-center justify-center mb-6 border border-white/5">
            <FileText size={32} className="text-zinc-500" />
          </div>
          <h2 className="text-xl font-medium mb-2">还没有文稿</h2>
          <p className="text-zinc-500 mb-8">点击上方按钮开始创建你的第一个提词稿</p>
          <button onClick={onCreate} className="btn-primary">
            立即创建
          </button>
        </motion.div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {scripts.map((script) => (
              <motion.div
                key={script.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="group relative bg-zinc-900/50 border border-white/5 rounded-2xl p-6 hover:bg-zinc-900 transition-colors cursor-pointer overflow-hidden"
                onClick={() => onSelect(script)}
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xl font-semibold truncate pr-20">{script.title}</h3>
                  <div className="flex gap-2 md:opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={(e) => { e.stopPropagation(); onEdit(script); }}
                      className="p-3 bg-white/5 md:bg-transparent hover:bg-white/10 rounded-xl transition-colors"
                    >
                      <Edit2 size={20} className="text-zinc-400" />
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); onDelete(script.id); }}
                      className="p-3 bg-red-500/5 md:bg-transparent hover:bg-red-500/10 rounded-xl transition-colors"
                    >
                      <Trash2 size={20} className="text-red-400" />
                    </button>
                  </div>
                </div>
                <p className="text-zinc-500 line-clamp-2 text-sm leading-relaxed">
                  {script.content}
                </p>
                <div className="mt-4 text-[10px] uppercase tracking-widest text-zinc-600 font-medium">
                  {new Date(script.updatedAt).toLocaleDateString()}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
