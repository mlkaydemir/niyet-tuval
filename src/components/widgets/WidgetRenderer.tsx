import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CloudSun,
  ExternalLink,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  CanvasWidget,
  ChartConfig,
  ClockConfig,
  CountdownConfig,
  CounterConfig,
  LinkConfig,
  NoteConfig,
  TodoConfig,
  WeatherConfig,
  WidgetConfig,
} from '../../types/widget';

interface WidgetRendererProps {
  widget: CanvasWidget;
  isPreview?: boolean;
  onUpdateConfig?: (nextConfig: WidgetConfig) => void;
}

function CountdownView({ config }: { config: CountdownConfig }) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const targetMs = new Date(config.targetIso).getTime();
  const diffMs = Math.max(0, targetMs - nowMs);
  const days = Math.floor(diffMs / 86_400_000);
  const hours = Math.floor((diffMs % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diffMs % 3_600_000) / 60_000);
  const seconds = Math.floor((diffMs % 60_000) / 1000);

  const progressPct = useMemo(() => {
    if (!config.showProgress) return null;
    const startMs = config.startIso
      ? new Date(config.startIso).getTime()
      : targetMs - 30 * 86_400_000;
    const total = Math.max(1, targetMs - startMs);
    const elapsed = Math.max(0, Math.min(total, nowMs - startMs));
    return Math.round((elapsed / total) * 100);
  }, [config.showProgress, config.startIso, nowMs, targetMs]);

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      <div className="grid grid-cols-4 gap-2 text-center">
        {[
          { label: 'Gün', val: days },
          { label: 'Saat', val: hours },
          { label: 'Dak', val: minutes },
          { label: 'San', val: seconds },
        ].map((unit) => (
          <div
            key={unit.label}
            className="rounded-xl bg-white/10 px-2 py-2.5 backdrop-blur-sm"
          >
            <div className="font-mono text-2xl font-bold leading-none text-white">
              {String(unit.val).padStart(2, '0')}
            </div>
            <div className="mt-1 text-[11px] font-medium uppercase tracking-wider text-white/70">
              {unit.label}
            </div>
          </div>
        ))}
      </div>

      {progressPct !== null && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-white/80">
            <span>İlerleme</span>
            <span className="font-mono font-semibold">%{progressPct}</span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-white/15"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-white transition-all duration-500"
              style={{ width: `${Math.max(4, progressPct)}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-white/70">
        <span>{config.subtitle || 'Hedef tarih'}</span>
        <span className="font-mono">
          {Number.isNaN(targetMs)
            ? config.targetIso
            : new Date(targetMs).toLocaleDateString('tr-TR')}
        </span>
      </div>
    </div>
  );
}

function TodoView({
  config,
  isPreview,
  onUpdate,
}: {
  config: TodoConfig;
  isPreview?: boolean;
  onUpdate?: (next: TodoConfig) => void;
}) {
  const [newText, setNewText] = useState('');

  const toggleItem = (id: string) => {
    if (isPreview || !onUpdate) return;
    onUpdate({
      items: config.items.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item,
      ),
    });
  };

  const removeItem = (id: string) => {
    if (isPreview || !onUpdate || config.items.length <= 1) return;
    onUpdate({ items: config.items.filter((item) => item.id !== id) });
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPreview || !onUpdate || !newText.trim()) return;
    onUpdate({
      items: [
        ...config.items,
        { id: `t-${Date.now()}`, text: newText.trim(), done: false },
      ],
    });
    setNewText('');
  };

  const completed = config.items.filter((i) => i.done).length;

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      <div className="flex items-center justify-between text-xs text-white/70">
        <span>
          {completed}/{config.items.length} tamamlandı
        </span>
      </div>
      <ul className="flex-1 space-y-1.5 overflow-y-auto pr-1">
        {config.items.map((item) => (
          <li
            key={item.id}
            className="group flex items-center justify-between gap-2 rounded-lg bg-white/10 px-2.5 py-1.5 text-sm text-white"
          >
            <button
              type="button"
              onClick={() => toggleItem(item.id)}
              disabled={isPreview}
              className="flex flex-1 items-center gap-2 text-left"
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                  item.done
                    ? 'border-white bg-white text-slate-900'
                    : 'border-white/50 bg-transparent'
                }`}
              >
                {item.done && <Check className="h-3 w-3 stroke-[3]" />}
              </span>
              <span className={item.done ? 'line-through opacity-60' : ''}>
                {item.text}
              </span>
            </button>
            {!isPreview && config.items.length > 1 && (
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                aria-label="Maddeyi sil"
                className="opacity-0 transition-opacity hover:text-rose-200 group-hover:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </li>
        ))}
      </ul>

      {!isPreview && (
        <form onSubmit={addItem} className="flex gap-1.5">
          <input
            type="text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="Yeni madde..."
            className="flex-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs text-white placeholder-white/50 outline-none focus:ring-1 focus:ring-white/50"
          />
          <button
            type="submit"
            aria-label="Madde ekle"
            className="rounded-lg bg-white/20 px-2 py-1 text-white hover:bg-white/30"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </form>
      )}
    </div>
  );
}

