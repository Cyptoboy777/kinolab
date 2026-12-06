import { AspectRatio, GenerationMode } from '../types';

export interface SampleMediaAsset {
  aspectRatio: AspectRatio;
  videoUrl: string;
  posterUrl: string;
  title: string;
  defaultPrompt: string;
  i2vPrompt: string;
}

export const SAMPLE_MEDIA_BY_RATIO: Record<AspectRatio, SampleMediaAsset> = {
  '16:9': {
    aspectRatio: '16:9',
    videoUrl: '/samples/demo-16x9.mp4',
    posterUrl: '/src/assets/images/sample_cinematic_landscape_1796556657807.jpg',
    title: 'Highland Observatory Aurora',
    defaultPrompt:
      'Slow anamorphic dolly-in toward a solitary volcanic ridge observatory as soft violet and cyan aurora ribbons drift above misty Icelandic glacial pools at twilight, 35mm film grain.',
    i2vPrompt:
      'Gentle atmospheric camera push-in, low mist rolling steadily across the valley floor while faint aurora shimmer ripples over the dark lake surface.',
  },
  '9:16': {
    aspectRatio: '9:16',
    videoUrl: '/samples/demo-9x16.mp4',
    posterUrl: '/src/assets/images/sample_vertical_street_1796556657654.jpg',
    title: 'Kyoto Rain Alley',
    defaultPrompt:
      'Steady handheld tracking shot moving down a quiet rain-slicked Kyoto alley at night, warm paper lanterns swaying softly, moonlight shimmering on wet cobblestones, shallow depth of field.',
    i2vPrompt:
      'Subtle forward camera glide down the wet street, fine rainfall glistening in lantern light and reflections rippling along the cobblestones.',
  },
  '1:1': {
    aspectRatio: '1:1',
    videoUrl: '/samples/demo-1x1.mp4',
    posterUrl: '/src/assets/images/sample_square_macro_1796556658736.jpg',
    title: 'Bioluminescent Drift',
    defaultPrompt:
      'Macro underwater cinema shot of a translucent bioluminescent jellyfish pulsing rhythmically through obsidian ocean water, luminous violet and cyan tendrils trailing delicate marine particles.',
    i2vPrompt:
      'Hypnotic slow-motion pulsing motion of the translucent bell, trailing tendrils swaying gently as tiny luminescent particles drift past the macro lens.',
  },
};

export interface PromptStarter {
  label: string;
  mode: GenerationMode;
  aspectRatio: AspectRatio;
  prompt: string;
  negativePrompt: string;
  motionIntensity: number;
}

export const PROMPT_STARTERS: PromptStarter[] = [
  {
    label: 'Arctic Observatory',
    mode: 't2v',
    aspectRatio: '16:9',
    prompt: SAMPLE_MEDIA_BY_RATIO['16:9'].defaultPrompt,
    negativePrompt: 'jitter, flicker, oversaturated neon, watermark, text overlay, blurry faces',
    motionIntensity: 5,
  },
  {
    label: 'Kyoto Night Rain',
    mode: 't2v',
    aspectRatio: '9:16',
    prompt: SAMPLE_MEDIA_BY_RATIO['9:16'].defaultPrompt,
    negativePrompt: 'warped architecture, distorted umbrellas, low frame rate, artifacting',
    motionIntensity: 6,
  },
  {
    label: 'Deep-Sea Macro',
    mode: 't2v',
    aspectRatio: '1:1',
    prompt: SAMPLE_MEDIA_BY_RATIO['1:1'].defaultPrompt,
    negativePrompt: 'harsh lighting, plastic texture, noise, compression blocks, sudden cuts',
    motionIntensity: 4,
  },
  {
    label: 'Cinematic Push-In',
    mode: 'i2v',
    aspectRatio: '16:9',
    prompt: SAMPLE_MEDIA_BY_RATIO['16:9'].i2vPrompt,
    negativePrompt: 'morphing geometry, camera shake, flickering highlights, frame artifacts',
    motionIntensity: 4,
  },
  {
    label: 'Atmospheric Drift',
    mode: 'i2v',
    aspectRatio: '9:16',
    prompt: SAMPLE_MEDIA_BY_RATIO['9:16'].i2vPrompt,
    negativePrompt: 'warped perspective, unnatural motion blur, abrupt jump cuts',
    motionIntensity: 5,
  },
];
