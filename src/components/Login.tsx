import React, { useState } from 'react';

interface LoginProps {
  onLogin: (id: string) => Promise<void>;
}

export default function Login({ onLogin }: LoginProps) {
  const [id, setId] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id.trim()) {
      setError('请输入账号');
      return;
    }
    try {
      await onLogin(id.trim());
    } catch (err) {
      setError('登录失败，请检查账号是否正确');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white p-4">
      <div className="w-full max-w-md p-8 bg-zinc-900 rounded-2xl shadow-xl border border-zinc-800">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">TeleZen</h1>
          <p className="text-zinc-400">提词器系统登录</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="id" className="block text-sm font-medium text-zinc-400 mb-2">
              账号ID
            </label>
            <input
              id="id"
              type="text"
              value={id}
              onChange={(e) => setId(e.target.value)}
              placeholder="例如: 000 或 001"
              className="w-full px-4 py-3 bg-black border border-zinc-700 rounded-xl focus:ring-2 focus:ring-white focus:border-transparent transition-all outline-none"
            />
          </div>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button
            type="submit"
            className="w-full py-3 px-4 bg-white text-black font-semibold rounded-xl hover:bg-zinc-200 transition-colors"
          >
            进入系统
          </button>
        </form>
      </div>
    </div>
  );
}
