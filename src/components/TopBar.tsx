import { Server } from 'lucide-react';
import { DesktopView } from '../types';

interface TopBarProps {
  desktopView: DesktopView;
  onSelectDesktopView: (view: DesktopView) => void;
  historyCount: number;
  isDemoMode: boolean;
  onOpenSettings: () => void;
}

export function TopBar({
  desktopView,
  onSelectDesktopView,
  historyCount,
  isDemoMode,
  onOpenSettings,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-13 lg:h-15 border-b border-white/[0.08] bg-[#09090B]/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1480px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectDesktopView('studio')}
          className="font-display text-lg font-bold tracking-tight text-zinc-100 hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400 rounded-sm cursor-pointer"
        >
          KinoLab
        </button>

        {/* Zone 2: Desktop single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-8 text-sm font-medium"
        >
          <button
            type="button"
            onClick={() => onSelectDesktopView('studio')}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400 rounded-sm ${
              desktopView === 'studio'
                ? 'text-white'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            Studio
            {desktopView === 'studio' && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-gradient-to-r from-violet-500 to-cyan-400"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectDesktopView('gallery')}
            className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400 rounded-sm ${
              desktopView === 'gallery'
                ? 'text-white'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            History
            {historyCount > 0 && (
              <span className="ml-1.5 font-mono text-xs text-zinc-500 tabular-nums">
                ({historyCount})
              </span>
            )}
            {desktopView === 'gallery' && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-gradient-to-r from-violet-500 to-cyan-400"
              />
            )}
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-white/[0.1] bg-[#18181B] px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-200 hover:border-white/[0.2] hover:bg-zinc-800/90 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <Server className="h-4 w-4 text-violet-400 shrink-0" aria-hidden="true" />
            <span>Backend Settings</span>
            <span className="hidden sm:inline text-zinc-500 font-normal">
              · {isDemoMode ? 'Demo' : 'Custom'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
