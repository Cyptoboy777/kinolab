import { SAMPLE_MEDIA_BY_RATIO } from '../data/presets';
import {
  BackendConfig,
  ConnectionTestResult,
  GeneratedVideoRecord,
  GenerationParams,
  GenerationProgress,
} from '../types';
import { createCompactThumbnail } from './storage';

export interface GenerateVideoOptions {
  params: GenerationParams;
  config: BackendConfig;
  onProgress?: (progress: GenerationProgress) => void;
  signal?: AbortSignal;
}

const DEMO_DURATION_MS = 4000;

function normalizeBaseUrl(rawUrl: string): string {
  return rawUrl.trim().replace(/\/+$/, '');
}

function buildAuthHeaders(config: BackendConfig): Record<string, string> {
  const headers: Record<string, string> = {
    // Prevents ngrok free-tier HTML interstitial pages when calling Colab/self-hosted tunnels
    'ngrok-skip-browser-warning': 'true',
  };

  const trimmedKey = config.apiKey.trim();
  if (trimmedKey) {
    if (config.authHeader === 'X-API-Key') {
      headers['X-API-Key'] = trimmedKey;
    } else {
      headers['Authorization'] = trimmedKey.toLowerCase().startsWith('bearer ')
        ? trimmedKey
        : `Bearer ${trimmedKey}`;
    }
  }

  return headers;
}

function resolveEndpoint(baseUrl: string, mode: 't2v' | 'i2v'): string {
  const clean = normalizeBaseUrl(baseUrl);
  // If the user already pasted a full generation endpoint path, send directly to it
  if (/\/(generate|predict|prompt|v1\/video)/i.test(clean)) {
    return clean;
  }
  return `${clean}/generate/${mode}`;
}

