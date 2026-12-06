import { BackendConfig, GeneratedVideoRecord } from '../types';

const HISTORY_STORAGE_KEY = 'kinolab_video_history_v1';
const CONFIG_STORAGE_KEY = 'kinolab_backend_config_v1';
const MAX_HISTORY_ITEMS = 40;

export const DEFAULT_BACKEND_CONFIG: BackendConfig = {
  endpointUrl: '',
  apiKey: '',
  authHeader: 'Authorization',
  demoMode: true,
};

export function loadBackendConfig(): BackendConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_BACKEND_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BackendConfig>;
    return {
      endpointUrl: typeof parsed.endpointUrl === 'string' ? parsed.endpointUrl : '',
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      authHeader: parsed.authHeader === 'X-API-Key' ? 'X-API-Key' : 'Authorization',
      demoMode: typeof parsed.demoMode === 'boolean' ? parsed.demoMode : true,
    };
  } catch {
    return DEFAULT_BACKEND_CONFIG;
  }
}

export function saveBackendConfig(config: BackendConfig): void {
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota issues for small config payload
  }
}

export function loadHistory(): GeneratedVideoRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is GeneratedVideoRecord =>
        item &&
        typeof item.id === 'string' &&
        typeof item.videoUrl === 'string' &&
        typeof item.prompt === 'string'
    );
  } catch {
    return [];
  }
}

export function saveHistory(records: GeneratedVideoRecord[]): void {
  const trimmed = records.slice(0, MAX_HISTORY_ITEMS);
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // If quota is exceeded due to thumbnails, strip inline source thumbnails and retry
    try {
      const compact = trimmed.map(({ sourceImageThumb: _removed, ...rest }) => rest);
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Best-effort local persistence
    }
  }
}

/**
 * Downscales an uploaded image file to a lightweight JPEG thumbnail data URL
 * so localStorage history remains fast and well within browser storage limits.
 */
export async function createCompactThumbnail(file: File, maxDimension = 320): Promise<string | undefined> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(undefined);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(undefined);
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(undefined);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          resolve(canvas.toDataURL('image/jpeg', 0.72));
        } catch {
          resolve(undefined);
        }
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      } else {
        resolve(undefined);
      }
    };
    reader.readAsDataURL(file);
  });
}
