import { useCallback, useEffect, useRef, useState } from 'react';
import { BackendSettingsModal } from './components/BackendSettingsModal';
import { HistoryGallery } from './components/HistoryGallery';
import { InputStudioPanel } from './components/InputStudioPanel';
import { MobileBottomNav } from './components/MobileBottomNav';
import { ToastContainer } from './components/ToastContainer';
import { TopBar } from './components/TopBar';
import { VideoStage } from './components/VideoStage';
import { SAMPLE_MEDIA_BY_RATIO } from './data/presets';
import { generateVideo } from './services/api';
import {
  loadBackendConfig,
  loadHistory,
  saveBackendConfig,
  saveHistory,
} from './services/storage';
import {
  AspectRatio,
  BackendConfig,
  DesktopView,
  GeneratedVideoRecord,
  GenerationMode,
  GenerationProgress,
  MobileTab,
  ToastItem,
  ToastVariant,
  VideoDuration,
} from './types';

function createRandomSeed(): number {
  return Math.floor(100000 + Math.random() * 899999999);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function App() {
  // Persisted configuration & history
  const [backendConfig, setBackendConfig] = useState<BackendConfig>(() =>
    loadBackendConfig()
  );
  const [history, setHistory] = useState<GeneratedVideoRecord[]>(() =>
    loadHistory()
  );
  const [activeVideo, setActiveVideo] = useState<GeneratedVideoRecord | null>(
    () => loadHistory()[0] ?? null
  );

  // Navigation & modal state
  const [desktopView, setDesktopView] = useState<DesktopView>('studio');
  const [mobileTab, setMobileTab] = useState<MobileTab>('create');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Generation studio inputs
  const [mode, setMode] = useState<GenerationMode>('t2v');
  const [prompt, setPrompt] = useState(SAMPLE_MEDIA_BY_RATIO['16:9'].defaultPrompt);
  const [negativePrompt, setNegativePrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [duration, setDuration] = useState<VideoDuration>(5);
  const [motionIntensity, setMotionIntensity] = useState<number>(5);
  const [seed, setSeed] = useState<number>(() => createRandomSeed());

  // Image-to-Video reference image state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageMeta, setImageMeta] = useState<{
    width: number;
    height: number;
    sizeLabel: string;
  } | null>(null);

  // Active generation progress & cancellation
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState<GenerationProgress | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback(
    (variant: ToastVariant, title: string, description?: string) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, variant, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Cleanup object URLs when reference image changes
  useEffect(() => {
    return () => {
      if (imagePreviewUrl && imagePreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  const handleImageSelect = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        pushToast('error', 'Unsupported file type', 'Please select a PNG, JPG, or WebP image.');
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      setImageFile(file);
      setImagePreviewUrl(objectUrl);

      const probe = new Image();
      probe.onload = () => {
        setImageMeta({
          width: probe.naturalWidth,
          height: probe.naturalHeight,
          sizeLabel: formatBytes(file.size),
        });
      };
      probe.onerror = () => {
        setImageMeta({
          width: 0,
          height: 0,
          sizeLabel: formatBytes(file.size),
        });
      };
      probe.src = objectUrl;
    },
    [pushToast]
  );

  const handleImageRemove = useCallback(() => {
    setImageFile(null);
    setImagePreviewUrl(null);
    setImageMeta(null);
  }, []);

  const handleLoadSampleImage = useCallback(async () => {
    const sample = SAMPLE_MEDIA_BY_RATIO[aspectRatio];
    try {
      const res = await fetch(sample.posterUrl);
      if (!res.ok) throw new Error('Unable to load sample image');
      const blob = await res.blob();
      const file = new File([blob], `${sample.title.toLowerCase().replace(/\s+/g, '_')}.jpg`, {
        type: blob.type || 'image/jpeg',
      });
      handleImageSelect(file);
      if (!prompt.trim() || prompt === SAMPLE_MEDIA_BY_RATIO['16:9'].defaultPrompt) {
        setPrompt(sample.i2vPrompt);
      }
      pushToast('info', 'Sample frame loaded', `Loaded ${sample.title} (${aspectRatio}) for Image-to-Video.`);
    } catch {
      pushToast('error', 'Could not load sample frame', 'Please choose an image from your device instead.');
    }
  }, [aspectRatio, handleImageSelect, prompt, pushToast]);

  const handleSaveBackendConfig = useCallback(
    (nextConfig: BackendConfig) => {
      setBackendConfig(nextConfig);
      saveBackendConfig(nextConfig);
      pushToast(
        'success',
        'Backend settings saved',
        nextConfig.demoMode
          ? 'Demo Mode is enabled for local testing.'
          : nextConfig.endpointUrl
          ? `Connected to ${nextConfig.endpointUrl}`
          : 'Custom mode enabled — add an endpoint URL to generate.'
      );
    },
    [pushToast]
  );

  const handleGenerate = useCallback(async () => {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      pushToast('error', 'Prompt required', 'Describe the scene or motion you want to generate.');
      return;
    }

    if (mode === 'i2v' && !imageFile) {
      pushToast('error', 'Reference image required', 'Upload an image or load a sample frame for Image-to-Video.');
      return;
    }

    if (!backendConfig.demoMode && !backendConfig.endpointUrl.trim()) {
      pushToast(
        'error',
        'No backend endpoint configured',
        'Open Backend Settings to add your GPU server URL or switch on Demo Mode.'
      );
      setIsSettingsOpen(true);
      return;
    }

    const effectiveSeed = seed < 0 ? createRandomSeed() : seed;
    if (seed < 0) {
      setSeed(effectiveSeed);
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsGenerating(true);
    setProgress({ percent: 4, stage: 'Initializing pipeline', etaSeconds: 4.0 });

    // Switch mobile users directly to Preview so they watch progress and playback seamlessly
    setMobileTab('preview');
    setDesktopView('studio');

    try {
      const record = await generateVideo({
        params: {
          mode,
          prompt: trimmedPrompt,
          negativePrompt,
          aspectRatio,
          duration,
          motionIntensity,
          seed: effectiveSeed,
          imageFile,
          imagePreviewUrl,
        },
        config: backendConfig,
        onProgress: (nextProgress) => setProgress(nextProgress),
        signal: controller.signal,
      });

      setActiveVideo(record);
      setHistory((prev) => {
        const updated = [record, ...prev];
        saveHistory(updated);
        return updated;
      });

      pushToast(
        'success',
        'Video ready',
        `${record.mode.toUpperCase()} · ${record.aspectRatio} · ${record.duration}s generated.`
      );
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        pushToast('info', 'Generation cancelled', 'You can adjust settings and run again anytime.');
      } else {
        const message =
          error instanceof Error ? error.message : 'Unable to generate video right now.';
        pushToast('error', 'Generation failed', message);
      }
    } finally {
      abortControllerRef.current = null;
      setIsGenerating(false);
      setProgress(null);
    }
  }, [
    aspectRatio,
    backendConfig,
    duration,
    imageFile,
    imagePreviewUrl,
    mode,
    motionIntensity,
    negativePrompt,
    prompt,
    pushToast,
    seed,
  ]);

  const handleCancelGenerate = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const handleSelectHistoryRecord = useCallback((record: GeneratedVideoRecord) => {
    setActiveVideo(record);
    setDesktopView('studio');
    setMobileTab('preview');
  }, []);

  const handleReuseSettings = useCallback(
    (record: GeneratedVideoRecord) => {
      setMode(record.mode);
      setPrompt(record.prompt);
      setNegativePrompt(record.negativePrompt);
      setAspectRatio(record.aspectRatio);
      setDuration(record.duration);
      setMotionIntensity(record.motionIntensity);
      setSeed(record.seed);
      setDesktopView('studio');
      setMobileTab('create');
      pushToast('info', 'Settings loaded', 'Prompt and generation parameters applied to the studio.');
    },
    [pushToast]
  );

  const handleDeleteHistoryRecord = useCallback(
    (id: string) => {
      setHistory((prev) => {
        const next = prev.filter((item) => item.id !== id);
        saveHistory(next);
        if (activeVideo?.id === id) {
          setActiveVideo(next[0] ?? null);
        }
        return next;
      });
      pushToast('info', 'Clip removed', 'Deleted from local browser history.');
    },
    [activeVideo?.id, pushToast]
  );

  const handleClearAllHistory = useCallback(() => {
    setHistory([]);
    saveHistory([]);
    setActiveVideo(null);
    pushToast('info', 'History cleared', 'All locally stored video records were removed.');
  }, [pushToast]);

  const handleDownloadMp4 = useCallback(
    async (record: GeneratedVideoRecord) => {
      const filename = `kinolab-${record.mode}-${record.aspectRatio.replace(':', 'x')}-${record.seed}.mp4`;
      try {
        const response = await fetch(record.videoUrl);
        if (!response.ok) throw new Error('Download failed');
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        pushToast('success', 'Download started', filename);
      } catch {
        // Fallback direct anchor download when remote CORS blocks fetch(blob)
        const anchor = document.createElement('a');
        anchor.href = record.videoUrl;
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        pushToast('info', 'Downloading video', filename);
      }
    },
    [pushToast]
  );

  const handleCopyPrompt = useCallback(
    async (text: string) => {
      try {
        await navigator.clipboard.writeText(text);
        pushToast('success', 'Prompt copied', 'Copied to clipboard.');
      } catch {
        pushToast('error', 'Clipboard unavailable', 'Unable to copy prompt in this browser context.');
      }
    },
    [pushToast]
  );

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col">
      {/* Subtle atmospheric top glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-gradient-to-b from-violet-600/[0.06] via-cyan-500/[0.02] to-transparent"
      />

      <TopBar
        desktopView={desktopView}
        onSelectDesktopView={setDesktopView}
        historyCount={history.length}
        isDemoMode={backendConfig.demoMode}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main className="relative z-10 mx-auto w-full max-w-[1480px] flex-1 px-4 pt-4 pb-22 sm:px-6 sm:pt-6 lg:px-8 lg:pb-10">
        {/* Desktop Dedicated History Gallery View */}
        {desktopView === 'gallery' && (
          <div className="hidden lg:block">
            <HistoryGallery
              records={history}
              activeVideoId={activeVideo?.id ?? null}
              layout="full"
              onSelect={handleSelectHistoryRecord}
              onReuseSettings={handleReuseSettings}
              onDownload={handleDownloadMp4}
              onDelete={handleDeleteHistoryRecord}
              onClearAll={handleClearAllHistory}
            />
          </div>
        )}

        {/* Desktop Two-Column Studio Workspace + Mobile Tabbed Workspace */}
        <div
          className={`${
            desktopView === 'gallery' ? 'block lg:hidden' : 'block'
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-[410px_minmax(0,1fr)] xl:grid-cols-[430px_minmax(0,1fr)] gap-6 items-start">
            {/* Left Column: Input Studio Panel (Always visible on Desktop, 'create' tab on Mobile) */}
            <div
              className={`${
                mobileTab === 'create' ? 'block' : 'hidden lg:block'
              } lg:sticky lg:top-[84px]`}
            >
              <InputStudioPanel
                mode={mode}
                onModeChange={setMode}
                prompt={prompt}
                onPromptChange={setPrompt}
                negativePrompt={negativePrompt}
                onNegativePromptChange={setNegativePrompt}
                aspectRatio={aspectRatio}
                onAspectRatioChange={setAspectRatio}
                duration={duration}
                onDurationChange={setDuration}
                motionIntensity={motionIntensity}
                onMotionIntensityChange={setMotionIntensity}
                seed={seed}
                onSeedChange={setSeed}
                onRandomizeSeed={() => setSeed(createRandomSeed())}
                imageFile={imageFile}
                imagePreviewUrl={imagePreviewUrl}
                imageMeta={imageMeta}
                onImageSelect={handleImageSelect}
                onImageRemove={handleImageRemove}
                onLoadSampleImage={handleLoadSampleImage}
                isGenerating={isGenerating}
                progress={progress}
                onGenerate={handleGenerate}
                onCancelGenerate={handleCancelGenerate}
                isDemoMode={backendConfig.demoMode}
              />
            </div>

            {/* Right Column: Video Preview Stage + Compact History Shelf on Desktop */}
            <div className="min-w-0 space-y-6">
              <div
                className={
                  mobileTab === 'preview' ? 'block' : 'hidden lg:block'
                }
              >
                <VideoStage
                  video={activeVideo}
                  selectedAspectRatio={aspectRatio}
                  isGenerating={isGenerating}
                  progress={progress}
                  onCancelGenerate={handleCancelGenerate}
                  onReuseSettings={handleReuseSettings}
                  onDownload={handleDownloadMp4}
                  onCopyPrompt={handleCopyPrompt}
                  onJumpToCreate={() => setMobileTab('create')}
                />
              </div>

              {/* Desktop Compact History Shelf beneath Video Stage */}
              <div className="hidden lg:block pt-1">
                <HistoryGallery
                  records={history}
                  activeVideoId={activeVideo?.id ?? null}
                  layout="compact"
                  onSelect={handleSelectHistoryRecord}
                  onReuseSettings={handleReuseSettings}
                  onDownload={handleDownloadMp4}
                  onDelete={handleDeleteHistoryRecord}
                  onClearAll={handleClearAllHistory}
                  onViewAll={() => setDesktopView('gallery')}
                />
              </div>

              {/* Mobile Full History Tab */}
              <div
                className={
                  mobileTab === 'history' ? 'block lg:hidden' : 'hidden'
                }
              >
                <HistoryGallery
                  records={history}
                  activeVideoId={activeVideo?.id ?? null}
                  layout="full"
                  onSelect={handleSelectHistoryRecord}
                  onReuseSettings={handleReuseSettings}
                  onDownload={handleDownloadMp4}
                  onDelete={handleDeleteHistoryRecord}
                  onClearAll={handleClearAllHistory}
                />
              </div>
            </div>
          </div>
        </div>
      </main>

      <MobileBottomNav
        activeTab={mobileTab}
        onSelectTab={setMobileTab}
        historyCount={history.length}
        hasActiveGeneration={isGenerating}
      />

      <BackendSettingsModal
        isOpen={isSettingsOpen}
        config={backendConfig}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSaveBackendConfig}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
