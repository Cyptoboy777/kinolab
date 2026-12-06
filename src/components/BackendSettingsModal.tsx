import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  Plug,
  X,
} from 'lucide-react';
import { testBackendConnection } from '../services/api';
import { BackendConfig, ConnectionTestResult } from '../types';

interface BackendSettingsModalProps {
  isOpen: boolean;
  config: BackendConfig;
  onClose: () => void;
  onSave: (config: BackendConfig) => void;
}

export function BackendSettingsModal({
  isOpen,
  config,
  onClose,
  onSave,
}: BackendSettingsModalProps) {
  const [draft, setDraft] = useState<BackendConfig>(config);
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
  const [showContract, setShowContract] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDraft(config);
      setTestResult(null);
    }
  }, [isOpen, config]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    const result = await testBackendConnection(draft);
    setTestResult(result);
    setIsTesting(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      endpointUrl: draft.endpointUrl.trim(),
      apiKey: draft.apiKey.trim(),
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="backend-settings-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-white/[0.1] bg-[#18181B] shadow-2xl shadow-black/80">
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-3">
          <span className="h-1 w-10 rounded-full bg-white/15" aria-hidden="true" />
        </div>

        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-5 py-4 sm:px-6">
          <div>
            <h2
              id="backend-settings-title"
              className="font-display text-lg font-semibold text-white"
            >
              Backend Settings
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Connect a self-hosted or cloud GPU endpoint (FastAPI, ComfyUI, WanGP, or Colab ngrok).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-zinc-400 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="divide-y divide-white/[0.07]">
          {/* Demo / Mock Mode Toggle */}
          <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
            <div className="space-y-0.5">
              <label
                htmlFor="demo-mode-toggle"
                className="text-sm font-medium text-zinc-100 block"
              >
                Demo / Mock Mode
              </label>
              <p className="text-xs leading-relaxed text-zinc-400">
                Simulates a 4-second generation progress bar and loads a local sample MP4 so you can test the full workflow without a GPU server.
              </p>
            </div>

            <button
              id="demo-mode-toggle"
              type="button"
              role="switch"
              aria-checked={draft.demoMode}
              onClick={() => {
                setDraft((prev) => ({ ...prev, demoMode: !prev.demoMode }));
                setTestResult(null);
              }}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
                draft.demoMode
                  ? 'bg-gradient-to-r from-violet-600 to-cyan-500'
                  : 'bg-zinc-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                  draft.demoMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Endpoint & Auth Fields */}
          <div className="px-5 py-4 sm:px-6 space-y-4">
            <div className={draft.demoMode ? 'opacity-65' : ''}>
              <label
                htmlFor="endpoint-url"
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Backend API Endpoint URL
              </label>
              <input
                id="endpoint-url"
                type="url"
                value={draft.endpointUrl}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, endpointUrl: e.target.value }));
                  setTestResult(null);
                }}
                placeholder="https://xxxx-xx-xx.ngrok-free.app"
                className="min-h-[44px] w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3.5 py-2 font-mono text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-400/70 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
              <p className="mt-1.5 text-[11px] text-zinc-500">
                Base URL (calls <span className="font-mono text-zinc-400">/generate/t2v</span> and{' '}
                <span className="font-mono text-zinc-400">/generate/i2v</span>) or a direct endpoint URL.
              </p>
            </div>

            <div className={`grid grid-cols-1 sm:grid-cols-3 gap-3 ${draft.demoMode ? 'opacity-65' : ''}`}>
              <div>
                <label
                  htmlFor="auth-header-select"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  Auth Header
                </label>
                <select
                  id="auth-header-select"
                  value={draft.authHeader}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      authHeader: e.target.value as BackendConfig['authHeader'],
                    }))
                  }
                  className="min-h-[44px] w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3 py-2 text-xs text-zinc-100 focus:border-violet-400/70 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                >
                  <option value="Authorization">Bearer Token</option>
                  <option value="X-API-Key">X-API-Key</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="api-key-input"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  Optional API Key
                </label>
                <div className="relative">
                  <input
                    id="api-key-input"
                    type={showKey ? 'text' : 'password'}
                    value={draft.apiKey}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, apiKey: e.target.value }))
                    }
                    placeholder="Leave blank if endpoint is open"
                    className="min-h-[44px] w-full rounded-xl border border-white/[0.1] bg-[#09090B] pl-3.5 pr-11 py-2 font-mono text-xs sm:text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-400/70 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((prev) => !prev)}
                    aria-label={showKey ? 'Hide API key' : 'Show API key'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-200 cursor-pointer"
                  >
                    {showKey ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Test Connection Row */}
            <div className="pt-1 space-y-3">
              <button
                type="button"
                onClick={handleTest}
                disabled={isTesting}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/[0.12] bg-[#09090B] px-4 py-2 text-xs font-medium text-zinc-100 hover:border-cyan-400/50 hover:text-cyan-200 transition-colors cursor-pointer disabled:opacity-60"
              >
                {isTesting ? (
                  <Loader2 className="h-4 w-4 animate-spin text-cyan-400" aria-hidden="true" />
                ) : (
                  <Plug className="h-4 w-4 text-violet-400" aria-hidden="true" />
                )}
                <span>{isTesting ? 'Testing connection…' : 'Test Connection'}</span>
              </button>

              {testResult && (
                <div
                  className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed ${
                    testResult.ok
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                      : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                  }`}
                >
                  {testResult.ok ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                  )}
                  <span>{testResult.message}</span>
                </div>
              )}
            </div>
          </div>

          {/* Collapsible FastAPI / ComfyUI Contract Reference */}
          <div className="px-5 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={() => setShowContract((prev) => !prev)}
              aria-expanded={showContract}
              className="flex min-h-[36px] w-full items-center justify-between text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <span>Expected FastAPI / ComfyUI payload format</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${showContract ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {showContract && (
              <div className="mt-3 space-y-2.5 rounded-xl border border-white/[0.07] bg-[#09090B] p-3.5 font-mono text-[11px] leading-relaxed text-zinc-300">
                <div>
                  <p className="text-violet-300 font-medium">POST /generate/t2v (application/json)</p>
                  <p className="mt-0.5 text-zinc-400">
                    {'{ prompt, negative_prompt, aspect_ratio, duration, motion_intensity, seed }'}
                  </p>
                </div>
                <div className="border-t border-white/[0.06] pt-2">
                  <p className="text-cyan-300 font-medium">POST /generate/i2v (multipart/form-data)</p>
                  <p className="mt-0.5 text-zinc-400">
                    image (File), prompt, negative_prompt, aspect_ratio, duration, motion_intensity, seed
                  </p>
                </div>
                <div className="border-t border-white/[0.06] pt-2 text-zinc-400">
                  Response: <span className="text-zinc-200">video/mp4</span> binary stream or JSON{' '}
                  <span className="text-zinc-200">{'{ "video_url": "/outputs/clip.mp4" }'}</span>.
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 px-5 py-4 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-xl border border-white/[0.1] px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2 text-sm font-semibold text-white hover:brightness-110 transition-all cursor-pointer"
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