function NoteView({
  config,
  isPreview,
  onUpdate,
}: {
  config: NoteConfig;
  isPreview?: boolean;
  onUpdate?: (next: NoteConfig) => void;
}) {
  return (
    <textarea
      value={config.content}
      readOnly={isPreview}
      onChange={(e) => onUpdate?.({ content: e.target.value })}
      aria-label="Not içeriği"
      className="h-full w-full resize-none rounded-xl bg-white/10 p-3 text-sm leading-relaxed text-white placeholder-white/50 outline-none focus:ring-1 focus:ring-white/40"
    />
  );
}

function ClockView({ config }: { config: ClockConfig }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const timeStr = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('tr-TR', {
        timeZone: config.timezone || 'Europe/Istanbul',
        hour: '2-digit',
        minute: '2-digit',
        second: config.showSeconds === false ? undefined : '2-digit',
        hour12: config.format24h === false,
      }).format(now);
    } catch {
      return now.toLocaleTimeString('tr-TR');
    }
  }, [now, config.timezone, config.showSeconds, config.format24h]);

  const dateStr = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('tr-TR', {
        timeZone: config.timezone || 'Europe/Istanbul',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(now);
    } catch {
      return now.toLocaleDateString('tr-TR');
    }
  }, [now, config.timezone]);

  return (
    <div className="flex h-full flex-col justify-center">
      <div className="font-mono text-3xl font-bold tracking-tight text-white">
        {timeStr}
      </div>
      <div className="mt-1 text-xs font-medium text-white/75">
        {config.city} • {dateStr}
      </div>
    </div>
  );
}

function WeatherView({ config }: { config: WeatherConfig }) {
  const [weather, setWeather] = useState<{
    tempC: number;
    desc: string;
    wind: number;
    live: boolean;
  }>({
    tempC: 14,
    desc: 'Parçalı Bulutlu',
    wind: 12,
    live: false,
  });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(config.city)}&count=1&language=tr`,
        );
        if (!geoRes.ok) return;
        const geoData = await geoRes.json();
        const loc = geoData?.results?.[0];
        if (!loc) return;
        const wxRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,wind_speed_10m,weather_code`,
        );
        if (!wxRes.ok) return;
        const wxData = await wxRes.json();
        const cur = wxData?.current;
        if (!cur || cancelled) return;
        const code = Number(cur.weather_code ?? 0);
        const desc =
          code === 0
            ? 'Açık Güneşli'
            : code <= 3
              ? 'Parçalı Bulutlu'
              : code <= 67
                ? 'Yağmurlu'
                : 'Rüzgarlı / Yağışlı';
        setWeather({
          tempC: Math.round(Number(cur.temperature_2m)),
          desc,
          wind: Math.round(Number(cur.wind_speed_10m)),
          live: true,
        });
      } catch {
        // Ağ yoksa fallback değer korunur
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [config.city]);

  const tempDisplay =
    config.unit === 'F'
      ? `${Math.round((weather.tempC * 9) / 5 + 32)}°F`
      : `${weather.tempC}°C`;

  return (
    <div className="flex h-full items-center justify-between gap-3 rounded-xl bg-white/10 p-3">
      <div>
        <div className="text-3xl font-bold text-white">{tempDisplay}</div>
        <div className="mt-1 text-sm font-medium text-white/90">{weather.desc}</div>
        <div className="mt-0.5 text-xs text-white/70">
          {config.city} • Rüzgar {weather.wind} km/s
        </div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <CloudSun className="h-10 w-10 text-amber-200" />
        <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] text-white/80">
          {weather.live ? 'Canlı' : 'Tahmini'}
        </span>
      </div>
    </div>
  );
}

