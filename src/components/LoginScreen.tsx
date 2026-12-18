import React, { useState } from 'react';
import { ArrowRight, Layers, Sparkles } from 'lucide-react';

interface LoginScreenProps {
  onLogin: (username: string) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = username.trim();
    if (cleaned.length < 2) {
      setError('Lütfen en az 2 karakterli bir kullanıcı adı girin.');
      return;
    }
    setError('');
    onLogin(cleaned);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#090d16] px-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/80 p-8 shadow-2xl shadow-indigo-950/30 backdrop-blur-xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/30">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">NiyetTuval</h1>
            <p className="text-xs text-slate-400">AI-Native Kişisel Tuval</p>
          </div>
        </div>

        <div className="mb-6 rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-4 text-xs leading-relaxed text-indigo-200">
          <div className="mb-1 flex items-center gap-1.5 font-semibold text-indigo-100">
            <Sparkles className="h-3.5 w-3.5" />
            Boş tuvalden kişisel sayfana
          </div>
          Giriş yaptığında seni bomboş bir tuval karşılar. İhtiyacını yaz veya söyle; yapay zekâ kutuyu önersin, beğenirsen sabitle.
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="username-input"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Kullanıcı Adı
            </label>
            <input
              id="username-input"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Örn: sureyya veya ahmet"
              autoFocus
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30"
            />
            {error && <p className="mt-1.5 text-xs text-rose-400">{error}</p>}
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
          >
            Tuvalime Gir
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-5 text-center text-[11px] text-slate-500">
          Her kullanıcı yalnızca kendi tuvalini görür; veriler tarayıcınızda güvenle saklanır.
        </p>
      </div>
    </div>
  );
};
