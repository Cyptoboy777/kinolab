import { Film, History, SlidersHorizontal } from 'lucide-react';
import { MobileTab } from '../types';

interface MobileBottomNavProps {
  activeTab: MobileTab;
  onSelectTab: (tab: MobileTab) => void;
  historyCount: number;
  hasActiveGeneration: boolean;
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  historyCount,
  hasActiveGeneration,
}: MobileBottomNavProps) {
  const items: Array<{ id: MobileTab; label: string; icon: typeof SlidersHorizontal }> = [
    { id: 'create', label: 'Create', icon: SlidersHorizontal },
    { id: 'preview', label: hasActiveGeneration ? 'Rendering' : 'Preview', icon: Film },
    { id: 'history', label: historyCount > 0 ? `History (${historyCount})` : 'History', icon: History },
  ];

  return (
    <nav
      aria-label="Studio sections"
      className="fixed bottom-0 inset-x-0 z-40 lg:hidden border-t border-white/[0.08] bg-[#09090B]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-3 h-14 max-w-lg mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-cyan-400 ${
                isActive ? 'text-white' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-6 h-[2px] rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
                />
              )}
              <Icon
                className={`h-[19px] w-[19px] transition-colors ${
                  isActive ? 'text-cyan-400' : 'text-zinc-500'
                }`}
                aria-hidden="true"
              />
              <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