function resolveAbsoluteVideoUrl(baseUrl: string, rawVideoUrl: string): string {
  if (/^(https?:|blob:|data:|\/)/i.test(rawVideoUrl)) {
    if (rawVideoUrl.startsWith('/') && !rawVideoUrl.startsWith('/samples/')) {
      return `${normalizeBaseUrl(baseUrl)}${rawVideoUrl}`;
    }
    return rawVideoUrl;
  }
  return `${normalizeBaseUrl(baseUrl)}/${rawVideoUrl}`;
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Generation cancelled by user.', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Generation cancelled by user.', 'AbortError'));
    };

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function runDemoGeneration({
  params,
  onProgress,
  signal,
}: GenerateVideoOptions): Promise<GeneratedVideoRecord> {
  const stages = [
    { threshold: 25, label: params.mode === 'i2v' ? 'Encoding reference frame' : 'Encoding text prompt' },
    { threshold: 60, label: 'Synthesizing temporal motion' },
    { threshold: 88, label: 'Denoising latent keyframes' },
    { threshold: 100, label: 'Muxing H.264 MP4 stream' },
  ];

  const steps = 40;
  const intervalMs = DEMO_DURATION_MS / steps;

  for (let i = 1; i <= steps; i++) {
    await sleepWithAbort(intervalMs, signal);
    const percent = Math.round((i / steps) * 100);
    const currentStage = stages.find((s) => percent <= s.threshold) ?? stages[stages.length - 1];
    const remainingSeconds = Math.max(0, Number((((steps - i) * intervalMs) / 1000).toFixed(1)));
    onProgress?.({
      percent,
      stage: currentStage.label,
      etaSeconds: remainingSeconds,
    });
  }

  const sample = SAMPLE_MEDIA_BY_RATIO[params.aspectRatio];
  const sourceThumb = params.imageFile ? await createCompactThumbnail(params.imageFile) : undefined;

  return {
    id: `vid_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    mode: params.mode,
    prompt: params.prompt.trim(),
    negativePrompt: params.negativePrompt.trim(),
    aspectRatio: params.aspectRatio,
    duration: params.duration,
    motionIntensity: params.motionIntensity,
    seed: params.seed,
    videoUrl: sample.videoUrl,
    posterUrl: sourceThumb || sample.posterUrl,
    sourceImageThumb: sourceThumb,
    createdAt: new Date().toISOString(),
    isDemo: true,
  };
}

/**
 * Main AI Video generation API entry point.
 *
 * - Demo Mode (ON by default): Simulates a 4-second progress bar and returns a locally hosted sample MP4.
 * - Live Backend Mode: Sends standard `fetch` requests to your custom FastAPI / ComfyUI / WanGP / Colab ngrok server:
 *     - T2V (`POST /generate/t2v`): application/json payload
 *     - I2V (`POST /generate/i2v`): multipart/form-data payload (image + prompt + settings)
 */
export async function generateVideo(options: GenerateVideoOptions): Promise<GeneratedVideoRecord> {
  const { params, config, onProgress, signal } = options;

  if (config.demoMode) {
    return runDemoGeneration(options);
  }

  const baseUrl = normalizeBaseUrl(config.endpointUrl);
  if (!baseUrl) {
    throw new Error('Backend endpoint URL is empty. Open Backend Settings to configure your GPU server or enable Demo Mode.');
  }

  const targetUrl = resolveEndpoint(baseUrl, params.mode);
  const headers = buildAuthHeaders(config);

  onProgress?.({
    percent: 12,
    stage: params.mode === 'i2v' ? 'Uploading reference image to backend' : 'Dispatching prompt to GPU backend',
    etaSeconds: params.duration * 4,
  });

  // Gentle simulated progress ticker while awaiting synchronous GPU inference
  let simulatedPercent = 14;
  const progressTimer = window.setInterval(() => {
    simulatedPercent = Math.min(92, simulatedPercent + (simulatedPercent < 55 ? 4 : 1.5));
    onProgress?.({
      percent: Math.round(simulatedPercent),
      stage:
        simulatedPercent < 40
          ? 'Running diffusion sampling on GPU'
          : simulatedPercent < 75
          ? 'Rendering motion frames'
          : 'Encoding output MP4 video',
      etaSeconds: Math.max(1, Math.round((100 - simulatedPercent) * 0.25)),
    });
  }, 800);

  try {
    let response: Response;

    if (params.mode === 'i2v') {
      if (!params.imageFile) {
        throw new Error('Please upload a reference image before generating in Image-to-Video mode.');
      }

      const formData = new FormData();
      formData.append('mode', 'i2v');
      formData.append('image', params.imageFile);
      formData.append('prompt', params.prompt.trim());
      formData.append('negative_prompt', params.negativePrompt.trim());
      formData.append('aspect_ratio', params.aspectRatio);
      formData.append('duration', String(params.duration));
      formData.append('motion_intensity', String(params.motionIntensity));
      formData.append('seed', String(params.seed));

      response = await fetch(targetUrl, {
        method: 'POST',
        headers,
        body: formData,
        signal,
      });
    } else {
      response = await fetch(targetUrl, {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mode: 't2v',
          prompt: params.prompt.trim(),
          negative_prompt: params.negativePrompt.trim(),
          aspect_ratio: params.aspectRatio,
          duration: params.duration,
          motion_intensity: params.motionIntensity,
          seed: params.seed,
        }),
        signal,
      });
    }

    if (!response.ok) {
      let detail = '';
      try {
        const errJson = await response.json();
        detail = errJson.detail || errJson.error || errJson.message || '';
      } catch {
        detail = await response.text().catch(() => '');
      }
      throw new Error(
        `Backend responded with HTTP ${response.status}${detail ? `: ${detail.slice(0, 180)}` : ''}`
      );
    }

    onProgress?.({
      percent: 96,
      stage: 'Receiving video stream',
      etaSeconds: 0.5,
    });

    const contentType = response.headers.get('content-type') || '';
    let videoUrl = '';
    let posterUrl = SAMPLE_MEDIA_BY_RATIO[params.aspectRatio].posterUrl;

    if (contentType.startsWith('video/') || contentType.includes('application/octet-stream')) {
      const blob = await response.blob();
      videoUrl = URL.createObjectURL(blob);
    } else {
      const payload = (await response.json()) as Record<string, unknown>;
      const directUrl =
        (typeof payload.video_url === 'string' && payload.video_url) ||
        (typeof payload.url === 'string' && payload.url) ||
        (typeof payload.output_url === 'string' && payload.output_url) ||
        (typeof payload.file_url === 'string' && payload.file_url);

      if (directUrl) {
        videoUrl = resolveAbsoluteVideoUrl(baseUrl, directUrl);
      } else if (typeof payload.video_base64 === 'string') {
        videoUrl = payload.video_base64.startsWith('data:')
          ? payload.video_base64
          : `data:video/mp4;base64,${payload.video_base64}`;
      } else {
        throw new Error(
          'Backend returned JSON without a recognized video field (expected video_url, url, output_url, video_base64, or a video/mp4 binary response).'
        );
      }

      if (typeof payload.poster_url === 'string') {
        posterUrl = resolveAbsoluteVideoUrl(baseUrl, payload.poster_url);
      }
    }

    const sourceThumb = params.imageFile ? await createCompactThumbnail(params.imageFile) : undefined;

    onProgress?.({
      percent: 100,
      stage: 'Complete',
      etaSeconds: 0,
    });

    return {
      id: `vid_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      mode: params.mode,
      prompt: params.prompt.trim(),
      negativePrompt: params.negativePrompt.trim(),
      aspectRatio: params.aspectRatio,
      duration: params.duration,
      motionIntensity: params.motionIntensity,
      seed: params.seed,
      videoUrl,
      posterUrl: sourceThumb || posterUrl,
      sourceImageThumb: sourceThumb,
      createdAt: new Date().toISOString(),
      isDemo: false,
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    if (error instanceof TypeError && error.message.toLowerCase().includes('fetch')) {
      throw new Error(
        `Could not reach ${targetUrl}. Verify the server is running, HTTPS/ngrok URL is active, and CORS allows this origin.`
      );
    }
    throw error instanceof Error ? error : new Error('Unexpected error while generating video.');
  } finally {
    window.clearInterval(progressTimer);
  }
}

