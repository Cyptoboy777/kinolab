import { useMemo, useState } from 'react';
import {
  Download,
  Film,
  Play,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { GeneratedVideoRecord, GenerationMode } from '../types';

interface HistoryGalleryProps {
  records: GeneratedVideoRecord[];
  activeVideoId: string | null;
  layout: 'compact' | 'full';
  onSelect: (record: GeneratedVideoRecord) => void;
  onReuseSettings: (record: GeneratedVideoRecord) => void;
  onDownload: (record: GeneratedVideoRecord) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onViewAll?: () => void;
}

function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function HistoryGallery({
  records,
  activeVideoId,
  layout,
  onSelect,
  onReuseSettings,
  onDownload,
  onDelete,
  onClearAll,
  onViewAll,
}: HistoryGalleryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<'all' | GenerationMode>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((item) => {
      if (modeFilter !== 'all' && item.mode !== modeFilter) return false;
      if (!q) return true;
      return (
        item.prompt.toLowerCase().includes(q) ||
        String(item.seed).includes(q) ||
        item.aspectRatio.includes(q)
      );
    });
  }, [records, searchQuery, modeFilter]);

  const visibleRecords =
    layout === 'compact' ? records.slice(0, 6) : filteredRecords;

  return (
    <section aria-label="Generation history" className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h2 className="font-display text-base sm:text-lg font-semibold text-zinc-100">
            {layout === 'compact' ? 'Recent generations' : 'Local history gallery'}
          </h2>
          <span className="font-mono text-xs text-zinc-500 tabular-nums">
            {records.length} {records.length === 1 ? 'clip' : 'clips'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {layout === 'compact' && records.length > 0 && onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              Open full gallery
            </button>
          )}

          {layout === 'full' && records.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-zinc-400">Clear all?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="rounded-lg bg-rose-500/20 border border-rose-500/40 px-2.5 py-1.5 font-medium text-rose-200 hover:bg-rose-500/30 transition-colors cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="text-zinc-400 hover:text-zinc-200 px-1.5 py-1 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="text-xs font-medium text-zinc-400 hover:text-rose-300 transition-colors cursor-pointer"
              >
                Clear history
              </button>
            )
          )}
        </div>
      </div>

      {/* Filter & Search Bar in Full Mode */}
      {layout === 'full' && records.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search prompts, seeds, or aspect ratios..."
              className="min-h-[44px] w-full rounded-xl border border-white/[0.08] bg-[#18181B]/80 pl-10 pr-4 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-violet-400/60 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
          </div>

          <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#18181B]/80 p-1 self-start">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 't2v', label: 'Text to Video' },
                { id: 'i2v', label: 'Image to Video' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setModeFilter(tab.id)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  modeFilter === tab.id
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {records.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.07] bg-[#18181B]/45 px-6 py-10 text-center">
          <Film className="mx-auto mb-3 h-6 w-6 text-zinc-500" aria-hidden="true" />
          <p className="text-sm font-medium text-zinc-300">No saved videos yet</p>
          <p className="mt-1 text-xs text-zinc-500 max-w-sm mx-auto">
            Every clip you generate is stored locally in your browser so you can replay, reuse prompts, or download MP4s anytime.
          </p>
        </div>
      ) : visibleRecords.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.07] bg-[#18181B]/45 px-6 py-10 text-center">
          <p className="text-sm font-medium text-zinc-300">No matching clips</p>
          <p className="mt-1 text-xs text-zinc-500">
            Try clearing your search filter to see all saved generations.
          </p>
        </div>
      ) : (
        <div
          className={
            layout === 'compact'
              ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5'
              : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
          }
        >
          {visibleRecords.map((item) => {
            const isSelected = item.id === activeVideoId;
            return (
              <article
                key={item.id}
                className={`group flex flex-col overflow-hidden rounded-2xl border transition-colors ${
                  isSelected
                    ? 'border-violet-400/60 bg-[#18181B]'
                    : 'border-white/[0.08] bg-[#18181B]/75 hover:border-white/[0.16]'
                }`}
              >
                {/* Clickable Poster Frame */}
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  aria-label={`Play clip: ${item.prompt}`}
                  className="relative aspect-video w-full overflow-hidden bg-[#09090B] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-cyan-400"
                >
                  {item.posterUrl ? (
                    <img
                      src={item.posterUrl}
                      alt={item.prompt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-950/60 to-zinc-900">
                      <Film className="h-7 w-7 text-zinc-500" aria-hidden="true" />
                    </div>
                  )}

                  {/* Scrim + Bottom Info */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white backdrop-blur-sm">
                      <Play className="h-4 w-4 fill-current ml-0.5" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between text-[11px] font-mono text-zinc-200 tabular-nums">
                    <span>
                      {item.mode.toUpperCase()} · {item.aspectRatio} · {item.duration}s
                    </span>
                    <span className="text-zinc-300">{formatRelativeTime(item.createdAt)}</span>
                  </div>
                </button>

                {/* Prompt & Actions */}
                <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                  <div className="space-y-1.5">
                    <p className="line-clamp-2 text-xs sm:text-sm leading-relaxed text-zinc-200">
                      {item.prompt}
                    </p>
                    <p className="font-mono text-[11px] text-zinc-500 tabular-nums">
                      Motion {item.motionIntensity}/10 · Seed {item.seed}
                      {item.isDemo ? ' · Demo' : ''}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/[0.06] pt-2.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onSelect(item)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                        <span>Play</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onReuseSettings(item)}
                        title="Load prompt and settings into studio"
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reuse</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onDownload(item)}
                        aria-label="Download MP4"
                        title="Download MP4"
                        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.06] hover:text-cyan-300 transition-colors cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        aria-label="Delete clip from history"
                        title="Delete clip"
                        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-zinc-500 hover:bg-rose-500/15 hover:text-rose-300 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
