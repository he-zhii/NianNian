import React, { useState, useEffect } from 'react';
import { Script, User } from '../types';
import { storage } from '../lib/storage';
import { FileText, LogOut, Plus, Edit2, Trash2 } from 'lucide-react';

interface AdminProps {
  scripts: Script[];
  onLogout: () => void;
  onEdit: (script: Script) => void;
  onCreate: (ownerId: string) => void;
  onDelete: (id: string) => void;
  onStartPrompter: (script: Script) => void;
}

export default function AdminDashboard({ scripts, onLogout, onEdit, onCreate, onDelete, onStartPrompter }: AdminProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [filterUserId, setFilterUserId] = useState<string>('ALL');

  useEffect(() => {
    storage.getUsers().then(setUsers);
  }, []);

  const coaches = users.filter(u => u.role === 'coach');
  const getUserName = (id: string) => {
    if (id === '000') return '超级管理员';
    const user = users.find(u => u.id === id);
    return user?.name ? `${user.name}` : `编号 ${id}`;
  };

  const filteredScripts = filterUserId === 'ALL' 
    ? scripts 
    : scripts.filter(s => s.owner_id === filterUserId);

  return (
    <div className="w-full max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 pt-safe">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 mb-2">
            <FileText className="w-6 h-6" />
            系统控制台 (Admin)
          </h1>
          <div className="flex items-center gap-2">
            <label className="text-sm text-zinc-400">查看指定教练:</label>
            <select
              value={filterUserId}
              onChange={(e) => setFilterUserId(e.target.value)}
              className="bg-zinc-800 border border-zinc-700 text-white text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block p-1.5"
            >
              <option value="ALL">全部文案</option>
              <option value="000">000 - 超级管理员 (未分配)</option>
              {coaches.map(coach => (
                <option key={coach.id} value={coach.id}>
                  {coach.id} - {coach.name || '未知身份'}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button 
            onClick={() => onCreate('000')}
            className="flex items-center justify-center gap-2 bg-white text-black px-4 py-2 rounded-xl font-medium hover:bg-zinc-200 transition-colors"
          >
            <Plus className="w-5 h-5" />
            新建文案
          </button>
          <button 
            onClick={onLogout}
            className="flex items-center gap-2 p-2 text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-xl transition-colors"
          >
            <LogOut className="w-5 h-5" />
            返回列表
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {filteredScripts.map(script => (
          <div
            key={script.id}
            onClick={() => onStartPrompter(script)}
            className="group relative bg-zinc-900/50 border border-white/5 rounded-2xl p-6 hover:bg-zinc-900 transition-colors cursor-pointer overflow-hidden"
          >
            <div className="flex justify-between items-start mb-2">
              <h3 className="text-xl font-semibold truncate pr-20">{script.title || '无标题文稿'}</h3>
              <div className="flex gap-2 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="px-2 py-0.5 text-xs bg-zinc-800 text-zinc-300 rounded-full border border-zinc-700 self-center">
                  {getUserName(script.owner_id)}
                </span>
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
              {script.content || '空内容'}
            </p>
            <div className="mt-4 text-[10px] uppercase tracking-widest text-zinc-600 font-medium">
              {new Date(script.updatedAt).toLocaleDateString()}
            </div>
          </div>
        ))}
        {filteredScripts.length === 0 && (
          <div className="text-center py-12 text-zinc-500">
            暂无文稿
          </div>
        )}
      </div>
    </div>
  );
}