/**
 * Tests connectivity against a custom FastAPI / ComfyUI / WanGP / ngrok backend.
 * Tries GET /health first, then falls back to GET / on the base URL.
 */
export async function testBackendConnection(config: BackendConfig): Promise<ConnectionTestResult> {
  const baseUrl = normalizeBaseUrl(config.endpointUrl);
  const start = performance.now();

  if (!baseUrl) {
    if (config.demoMode) {
      return {
        ok: true,
        latencyMs: 12,
        message: 'Demo Mode active — simulated 4s pipeline and local sample MP4 clips are ready.',
      };
    }
    return {
      ok: false,
      latencyMs: 0,
      message: 'Enter a Backend API Endpoint URL first (for example, your FastAPI or ngrok URL).',
    };
  }

  const headers = buildAuthHeaders(config);
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 8000);

  const probeUrls = baseUrl.endsWith('/health') ? [baseUrl] : [`${baseUrl}/health`, baseUrl];

  try {
    let lastStatus = 0;

    for (const url of probeUrls) {
      const res = await fetch(url, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });

      const latencyMs = Math.round(performance.now() - start);
      lastStatus = res.status;

      if (res.ok) {
        return {
          ok: true,
          status: res.status,
          latencyMs,
          message: `Connected to ${url} (HTTP ${res.status} · ${latencyMs} ms).`,
        };
      }

      // If /health returned 404, try the root URL next
      if (res.status !== 404) {
        return {
          ok: false,
          status: res.status,
          latencyMs,
          message: `Server responded with HTTP ${res.status}. Check your API key or backend route configuration.`,
        };
      }
    }

    return {
      ok: false,
      status: lastStatus,
      latencyMs: Math.round(performance.now() - start),
      message: `Endpoint reachable but returned HTTP ${lastStatus}. Ensure your server exposes /health or /generate/t2v.`,
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        latencyMs,
        message: 'Connection timed out after 8 seconds. Check that your GPU server or tunnel is awake.',
      };
    }
    return {
      ok: false,
      latencyMs,
      message: 'Network or CORS error. Ensure the URL is correct and your backend enables Access-Control-Allow-Origin.',
    };
  } finally {
    window.clearTimeout(timeout);
  }
}
