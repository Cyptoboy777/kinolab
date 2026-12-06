import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Film,
  Maximize2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AspectRatio, GeneratedVideoRecord, GenerationProgress } from '../types';

interface VideoStageProps {
  video: GeneratedVideoRecord | null;
  selectedAspectRatio: AspectRatio;
  isGenerating: boolean;
  progress: GenerationProgress | null;
  onCancelGenerate: () => void;
  onReuseSettings: (record: GeneratedVideoRecord) => void;
  onDownload: (record: GeneratedVideoRecord) => void;
  onCopyPrompt: (prompt: string) => void;
  onJumpToCreate?: () => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function VideoStage({
  video,
  selectedAspectRatio,
  isGenerating,
  progress,
  onCancelGenerate,
  onReuseSettings,
  onDownload,
  onCopyPrompt,
  onJumpToCreate,
}: VideoStageProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const stageWrapperRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLooping, setIsLooping] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [mediaError, setMediaError] = useState(false);

  // Reset player state when active video changes
  useEffect(() => {
    setMediaError(false);
    setCurrentTime(0);
    setTotalDuration(0);
    const el = videoRef.current;
    if (!el || !video) {
      setIsPlaying(false);
      return;
    }

    el.load();
    const playPromise = el.play();
    if (playPromise) {
      playPromise
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [video?.id, video?.videoUrl]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = videoRef.current;
    const next = Number(e.target.value);
    setCurrentTime(next);
    if (el && Number.isFinite(next)) {
      el.currentTime = next;
    }
  };

  const handleFullscreen = async () => {
    const el = videoRef.current;
    const wrapper = stageWrapperRef.current;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      if (wrapper && wrapper.requestFullscreen) {
        await wrapper.requestFullscreen();
        return;
      }
      if (el && 'webkitEnterFullscreen' in el) {
        (el as HTMLVideoElement & { webkitEnterFullscreen: () => void }).webkitEnterFullscreen();
      }
    } catch {
      // Ignore browser fullscreen permission restrictions
    }
  };

  const activeRatio = video?.aspectRatio ?? selectedAspectRatio;
  const emptyFrameAspect =
    activeRatio === '9:16'
      ? 'w-32 sm:w-36 aspect-[9/16]'
      : activeRatio === '1:1'
      ? 'w-44 sm:w-52 aspect-square'
      : 'w-64 sm:w-80 aspect-video';

  const scrubPercent = totalDuration > 0 ? Math.min(100, (currentTime / totalDuration) * 100) : 0;

  return (
    <section
      aria-label="Video preview stage"
      className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#18181B]/75 backdrop-blur-md"
    >
      {/* Cinema Viewport */}
      <div
        ref={stageWrapperRef}
        className="relative flex min-h-[300px] sm:min-h-[420px] lg:min-h-[470px] w-full items-center justify-center bg-[#050507] overflow-hidden"
      >
        {video && !mediaError ? (
          <div className="relative flex h-full w-full items-center justify-center p-2 sm:p-4">
            <video
              ref={videoRef}
              src={video.videoUrl}
              poster={video.posterUrl}
              loop={isLooping}
              muted={isMuted}
              playsInline
              onClick={togglePlay}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => setTotalDuration(e.currentTarget.duration)}
              onError={() => setMediaError(true)}
              className={`rounded-xl bg-black object-contain shadow-2xl shadow-black/70 cursor-pointer ${
                video.aspectRatio === '9:16'
                  ? 'max-h-[460px] sm:max-h-[520px] w-auto'
                  : video.aspectRatio === '1:1'
                  ? 'max-h-[440px] sm:max-h-[500px] w-auto'
                  : 'max-h-[460px] sm:max-h-[520px] w-full'
              }`}
            />

            {/* Center Play Overlay when paused and not actively generating */}
            {!isPlaying && !isGenerating && (
              <button
                type="button"
                onClick={togglePlay}
                aria-label="Play video"
                className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white backdrop-blur-md hover:scale-105 hover:border-cyan-400/60 transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                <Play className="h-6 w-6 fill-current ml-0.5" aria-hidden="true" />
              </button>
            )}
          </div>
        ) : (
          /* Subtle Animated Empty State */
          <div className="relative flex flex-col items-center justify-center px-6 py-12 text-center w-full h-full">
            <div
              aria-hidden="true"
              className="animate-stage-breathe pointer-events-none absolute h-64 w-64 rounded-full bg-gradient-to-tr from-violet-600/20 via-indigo-500/12 to-cyan-400/20 blur-3xl"
            />

            <div
              aria-hidden="true"
              className={`relative mb-6 flex items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.02] transition-all duration-300 ${emptyFrameAspect}`}
            >
              {/* Subtle cinema crop corners */}
              <span className="absolute top-2 left-2 h-3 w-3 border-t border-l border-violet-400/60" />
              <span className="absolute top-2 right-2 h-3 w-3 border-t border-r border-cyan-400/60" />
              <span className="absolute bottom-2 left-2 h-3 w-3 border-b border-l border-violet-400/60" />
              <span className="absolute bottom-2 right-2 h-3 w-3 border-b border-r border-cyan-400/60" />

              <div className="flex flex-col items-center gap-2 text-zinc-500">
                <Film className="h-6 w-6 text-zinc-400" />
                <span className="font-mono text-xs tabular-nums text-zinc-400">
                  {selectedAspectRatio}
                </span>
              </div>
            </div>

            <h2 className="font-display text-lg font-semibold text-zinc-100 text-balance">
              {mediaError ? 'Unable to load video stream' : 'Your generated video appears here'}
            </h2>
            <p className="mt-1.5 max-w-sm text-sm text-zinc-400">
              {mediaError
                ? 'The remote video URL expired or was blocked by CORS. Generate a new clip or check your backend endpoint.'
                : 'Enter a prompt, tune aspect ratio and motion intensity, then press Generate Video.'}
            </p>

            {onJumpToCreate && (
              <button
                type="button"
                onClick={onJumpToCreate}
                className="mt-5 inline-flex lg:hidden min-h-[44px] items-center justify-center rounded-xl border border-white/[0.12] bg-[#18181B] px-4 py-2 text-sm font-medium text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Open Studio Controls
              </button>
            )}
          </div>
        )}

        {/* Active Generation Overlay */}
        {isGenerating && progress && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#09090B]/88 backdrop-blur-md px-6 text-center">
            <div className="w-full max-w-sm space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-sm font-medium text-zinc-100 truncate">
                  {progress.stage}
                </span>
                <span className="font-mono text-lg font-semibold text-cyan-300 tabular-nums shrink-0">
                  {progress.percent}%
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-400 to-cyan-400 transition-[width] duration-200"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="font-mono tabular-nums">
                  Estimated {progress.etaSeconds.toFixed(1)}s remaining
                </span>
                <button
                  type="button"
                  onClick={onCancelGenerate}
                  className="text-zinc-300 hover:text-rose-300 underline underline-offset-4 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Video Player Controls Bar */}
      {video && (
        <div className="border-t border-white/[0.08] bg-[#111114] px-4 py-3 sm:px-5 space-y-3">
          {/* Timeline Scrub Bar */}
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-zinc-400 tabular-nums w-9 shrink-0">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              aria-label="Seek video timeline"
              min={0}
              max={totalDuration || video.duration}
              step={0.05}
              value={currentTime}
              onChange={handleSeek}
              style={{
                background: `linear-gradient(to right, #8b5cf6 0%, #22d3ee ${scrubPercent}%, rgba(255,255,255,0.12) ${scrubPercent}%, rgba(255,255,255,0.12) 100%)`,
                height: '5px',
                borderRadius: '9999px',
              }}
              className="studio-slider flex-1"
            />
            <span className="font-mono text-xs text-zinc-500 tabular-nums w-9 text-right shrink-0">
              {formatTime(totalDuration || video.duration)}
            </span>
          </div>

          {/* Primary Transport & Export Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause video' : 'Play video'}
                className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-white/[0.1] bg-[#18181B] text-zinc-100 hover:border-white/[0.2] hover:bg-zinc-800 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4 fill-current ml-0.5" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsLooping((prev) => !prev)}
                aria-pressed={isLooping}
                aria-label={isLooping ? 'Disable loop' : 'Enable loop'}
                className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                  isLooping
                    ? 'border-violet-400/50 bg-violet-500/15 text-violet-200'
                    : 'border-white/[0.08] bg-[#18181B] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Repeat className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Loop</span>
              </button>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-white/[0.08] bg-[#18181B] text-zinc-400 hover:border-white/[0.18] hover:text-zinc-100 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={handleFullscreen}
                aria-label="Fullscreen video"
                className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-white/[0.08] bg-[#18181B] text-zinc-400 hover:border-white/[0.18] hover:text-zinc-100 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-400"
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onDownload(video)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:brightness-110 active:scale-[0.99] transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Download MP4</span>
            </button>
          </div>
        </div>
      )}

      {/* Unboxed Generation Metadata & Utility Bar */}
      {video && (
        <div className="border-t border-white/[0.07] px-4 py-4 sm:px-5 space-y-2.5">
          <p className="text-sm leading-relaxed text-zinc-200">{video.prompt}</p>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-zinc-400">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono tabular-nums">
              <span className="text-zinc-300">
                {video.mode === 'i2v' ? 'Image to Video' : 'Text to Video'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{video.aspectRatio}</span>
              <span aria-hidden="true">·</span>
              <span>{video.duration}s</span>
              <span aria-hidden="true">·</span>
              <span>Motion {video.motionIntensity}/10</span>
              <span aria-hidden="true">·</span>
              <span>Seed {video.seed}</span>
              {video.isDemo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-cyan-400">Demo clip</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => onCopyPrompt(video.prompt)}
                className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-zinc-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy prompt</span>
              </button>
              <button
                type="button"
                onClick={() => onReuseSettings(video)}
                className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-cyan-300 transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reuse settings</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
