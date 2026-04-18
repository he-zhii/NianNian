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
}

export default function AdminDashboard({ scripts, onLogout, onEdit, onCreate, onDelete }: AdminProps) {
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
          <div key={script.id} className="group relative flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-zinc-900/50 hover:bg-zinc-800/50 transition-colors border border-zinc-800/50 hover:border-zinc-700">
            <div className="flex-1 min-w-0 pr-16 sm:pr-24">
              <div className="flex items-center gap-3 mb-1">
                <h3 className="font-medium text-lg truncate">{script.title || '无标题文稿'}</h3>
                <span className="px-2 py-0.5 text-xs bg-zinc-800 text-zinc-300 rounded-full border border-zinc-700 whitespace-nowrap">
                  {getUserName(script.owner_id)}
                </span>
              </div>
              <p className="text-sm text-zinc-500 truncate">
                {script.content || '空内容'}
              </p>
            </div>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
               <button
                  onClick={() => onEdit(script)}
                  className="p-2 text-zinc-400 hover:text-white bg-zinc-800 rounded-xl transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onDelete(script.id)}
                  className="p-2 text-zinc-400 hover:text-red-400 bg-zinc-800 rounded-xl transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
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
