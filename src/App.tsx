import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Cpu,
  Layers,
  Loader2,
  LogOut,
  Mic,
  MicOff,
  Send,
  Settings,
  X,
} from 'lucide-react';
import type {
  AIResultMetadata,
  AISettings,
  AIWidgetPayload,
  CanvasWidget,
} from './types/widget';
import {
  DEFAULT_AI_SETTINGS,
  loadSessionUser,
  loadUserSettings,
  loadUserWidgets,
  saveSessionUser,
  saveUserSettings,
  saveUserWidgets,
} from './storage/persistence';
import { generateWidgetFromIntent, refineWidgetFromIntent } from './ai/intentService';
import { findNextOpenPosition } from './utils/grid';
import { LoginScreen } from './components/LoginScreen';
import { CanvasBoard } from './components/CanvasBoard';
import { PreviewModal } from './components/PreviewModal';
import { SettingsModal } from './components/SettingsModal';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function App() {
  const [user, setUser] = useState<string | null>(() => loadSessionUser());
  const [widgets, setWidgets] = useState<CanvasWidget[]>(() =>
    user ? loadUserWidgets(user) : [],
  );
  const [settings, setSettings] = useState<AISettings>(() =>
    user ? loadUserSettings(user) : { ...DEFAULT_AI_SETTINGS },
  );

  const [intentInput, setIntentInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [preview, setPreview] = useState<{
    payload: AIWidgetPayload;
    meta: AIResultMetadata;
  } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    if (!user) return;
    saveUserWidgets(user, widgets);
  }, [user, widgets]);

  useEffect(() => {
    if (!user) return;
    saveUserSettings(user, settings);
  }, [user, settings]);

  const handleLogin = (username: string) => {
    saveSessionUser(username);
    setUser(username);
    setWidgets(loadUserWidgets(username));
    setSettings(loadUserSettings(username));
    setErrorBanner(null);
    setPreview(null);
  };

  const handleLogout = () => {
    saveSessionUser(null);
    setUser(null);
    setWidgets([]);
    setPreview(null);
    setErrorBanner(null);
  };

  const submitIntent = async (textToRun: string) => {
    if (loading) return;
    setErrorBanner(null);
    setLoading(true);
    try {
      const res = await generateWidgetFromIntent(textToRun, settings);
      setPreview(res);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Kutu oluşturulurken bir hata oluştu.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitIntent(intentInput);
  };

  const handleAcceptPreview = () => {
    if (!preview) return;
    const pos = findNextOpenPosition(widgets, preview.payload.w, preview.payload.h);
    const nowIso = new Date().toISOString();
    const newWidget: CanvasWidget = {
      ...preview.payload,
      id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      x: pos.x,
      y: pos.y,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setWidgets((prev) => [...prev, newWidget]);
    setPreview(null);
    setIntentInput('');
  };

  const handleRejectPreview = () => {
    setPreview(null);
  };

  const handleRefineWidget = async (widget: CanvasWidget, instruction: string) => {
    setErrorBanner(null);
    try {
      const res = await refineWidgetFromIntent(widget, instruction, settings);
      setWidgets((prev) =>
        prev.map((w) =>
          w.id === widget.id
            ? {
                ...w,
                title: res.payload.title,
                theme: res.payload.theme,
                w: res.payload.w,
                h: res.payload.h,
                config: res.payload.config,
                updatedAt: new Date().toISOString(),
              }
            : w,
        ),
      );
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Kutu iyileştirilirken hata oluştu.',
      );
      throw err;
    }
  };

  const toggleVoiceInput = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorBanner('Tarayıcınız sesli girişi (Web Speech API) desteklemiyor. Lütfen yazarak devam edin.');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = 'tr-TR';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setIntentInput(transcript);
        }
      };
      rec.onerror = () => {
        setListening(false);
        setErrorBanner('Ses algılanamadı veya mikrofon izni verilmedi.');
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setErrorBanner('Sesli giriş başlatılamadı.');
    }
  };

  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#090d16] text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#090d16]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">NiyetTuval</h1>
              <p className="text-[11px] text-slate-400">
                Hoş geldin, <span className="font-medium text-indigo-300">{user}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              data-testid="settings-btn"
              className="flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-indigo-500/50 hover:text-white"
            >
              <Cpu className="h-3.5 w-3.5 text-indigo-400" />
              <span>
                {settings.provider === 'local'
                  ? 'Yerel AI'
                  : settings.provider === 'gemini'
                    ? 'Gemini Flash'
                    : 'OpenRouter'}
              </span>
              <Settings className="h-3.5 w-3.5 opacity-60" />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              data-testid="logout-btn"
              className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-slate-800 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              Çıkış
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-5 pb-28">
        {errorBanner && (
          <div
            role="alert"
            data-testid="error-banner"
            className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label="Hatayı kapat"
              className="rounded-lg p-1 hover:bg-rose-500/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <CanvasBoard
          widgets={widgets}
          onChangeWidgets={setWidgets}
          onRefineWidget={handleRefineWidget}
          onSelectExample={(example) => {
            setIntentInput(example);
            submitIntent(example);
          }}
        />
      </main>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800/80 bg-[#090d16]/90 px-4 py-3 backdrop-blur-xl">
        <form
          onSubmit={handleFormSubmit}
          className="mx-auto flex max-w-3xl items-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-900 p-1.5 shadow-2xl shadow-black/50 focus-within:border-indigo-500"
        >
          <button
            type="button"
            onClick={toggleVoiceInput}
            aria-label="Sesle söyle"
            title="Sesle söyle (Web Speech API)"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
              listening
                ? 'animate-pulse bg-rose-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>

          <input
            type="text"
            value={intentInput}
            onChange={(e) => setIntentInput(e.target.value)}
            data-testid="intent-input"
            placeholder="Ne istersin? Örn: Final sınavıma geri sayım koy, İstanbul hava durumu..."
            className="min-w-0 flex-1 bg-transparent px-2 text-sm text-white placeholder-slate-500 outline-none"
          />

          <button
            type="submit"
            disabled={loading}
            data-testid="intent-submit-btn"
            className="flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Üretiliyor
              </>
            ) : (
              <>
                <span>Kutu Öner</span>
                <Send className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </form>
      </div>

      {preview && (
        <PreviewModal
          payload={preview.payload}
          meta={preview.meta}
          onAccept={handleAcceptPreview}
          onReject={handleRejectPreview}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onSave={setSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