function LinkView({ config }: { config: LinkConfig }) {
  return (
    <div className="flex h-full flex-col gap-1.5 overflow-y-auto">
      {config.links.map((item, idx) => (
        <a
          key={`${item.url}-${idx}`}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between rounded-lg bg-white/10 px-3 py-2 text-sm font-medium text-white transition hover:bg-white/20"
        >
          <span className="truncate">{item.label}</span>
          <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-80" />
        </a>
      ))}
    </div>
  );
}

function ChartView({ config }: { config: ChartConfig }) {
  const maxVal = Math.max(1, ...config.data.map((d) => d.value));

  return (
    <div className="flex h-full items-end gap-2 rounded-xl bg-white/10 p-3">
      {config.data.map((point) => {
        const pct = Math.max(8, Math.round((point.value / maxVal) * 100));
        return (
          <div key={point.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="font-mono text-[11px] font-semibold text-white/90">
              {point.value}
              {config.unit || ''}
            </span>
            <div className="flex w-full flex-1 items-end">
              <div
                className="w-full rounded-t-md bg-white/85 transition-all duration-300"
                style={{ height: `${pct}%` }}
              />
            </div>
            <span className="truncate text-[11px] text-white/75">{point.label}</span>
          </div>
        );
      })}
    </div>
  );
}

function CounterView({
  config,
  isPreview,
  onUpdate,
}: {
  config: CounterConfig;
  isPreview?: boolean;
  onUpdate?: (next: CounterConfig) => void;
}) {
  const step = config.step ?? 1;
  const pct = config.target
    ? Math.min(100, Math.round((config.value / config.target) * 100))
    : null;

  return (
    <div className="flex h-full flex-col justify-between gap-2">
      <div className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2">
        <button
          type="button"
          disabled={isPreview}
          onClick={() => onUpdate?.({ ...config, value: Math.max(0, config.value - step) })}
          aria-label="Azalt"
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25 disabled:opacity-50"
        >
          <Minus className="h-4 w-4" />
        </button>
        <div className="text-center">
          <div className="font-mono text-2xl font-bold text-white">
            {config.value}
            {config.target ? (
              <span className="text-sm font-normal text-white/70"> / {config.target}</span>
            ) : null}
          </div>
          {config.unit && <div className="text-xs text-white/75">{config.unit}</div>}
        </div>
        <button
          type="button"
          disabled={isPreview}
          onClick={() => onUpdate?.({ ...config, value: config.value + step })}
          aria-label="Artır"
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {pct !== null && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-white transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}

export const WidgetRenderer: React.FC<WidgetRendererProps> = ({
  widget,
  isPreview,
  onUpdateConfig,
}) => {
  switch (widget.type) {
    case 'countdown':
      return <CountdownView config={widget.config as CountdownConfig} />;
    case 'todo':
      return (
        <TodoView
          config={widget.config as TodoConfig}
          isPreview={isPreview}
          onUpdate={onUpdateConfig}
        />
      );
    case 'note':
      return (
        <NoteView
          config={widget.config as NoteConfig}
          isPreview={isPreview}
          onUpdate={onUpdateConfig}
        />
      );
    case 'clock':
      return <ClockView config={widget.config as ClockConfig} />;
    case 'weather':
      return <WeatherView config={widget.config as WeatherConfig} />;
    case 'link':
      return <LinkView config={widget.config as LinkConfig} />;
    case 'chart':
      return <ChartView config={widget.config as ChartConfig} />;
    case 'counter':
      return (
        <CounterView
          config={widget.config as CounterConfig}
          isPreview={isPreview}
          onUpdate={onUpdateConfig}
        />
      );
  }
};
