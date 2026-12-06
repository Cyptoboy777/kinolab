export type GenerationMode = 't2v' | 'i2v';

export type AspectRatio = '16:9' | '9:16' | '1:1';

export type VideoDuration = 3 | 5 | 8;

export interface GenerationParams {
  mode: GenerationMode;
  prompt: string;
  negativePrompt: string;
  aspectRatio: AspectRatio;
  duration: VideoDuration;
  motionIntensity: number; // 1 to 10
  seed: number;
  imageFile?: File | null;
  imagePreviewUrl?: string | null;
}

export interface GeneratedVideoRecord {
  id: string;
  mode: GenerationMode;
  prompt: string;
  negativePrompt: string;
  aspectRatio: AspectRatio;
  duration: VideoDuration;
  motionIntensity: number;
  seed: number;
  videoUrl: string;
  posterUrl: string;
  createdAt: string;
  isDemo: boolean;
  sourceImageThumb?: string;
}

export interface BackendConfig {
  endpointUrl: string;
  apiKey: string;
  authHeader: 'Authorization' | 'X-API-Key';
  demoMode: boolean;
}

export interface GenerationProgress {
  percent: number;
  stage: string;
  etaSeconds: number;
}

export interface ConnectionTestResult {
  ok: boolean;
  status?: number;
  latencyMs: number;
  message: string;
}

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
}

export type MobileTab = 'create' | 'preview' | 'history';
export type DesktopView = 'studio' | 'gallery';
