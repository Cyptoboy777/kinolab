import React, { useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  Dices,
  ImagePlus,
  Loader2,
  Play,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { PROMPT_STARTERS, SAMPLE_MEDIA_BY_RATIO } from '../data/presets';
import {
  AspectRatio,
  GenerationMode,
  GenerationProgress,
  VideoDuration,
} from '../types';

interface InputStudioPanelProps {
  mode: GenerationMode;
  onModeChange: (mode: GenerationMode) => void;
  prompt: string;
  onPromptChange: (value: string) => void;
  negativePrompt: string;
  onNegativePromptChange: (value: string) => void;
  aspectRatio: AspectRatio;
  onAspectRatioChange: (ratio: AspectRatio) => void;
  duration: VideoDuration;
  onDurationChange: (duration: VideoDuration) => void;
  motionIntensity: number;
  onMotionIntensityChange: (value: number) => void;
  seed: number;
  onSeedChange: (seed: number) => void;
  onRandomizeSeed: () => void;
  imageFile: File | null;
  imagePreviewUrl: string | null;
  imageMeta: { width: number; height: number; sizeLabel: string } | null;
  onImageSelect: (file: File) => void;
  onImageRemove: () => void;
  onLoadSampleImage: () => void;
  isGenerating: boolean;
  progress: GenerationProgress | null;
  onGenerate: () => void;
  onCancelGenerate: () => void;
  isDemoMode: boolean;
}

const ASPECT_OPTIONS: Array<{ value: AspectRatio; label: string; w: string; h: string }> = [
  { value: '16:9', label: '16:9', w: 'w-5', h: 'h-3' },
  { value: '9:16', label: '9:16', w: 'w-3', h: 'h-5' },
  { value: '1:1', label: '1:1', w: 'w-4', h: 'h-4' },
];

const DURATION_OPTIONS: VideoDuration[] = [3, 5, 8];

function getMotionDescriptor(value: number): string {
  if (value <= 3) return 'Subtle';
  if (value <= 6) return 'Balanced';
  if (value <= 8) return 'Expressive';
  return 'High Energy';
}

export function InputStudioPanel({
  mode,
  onModeChange,
  prompt,
  onPromptChange,
  negativePrompt,
  onNegativePromptChange,
  aspectRatio,
  onAspectRatioChange,
  duration,
  onDurationChange,
  motionIntensity,
  onMotionIntensityChange,
  seed,
  onSeedChange,
  onRandomizeSeed,
  imageFile,
  imagePreviewUrl,
  imageMeta,
  onImageSelect,
  onImageRemove,
  onLoadSampleImage,
  isGenerating,
  progress,
  onGenerate,
  onCancelGenerate,
  isDemoMode,
}: InputStudioPanelProps) {
  const [showNegativePrompt, setShowNegativePrompt] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const starters = PROMPT_STARTERS.filter((s) => s.mode === mode);
  const motionFillPercent = ((motionIntensity - 1) / 9) * 100;

  const canGenerate =
    !isGenerating &&
    prompt.trim().length > 0 &&
    (mode === 't2v' || Boolean(imageFile));

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImageSelect(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onImageSelect(file);
    }
  };

  const handleSeedInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^\d-]/g, '');
    if (raw === '' || raw === '-') {
      onSeedChange(-1);
      return;
    }
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      onSeedChange(Math.max(-1, Math.min(2147483647, parsed)));
    }
  };

  return (
    <section
      aria-label="Generation controls"
      className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#18181B]/80 backdrop-blur-md"
    >
      {/* Mode Switcher */}
      <div className="p-4 sm:p-5">
        <div
          role="tablist"
          aria-label="Generation mode"
          className="grid grid-cols-2 gap-1 rounded-xl bg-[#09090B]/90 p-1 border border-white/[0.06]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 't2v'}
            onClick={() => onModeChange('t2v')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${
              mode === 't2v'
                ? 'bg-gradient-to-r from-violet-600/90 to-cyan-500/85 text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <Type className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Text to Video</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'i2v'}
            onClick={() => onModeChange('i2v')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${
              mode === 'i2v'
                ? 'bg-gradient-to-r from-violet-600/90 to-cyan-500/85 text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
          >
            <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Image to Video</span>
          </button>
        </div>
      </div>

      {/* Reference Image Uploader (I2V only) */}
      {mode === 'i2v' && (
        <div className="border-t border-white/[0.07] px-4 py-4 sm:px-5">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <label className="text-sm font-medium text-zinc-200">
              Reference frame
            </label>
            {!imagePreviewUrl && (
              <button
                type="button"
                onClick={onLoadSampleImage}
                className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-sm"
              >
                Use sample frame
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/*"
            onChange={handleFileChange}
            className="sr-only"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="sr-only"
          />

          {imagePreviewUrl ? (
            <div className="relative overflow-hidden rounded-xl border border-white/[0.1] bg-[#09090B]">
              <img
                src={imagePreviewUrl}
                alt={imageFile?.name || 'Uploaded reference frame'}
                referrerPolicy="no-referrer"
                className="h-44 w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 py-2.5 flex items-end justify-between gap-2">
                <div className="min-w-0 text-xs text-zinc-200">
                  <p className="truncate font-medium text-white">
                    {imageFile?.name || 'Reference image'}
                  </p>
                  {imageMeta && (
                    <p className="font-mono text-[11px] text-zinc-300 tabular-nums">
                      {imageMeta.width} × {imageMeta.height} · {imageMeta.sizeLabel}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onImageRemove}
                  aria-label="Remove reference image"
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-black/70 border border-white/15 px-2.5 py-1.5 text-xs font-medium text-zinc-100 hover:bg-red-500/20 hover:border-red-400/40 hover:text-red-200 transition-colors cursor-pointer shrink-0"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-xl border border-dashed p-5 text-center transition-colors ${
                isDragging
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : 'border-white/[0.15] bg-[#09090B]/60 hover:border-white/[0.26]'
              }`}
            >
              <Upload
                className="mx-auto mb-2.5 h-6 w-6 text-zinc-400"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-zinc-200">
                Drop an image here or browse files
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                PNG, JPG, or WebP · Starting frame for motion synthesis
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#18181B] px-3.5 py-2 text-xs font-medium text-zinc-100 hover:border-white/[0.24] hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
                  <span>Choose image</span>
                </button>

                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex sm:hidden min-h-[40px] items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#18181B] px-3.5 py-2 text-xs font-medium text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                  <span>Camera</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Prompt & Collapsible Negative Prompt */}
      <div className="border-t border-white/[0.07] px-4 py-4 sm:px-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="video-prompt" className="text-sm font-medium text-zinc-200">
            {mode === 'i2v' ? 'Motion prompt' : 'Scene prompt'}
          </label>
          <span className="font-mono text-xs text-zinc-500 tabular-nums">
            {prompt.length} chars
          </span>
        </div>

        <textarea
          id="video-prompt"
          rows={4}
          value={prompt}
          onChange={(e) => onPromptChange(e.target.value)}
          placeholder={
            mode === 'i2v'
              ? 'Describe camera movement and motion, e.g. slow dolly-in while mist drifts across the valley...'
              : 'Describe subject, camera angle, lighting, and atmosphere...'
          }
          className="w-full resize-none rounded-xl border border-white/[0.1] bg-[#09090B]/90 px-3.5 py-3 text-sm leading-relaxed text-zinc-100 placeholder:text-zinc-500 focus:border-violet-400/70 focus:outline-none focus:ring-2 focus:ring-violet-500/20 transition-colors"
        />

        {/* Subtle prompt starter buttons */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
          <span className="text-zinc-500">Presets:</span>
          {starters.map((starter) => (
            <button
              key={starter.label}
              type="button"
              onClick={() => {
                onPromptChange(starter.prompt);
                onNegativePromptChange(starter.negativePrompt);
                onAspectRatioChange(starter.aspectRatio);
                onMotionIntensityChange(starter.motionIntensity);
              }}
              className="text-zinc-400 hover:text-cyan-300 underline decoration-white/15 underline-offset-4 hover:decoration-cyan-400/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {starter.label}
            </button>
          ))}
        </div>

        {/* Collapsible Negative Prompt */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowNegativePrompt((prev) => !prev)}
            aria-expanded={showNegativePrompt}
            className="flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-sm"
          >
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                showNegativePrompt ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
            <span>Negative prompt</span>
            {negativePrompt.trim() && !showNegativePrompt && (
              <span className="text-zinc-500 font-normal">· Active</span>
            )}
          </button>

          {showNegativePrompt && (
            <div className="mt-2">
              <textarea
                id="negative-prompt"
                rows={2}
                value={negativePrompt}
                onChange={(e) => onNegativePromptChange(e.target.value)}
                placeholder="Elements to avoid: flicker, jitter, watermark, blurry geometry..."
                className="w-full resize-none rounded-xl border border-white/[0.08] bg-[#09090B]/75 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-200 placeholder:text-zinc-500 focus:border-violet-400/60 focus:outline-none focus:ring-2 focus:ring-violet-500/20 transition-colors"
              />
            </div>
          )}
        </div>
      </div>

      {/* Generation Controls */}
      <div className="border-t border-white/[0.07] px-4 py-4 sm:px-5 space-y-5">
        {/* Aspect Ratio + Duration Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4">
          {/* Aspect Ratio */}
          <div>
            <span className="mb-2 block text-xs font-medium text-zinc-400">
              Aspect ratio
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {ASPECT_OPTIONS.map((opt) => {
                const active = aspectRatio === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onAspectRatioChange(opt.value)}
                    aria-pressed={active}
                    className={`flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                      active
                        ? 'border-violet-400/70 bg-violet-500/15 text-white'
                        : 'border-white/[0.08] bg-[#09090B]/70 text-zinc-400 hover:border-white/[0.16] hover:text-zinc-200'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`rounded-[2px] border ${opt.w} ${opt.h} ${
                        active ? 'border-cyan-300' : 'border-zinc-500'
                      }`}
                    />
                    <span className="font-mono text-[11px] tabular-nums">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Duration */}
          <div>
            <span className="mb-2 block text-xs font-medium text-zinc-400">
              Duration
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {DURATION_OPTIONS.map((sec) => {
                const active = duration === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => onDurationChange(sec)}
                    aria-pressed={active}
                    className={`flex min-h-[44px] items-center justify-center rounded-xl border px-2 py-2 font-mono text-xs font-medium tabular-nums transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                      active
                        ? 'border-violet-400/70 bg-violet-500/15 text-white'
                        : 'border-white/[0.08] bg-[#09090B]/70 text-zinc-400 hover:border-white/[0.16] hover:text-zinc-200'
                    }`}
                  >
                    {sec}s
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Motion Intensity Slider */}
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <label htmlFor="motion-slider" className="font-medium text-zinc-400">
              Motion intensity
            </label>
            <span className="font-mono text-zinc-200 tabular-nums">
              {motionIntensity}/10 · {getMotionDescriptor(motionIntensity)}
            </span>
          </div>
          <input
            id="motion-slider"
            type="range"
            min={1}
            max={10}
            step={1}
            value={motionIntensity}
            onChange={(e) => onMotionIntensityChange(Number(e.target.value))}
            style={{
              background: `linear-gradient(to right, #8b5cf6 0%, #22d3ee ${motionFillPercent}%, rgba(255,255,255,0.12) ${motionFillPercent}%, rgba(255,255,255,0.12) 100%)`,
              height: '6px',
              borderRadius: '9999px',
            }}
            className="studio-slider w-full"
          />
        </div>

        {/* Seed Input */}
        <div>
          <div className="mb-2 flex items-center justify-between text-xs">
            <label htmlFor="seed-input" className="font-medium text-zinc-400">
              Seed
            </label>
            <span className="text-zinc-500">Use -1 for random</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              id="seed-input"
              type="text"
              inputMode="numeric"
              value={seed}
              onChange={handleSeedInputChange}
              className="min-h-[44px] w-full rounded-xl border border-white/[0.1] bg-[#09090B]/90 px-3.5 py-2 font-mono text-sm text-zinc-100 tabular-nums focus:border-violet-400/70 focus:outline-none focus:ring-2 focus:ring-violet-500/20 transition-colors"
            />
            <button
              type="button"
              onClick={onRandomizeSeed}
              aria-label="Randomize seed"
              title="Randomize seed"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/[0.1] bg-[#09090B]/90 text-zinc-300 hover:border-white/[0.2] hover:text-cyan-300 transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              <Dices className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Primary Generate Action & Live Progress */}
      <div className="border-t border-white/[0.07] p-4 sm:p-5 space-y-3">
        <button
          type="button"
          onClick={onGenerate}
          disabled={!canGenerate}
          className={`relative flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl px-5 py-3 text-sm font-semibold text-white transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
            canGenerate
              ? 'bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-500 hover:brightness-110 active:scale-[0.99] shadow-lg shadow-violet-950/50 cursor-pointer'
              : 'bg-zinc-800/90 text-zinc-500 cursor-not-allowed'
          }`}
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
              <span>Generating Video…</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4 fill-current shrink-0" aria-hidden="true" />
              <span>Generate Video</span>
            </>
          )}
        </button>

        {isGenerating && progress ? (
          <div className="space-y-2 pt-0.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate text-zinc-300">{progress.stage}</span>
              <span className="font-mono text-cyan-300 tabular-nums shrink-0">
                {progress.percent}%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-[width] duration-200"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-zinc-500">
              <span className="font-mono tabular-nums">
                Est. {progress.etaSeconds.toFixed(1)}s left
              </span>
              <button
                type="button"
                onClick={onCancelGenerate}
                className="text-zinc-400 hover:text-red-300 transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p className="text-center text-xs text-zinc-500">
            {isDemoMode
              ? `Demo mode active · ${SAMPLE_MEDIA_BY_RATIO[aspectRatio].title} (${aspectRatio})`
              : `Sending ${mode === 'i2v' ? 'FormData' : 'JSON'} to custom GPU endpoint`}
          </p>
        )}
      </div>
    </section>
  );
}
