import React, { useState } from 'react';
import { KeyRound, ShieldAlert, X } from 'lucide-react';
import type { AISettings, LLMProvider } from '../types/widget';

interface SettingsModalProps {
  settings: AISettings;
  onSave: (next: AISettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onSave,
  onClose,
}) => {
  const [draft, setDraft] = useState<AISettings>({ ...settings });

  const handleProviderChange = (provider: LLMProvider) => {
    const defaultModel =
      provider === 'gemini'
        ? 'gemini-2.0-flash'
        : provider === 'openrouter'
          ? 'qwen/qwen-2.5-72b-instruct:free'
          : 'niyettuval-local-nlu-v1';
    setDraft({ ...draft, provider, model: defaultModel });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-indigo-400" />
            <h2 className="text-base font-bold text-white">Yapay Zekâ Ayarları</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Ayarları kapat"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              AI Sağlayıcısı
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'local' as const, label: 'Yerel AI' },
                { id: 'gemini' as const, label: 'Gemini' },
                { id: 'openrouter' as const, label: 'OpenRouter' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleProviderChange(opt.id)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    draft.provider === opt.id
                      ? 'border-indigo-500 bg-indigo-600/20 text-white'
                      : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {draft.provider === 'gemini' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Gemini API Anahtarı
              </label>
              <input
                type="password"
                value={draft.geminiApiKey}
                onChange={(e) => setDraft({ ...draft, geminiApiKey: e.target.value })}
                placeholder="AIza..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>
          )}

          {draft.provider === 'openrouter' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                OpenRouter API Anahtarı
              </label>
              <input
                type="password"
                value={draft.openrouterApiKey}
                onChange={(e) => setDraft({ ...draft, openrouterApiKey: e.target.value })}
                placeholder="sk-or-..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>
          )}

          {draft.provider !== 'local' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Model (temperature: 0 sabit)
              </label>
              <input
                type="text"
                value={draft.model}
                onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white outline-none focus:border-indigo-500"
              />
            </div>
          )}

          <div className="flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-[11px] text-amber-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              API anahtarınız yalnızca bu tarayıcının <code className="font-mono">localStorage</code> alanında tutulur; asla sunucuya veya GitHub reposuna gönderilmez.
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
            >
              İptal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
