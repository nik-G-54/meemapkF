export interface MemeSound {
  key: string;
  title: string;
  source: { uri: string };
}

export interface TextStylePreset {
  id: string;
  label: string;
  bg: string;
  color: string;
  stroke: boolean;
}

export const MEME_SOUNDS: MemeSound[] = [
  {
    key: 'vine_boom',
    title: 'Vine Boom SFX',
    source: { uri: 'https://www.myinstants.com/media/sounds/vine-boom.mp3' },
  },
  {
    key: 'bruh',
    title: 'Bruh Sound Effect',
    source: { uri: 'https://www.myinstants.com/media/sounds/movie_1.mp3' },
  },
  {
    key: 'emotional_damage',
    title: 'Emotional Damage',
    source: { uri: 'https://www.myinstants.com/media/sounds/emotional-damage-meme.mp3' },
  },
  {
    key: 'airhorn',
    title: 'MLG Airhorn',
    source: { uri: 'https://www.myinstants.com/media/sounds/airhorn_1.mp3' },
  },
  {
    key: 'sad_violin',
    title: 'Sad Violin Meme',
    source: { uri: 'https://www.myinstants.com/media/sounds/tf_nemesis.mp3' },
  },
];

export const MEME_STICKERS: string[] = [
  '😂', '💀', '🔥', '🤡', '😭', '🗿', '💯', '👀',
  '🤯', '💅', '🧢', '🚨', '👑', '🐸', '💩', '⚡',
];

export const MEME_TEMPLATES = [
  { id: 't1', label: 'Drake No/Yes', uri: 'https://i.imgflip.com/30b1gx.jpg' },
  { id: 't2', label: 'Distracted BF', uri: 'https://i.imgflip.com/1ur9b0.jpg' },
  { id: 't3', label: 'Two Buttons', uri: 'https://i.imgflip.com/1g8my4.jpg' },
  { id: 't4', label: 'Change My Mind', uri: 'https://i.imgflip.com/24y43o.jpg' },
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