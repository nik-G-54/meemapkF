export interface TextStylePreset {
  id: string;
  label: string;
  bg: string;
  color: string;
  stroke: boolean;
}

export const MEME_STICKERS: string[] = [
  '😂', '💀', '🔥', '🤡', '😭', '🗿', '💯', '👀',
  '🤯', '💅', '🧢', '🚨', '👑', '🐸', '💩', '⚡',
];

export const DRAW_COLORS: string[] = [
  '#FFFFFF', '#000000', '#FF3B30', '#FFCC00',
  '#34C759', '#007AFF', '#AF52DE', '#FF2D55',
];

export const TEXT_STYLES: TextStylePreset[] = [
  { id: 'classic', label: 'Meme', bg: 'transparent', color: '#FFFFFF', stroke: true },
  { id: 'pill_dark', label: 'Dark Pill', bg: 'rgba(0,0,0,0.78)', color: '#FFFFFF', stroke: false },
  { id: 'pill_light', label: 'Light Pill', bg: '#FFFFFF', color: '#000000', stroke: false },
  { id: 'neon', label: 'Neon', bg: '#FF2D55', color: '#FFFFFF', stroke: false },
];