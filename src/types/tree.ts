export type Language = 'es' | 'en';

export type TreeStyle = 'ceramic' | 'minecraft';

export type TreeColorId =
  | 'pine'
  | 'emerald'
  | 'sage'
  | 'mint'
  | 'midnight'
  | 'sapphire'
  | 'teal'
  | 'burgundy'
  | 'cherry'
  | 'rose'
  | 'plum'
  | 'lavender'
  | 'gold'
  | 'cream'
  | 'snowwhite';

export type TopperId = 'star' | 'diamond' | 'heart' | 'moon' | 'flower';

export type LightsId = 'warm' | 'multicolor' | 'ice' | 'none';

export type OrnamentsId =
  | 'classic'
  | 'candy'
  | 'gingerbread'
  | 'ruby'
  | 'emerald'
  | 'rainbow'
  | 'pastel'
  | 'gold'
  | 'frost'
  | 'none';

export type BaseStyleId = 'terrazzo' | 'wood' | 'snow' | 'marble' | 'minecraft';

export type EnvironmentId = 'studio' | 'night' | 'sunset' | 'aurora' | 'cabin';

export type WeatherId = 'none' | 'snow' | 'blizzard' | 'sparkles';

export type GiftShapeId = 'cube' | 'tall' | 'flat' | 'hatbox' | 'hexagonal' | 'bag';

export type GiftBowStyleId = 'classic' | 'double' | 'tag';

export type GiftFinishId =
  | 'matte'
  | 'glossy'
  | 'metallic'
  | 'holographic'
  | 'snowflakes'
  | 'plaid'
  | 'candy'
  | 'trees'
  | 'dots'
  | 'stripes'
  | 'stars';

export type BoxColorId =
  | 'wax'
  | 'crimson'
  | 'coral'
  | 'rose'
  | 'mustard'
  | 'gold'
  | 'sage'
  | 'mint'
  | 'emerald'
  | 'pine'
  | 'teal'
  | 'sky'
  | 'navy'
  | 'lavender'
  | 'plum'
  | 'burgundy'
  | 'cream'
  | 'obsidian';

export type RibbonColorId =
  | 'brass'
  | 'gold'
  | 'silver'
  | 'cream'
  | 'rose'
  | 'wax'
  | 'emerald'
  | 'pine'
  | 'navy'
  | 'black';

export type SocialPlatformId =
  | 'instagram'
  | 'tiktok'
  | 'facebook'
  | 'whatsapp'
  | 'x'
  | 'telegram'
  | 'youtube';

export type SocialLinks = Partial<Record<SocialPlatformId, string>>;

export interface SocialPlatformOption {
  id: SocialPlatformId;
  label: string;
  color: string;
  accentColor: string;
  placeholder: string;
  baseUrl: string;
}

export const SOCIAL_PLATFORMS: SocialPlatformOption[] = [
  {
    id: 'instagram',
    label: 'Instagram',
    color: '#E1306C',
    accentColor: '#F77737',
    placeholder: '@tu_usuario',
    baseUrl: 'https://instagram.com/',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    color: '#111827',
    accentColor: '#25F4EE',
    placeholder: '@tu_usuario',
    baseUrl: 'https://www.tiktok.com/@',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    color: '#1877F2',
    accentColor: '#4E9AF5',
    placeholder: 'tu.usuario o enlace',
    baseUrl: 'https://facebook.com/',
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    color: '#25D366',
    accentColor: '#128C7E',
    placeholder: '+52 55 1234 5678',
    baseUrl: 'https://wa.me/',
  },
  {
    id: 'x',
    label: 'X (Twitter)',
    color: '#0F1419',
    accentColor: '#536471',
    placeholder: '@tu_usuario',
    baseUrl: 'https://x.com/',
  },
  {
    id: 'telegram',
    label: 'Telegram',
    color: '#229ED9',
    accentColor: '#37AEE2',
    placeholder: '@tu_usuario',
    baseUrl: 'https://t.me/',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    color: '#FF0000',
    accentColor: '#CC0000',
    placeholder: '@tu_canal',
    baseUrl: 'https://www.youtube.com/@',
  },
];

export interface TreeConfig {
  style: TreeStyle;
  treeColor: TreeColorId;
  topper: TopperId;
  lights: LightsId;
  ornaments: OrnamentsId;
  baseStyle: BaseStyleId;
  environment: EnvironmentId;
  weather: WeatherId;
  socialLinks?: SocialLinks;
}

export interface TreeRecord extends TreeConfig {
  id: string;
  ownerName: string;
  unlockYear: number;
  lastReceiptId: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface GiftDraft {
  shape: GiftShapeId;
  finish: GiftFinishId;
  boxColor: BoxColorId;
  ribbonColor: RibbonColorId;
  bowStyle: GiftBowStyleId;
  isSecretSanta?: boolean;
  senderName: string;
  message: string;
}

export interface GiftRecord extends GiftDraft {
  id: string;
  treeId: string;
  createdAtMs: number;
}

export const DONATION_URL = 'https://buymeacoffee.com/Cronos6x';

export const DEFAULT_TREE_CONFIG: TreeConfig = {
  style: 'ceramic',
  treeColor: 'pine',
  topper: 'diamond',
  lights: 'warm',
  ornaments: 'classic',
  baseStyle: 'terrazzo',
  environment: 'studio',
  weather: 'none',
  socialLinks: {},
};

export const DEFAULT_GIFT_DRAFT: GiftDraft = {
  shape: 'cube',
  finish: 'glossy',
  boxColor: 'wax',
  ribbonColor: 'brass',
  bowStyle: 'classic',
  isSecretSanta: false,
  senderName: '',
  message: '',
};

export interface SwatchOption<T extends string> {
  id: T;
  hex: string;
  es: string;
  en: string;
}

export const TREE_COLORS: SwatchOption<TreeColorId>[] = [
  { id: 'pine', hex: '#284A3A', es: 'Pino', en: 'Pine' },
  { id: 'emerald', hex: '#1F6F50', es: 'Esmeralda', en: 'Emerald' },
  { id: 'sage', hex: '#5D7B65', es: 'Salvia', en: 'Sage' },
  { id: 'mint', hex: '#76B59C', es: 'Menta', en: 'Mint' },
  { id: 'midnight', hex: '#203152', es: 'Medianoche', en: 'Midnight' },
  { id: 'sapphire', hex: '#244C8C', es: 'Zafiro', en: 'Sapphire' },
  { id: 'teal', hex: '#2F6F74', es: 'Petróleo', en: 'Teal' },
  { id: 'burgundy', hex: '#6E1E1A', es: 'Borgoña', en: 'Burgundy' },
  { id: 'cherry', hex: '#A82632', es: 'Cereza', en: 'Cherry' },
  { id: 'rose', hex: '#C0838C', es: 'Rosa antiguo', en: 'Dusty Rose' },
  { id: 'plum', hex: '#492D5A', es: 'Ciruela', en: 'Plum' },
  { id: 'lavender', hex: '#8F85B8', es: 'Lavanda', en: 'Lavender' },
  { id: 'gold', hex: '#C29A45', es: 'Dorado', en: 'Golden' },
  { id: 'cream', hex: '#DDD7C7', es: 'Crema nevado', en: 'Snowy Cream' },
  { id: 'snowwhite', hex: '#F3F6FA', es: 'Blanco nieve', en: 'Snow White' },
];

export const TOPPER_OPTIONS: { id: TopperId; es: string; en: string }[] = [
  { id: 'star', es: 'Estrella', en: 'Star' },
  { id: 'diamond', es: 'Rombo', en: 'Diamond' },
  { id: 'heart', es: 'Corazón', en: 'Heart' },
  { id: 'moon', es: 'Luna', en: 'Moon' },
  { id: 'flower', es: 'Flor', en: 'Flower' },
];

export const LIGHT_OPTIONS: { id: LightsId; es: string; en: string; colors: string[] }[] = [
  { id: 'warm', es: 'Cálidas', en: 'Warm', colors: ['#FFD67A', '#FFE7A8', '#FFC456'] },
  { id: 'multicolor', es: 'De colores', en: 'Multicolor', colors: ['#E5534B', '#FFD166', '#4EA8DE', '#52B788'] },
  { id: 'ice', es: 'Hielo azul', en: 'Ice Blue', colors: ['#BAE6FD', '#E0F2FE', '#7DD3FC'] },
  { id: 'none', es: 'Sin luces', en: 'No lights', colors: [] },
];

export const ORNAMENT_OPTIONS: { id: OrnamentsId; es: string; en: string; palette: string[] }[] = [
  { id: 'classic', es: 'Clásicos', en: 'Classic', palette: ['#B9382C', '#E4B853', '#2B4B7C', '#F2EDE2'] },
  { id: 'candy', es: 'Dulces', en: 'Candies', palette: ['#E63946', '#FFFFFF', '#FF6B9D', '#38B000'] },
  { id: 'gingerbread', es: 'Galletas', en: 'Gingerbread', palette: ['#B86B35', '#F8F4EA', '#D62828', '#E9C46A'] },
  { id: 'ruby', es: 'Rubí y Oro', en: 'Ruby & Gold', palette: ['#9B1B30', '#E8C55A', '#D62839', '#FBF5E6'] },
  { id: 'emerald', es: 'Esmeralda', en: 'Emerald', palette: ['#1B7F5C', '#E8C55A', '#52B788', '#F2EFE6'] },
  { id: 'rainbow', es: 'Arcoíris', en: 'Rainbow', palette: ['#EF476F', '#FFD166', '#06D6A0', '#118AB2'] },
  { id: 'pastel', es: 'Pastel', en: 'Pastel', palette: ['#E8B4BC', '#F5E6C8', '#A8CBB7', '#C7B8EA'] },
  { id: 'gold', es: 'Dorado puro', en: 'Pure Gold', palette: ['#D4A647', '#F0D58C', '#B8892D', '#F7EFE0'] },
  { id: 'frost', es: 'Escarcha', en: 'Frost', palette: ['#E8F1F5', '#9BC4D9', '#CBD5E1', '#FFFFFF'] },
  { id: 'none', es: 'Sin esferas', en: 'None', palette: [] },
];

export const BASE_OPTIONS: { id: BaseStyleId; es: string; en: string; swatch: string }[] = [
  { id: 'terrazzo', es: 'Terrazo', en: 'Terrazzo', swatch: '#EAE8DF' },
  { id: 'wood', es: 'Madera', en: 'Warm Wood', swatch: '#8D613D' },
  { id: 'snow', es: 'Nieve', en: 'Snow Drift', swatch: '#F0F6FA' },
  { id: 'marble', es: 'Mármol oscuro', en: 'Dark Marble', swatch: '#282C30' },
  { id: 'minecraft', es: 'Bloque Vóxel', en: 'Voxel Block', swatch: '#598D3E' },
];

export interface EnvironmentTheme {
  id: EnvironmentId;
  es: string;
  en: string;
  bgHex: string;
  horizonHex: string;
  isDark: boolean;
  swatch: string;
  ambientHex: string;
  keyHex: string;
  keyIntensity: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  rimHex: string;
  rimIntensity: number;
  envIntensity: number;
  showStars: boolean;
}

export const ENVIRONMENT_THEMES: Record<EnvironmentId, EnvironmentTheme> = {
  studio: {
    id: 'studio',
    es: 'Día Estudio',
    en: 'Day Studio',
    bgHex: '#9FD3F6',
    horizonHex: '#DCF0FD',
    isDark: false,
    swatch: '#7DC2F2',
    ambientHex: '#FFFFFF',
    keyHex: '#FFF6D6',
    keyIntensity: 2.25,
    hemiSkyHex: '#BDE3FC',
    hemiGroundHex: '#C7CFC6',
    hemiIntensity: 1.15,
    rimHex: '#FFF3C4',
    rimIntensity: 0.85,
    envIntensity: 0.78,
    showStars: false,
  },
  night: {
    id: 'night',
    es: 'Nochebuena',
    en: 'Starry Night',
    bgHex: '#0F172A',
    horizonHex: '#18243F',
    isDark: true,
    swatch: '#13203B',
    ambientHex: '#334873',
    keyHex: '#C7DBFF',
    keyIntensity: 1.2,
    hemiSkyHex: '#283B66',
    hemiGroundHex: '#101524',
    hemiIntensity: 0.85,
    rimHex: '#FFE4B5',
    rimIntensity: 1.1,
    envIntensity: 0.42,
    showStars: true,
  },
  sunset: {
    id: 'sunset',
    es: 'Atardecer',
    en: 'Golden Dusk',
    bgHex: '#DF8B62',
    horizonHex: '#F9C48E',
    isDark: false,
    swatch: '#E88352',
    ambientHex: '#FFD5B3',
    keyHex: '#FF9E57',
    keyIntensity: 2.35,
    hemiSkyHex: '#F2A379',
    hemiGroundHex: '#6F4E49',
    hemiIntensity: 1.05,
    rimHex: '#FFC670',
    rimIntensity: 1.15,
    envIntensity: 0.65,
    showStars: false,
  },
  aurora: {
    id: 'aurora',
    es: 'Aurora Boreal',
    en: 'Northern Lights',
    bgHex: '#071521',
    horizonHex: '#0E2D38',
    isDark: true,
    swatch: '#145354',
    ambientHex: '#275E63',
    keyHex: '#8CF5D2',
    keyIntensity: 1.4,
    hemiSkyHex: '#1B6669',
    hemiGroundHex: '#08141E',
    hemiIntensity: 1.0,
    rimHex: '#93F0D9',
    rimIntensity: 1.25,
    envIntensity: 0.48,
    showStars: true,
  },
  cabin: {
    id: 'cabin',
    es: 'Cabaña',
    en: 'Cozy Cabin',
    bgHex: '#2A1D15',
    horizonHex: '#3F2B1E',
    isDark: true,
    swatch: '#4A3122',
    ambientHex: '#7A563E',
    keyHex: '#FFD094',
    keyIntensity: 1.85,
    hemiSkyHex: '#694731',
    hemiGroundHex: '#20140D',
    hemiIntensity: 0.85,
    rimHex: '#FFA752',
    rimIntensity: 1.15,
    envIntensity: 0.52,
    showStars: false,
  },
};

export const WEATHER_OPTIONS: { id: WeatherId; es: string; en: string }[] = [
  { id: 'none', es: 'Despejado', en: 'Clear' },
  { id: 'snow', es: 'Nevando', en: 'Snowing' },
  { id: 'blizzard', es: 'Nevada mágica', en: 'Heavy Snow' },
  { id: 'sparkles', es: 'Chispas oro', en: 'Gold Sparkles' },
];

export const GIFT_SHAPES: { id: GiftShapeId; es: string; en: string }[] = [
  { id: 'cube', es: 'Cubo', en: 'Cube' },
  { id: 'tall', es: 'Alta', en: 'Tall' },
  { id: 'flat', es: 'Plana', en: 'Flat' },
  { id: 'hatbox', es: 'Sombrerera', en: 'Hatbox' },
  { id: 'hexagonal', es: 'Hexagonal', en: 'Hexagonal' },
  { id: 'bag', es: 'Bolsa', en: 'Gift Bag' },
];

export const GIFT_BOW_STYLES: { id: GiftBowStyleId; es: string; en: string }[] = [
  { id: 'classic', es: 'Clásico', en: 'Classic' },
  { id: 'double', es: 'Doble lujo', en: 'Double Luxury' },
  { id: 'tag', es: 'Con etiqueta', en: 'With Tag' },
];

export const GIFT_FINISHES: {
  id: GiftFinishId;
  es: string;
  esSub: string;
  en: string;
  enSub: string;
}[] = [
  { id: 'matte', es: 'Mate', esSub: 'aterciopelado', en: 'Matte', enSub: 'velvet' },
  { id: 'glossy', es: 'Brillante', esSub: 'couché', en: 'Glossy', enSub: 'lacquer' },
  { id: 'metallic', es: 'Metalizado', esSub: 'espejo', en: 'Metallic', enSub: 'mirror' },
  { id: 'holographic', es: 'Holográfico', esSub: 'tornasol', en: 'Holographic', enSub: 'iridescent' },
  { id: 'snowflakes', es: 'Copos', esSub: 'de nieve', en: 'Snowflakes', enSub: 'winter' },
  { id: 'plaid', es: 'Cuadros', esSub: 'escocés', en: 'Plaid', enSub: 'tartan' },
  { id: 'candy', es: 'Bastón dulce', esSub: 'navideño', en: 'Candy Cane', enSub: 'peppermint' },
  { id: 'trees', es: 'Pinitos', esSub: 'bosque', en: 'Mini Pines', enSub: 'forest' },
  { id: 'dots', es: 'Lunares', esSub: 'estampado', en: 'Polka Dots', enSub: 'patterned' },
  { id: 'stripes', es: 'Rayas', esSub: 'clásicas', en: 'Striped', enSub: 'classic' },
  { id: 'stars', es: 'Estrellas', esSub: 'festivo', en: 'Starry', enSub: 'festive' },
];

export const BOX_COLORS: SwatchOption<BoxColorId>[] = [
  { id: 'wax', hex: '#A42E22', es: 'Lacre', en: 'Wax Red' },
  { id: 'crimson', hex: '#D62839', es: 'Carmesí', en: 'Crimson' },
  { id: 'coral', hex: '#E07A5F', es: 'Coral', en: 'Coral' },
  { id: 'rose', hex: '#CA8E95', es: 'Rosa', en: 'Rose' },
  { id: 'mustard', hex: '#C2932D', es: 'Mostaza', en: 'Mustard' },
  { id: 'gold', hex: '#DFB64E', es: 'Dorado', en: 'Gold' },
  { id: 'sage', hex: '#8FA38B', es: 'Salvia', en: 'Sage' },
  { id: 'mint', hex: '#7AC2A7', es: 'Menta', en: 'Mint' },
  { id: 'emerald', hex: '#1F7A54', es: 'Esmeralda', en: 'Emerald' },
  { id: 'pine', hex: '#284C37', es: 'Pino', en: 'Pine' },
  { id: 'teal', hex: '#387A82', es: 'Petróleo', en: 'Teal' },
  { id: 'sky', hex: '#63A8DB', es: 'Cielo', en: 'Sky Blue' },
  { id: 'navy', hex: '#263554', es: 'Marino', en: 'Navy' },
  { id: 'lavender', hex: '#9E96C2', es: 'Lavanda', en: 'Lavender' },
  { id: 'plum', hex: '#543466', es: 'Morado', en: 'Plum' },
  { id: 'burgundy', hex: '#4E2235', es: 'Borgoña', en: 'Burgundy' },
  { id: 'cream', hex: '#EFE7DA', es: 'Crema', en: 'Cream' },
  { id: 'obsidian', hex: '#1F2320', es: 'Obsidiana', en: 'Obsidian' },
];

export const RIBBON_COLORS: SwatchOption<RibbonColorId>[] = [
  { id: 'brass', hex: '#B99752', es: 'Latón', en: 'Brass' },
  { id: 'gold', hex: '#E5BD4C', es: 'Oro', en: 'Gold' },
  { id: 'silver', hex: '#C4C6C8', es: 'Plata', en: 'Silver' },
  { id: 'cream', hex: '#F4EFE4', es: 'Crema', en: 'Cream' },
  { id: 'rose', hex: '#CE929A', es: 'Rosa', en: 'Rose' },
  { id: 'wax', hex: '#A12D21', es: 'Lacre', en: 'Wax Red' },
  { id: 'emerald', hex: '#1F7A54', es: 'Esmeralda', en: 'Emerald' },
  { id: 'pine', hex: '#294C38', es: 'Pino', en: 'Pine' },
  { id: 'navy', hex: '#25395C', es: 'Marino', en: 'Navy' },
  { id: 'black', hex: '#1C201D', es: 'Negro', en: 'Black' },
];

export const HERO_SHOWCASE_GIFTS: GiftRecord[] = [
  {
    id: 'hero-1',
    treeId: 'hero',
    senderName: 'Valentina',
    message: 'Que esta Navidad te traiga tanta paz y alegría como la que tú compartes.',
    shape: 'tall',
    finish: 'snowflakes',
    boxColor: 'sky',
    ribbonColor: 'silver',
    bowStyle: 'double',
    createdAtMs: 1765900000000,
  },
  {
    id: 'hero-2',
    treeId: 'hero',
    senderName: 'Mateo',
    message: 'Brindemos por todas las aventuras que vienen en el año nuevo.',
    shape: 'hexagonal',
    finish: 'metallic',
    boxColor: 'mustard',
    ribbonColor: 'rose',
    bowStyle: 'tag',
    createdAtMs: 1765900100000,
  },
  {
    id: 'hero-3',
    treeId: 'hero',
    senderName: 'Camila',
    message: 'Gracias por estar siempre. ¡Feliz Nochebuena!',
    shape: 'bag',
    finish: 'plaid',
    boxColor: 'emerald',
    ribbonColor: 'gold',
    bowStyle: 'tag',
    createdAtMs: 1765900200000,
  },
  {
    id: 'hero-4',
    treeId: 'hero',
    senderName: 'Diego',
    message: 'Un abrazo enorme desde lejos. Te quiero mucho.',
    shape: 'cube',
    finish: 'glossy',
    boxColor: 'wax',
    ribbonColor: 'brass',
    bowStyle: 'classic',
    createdAtMs: 1765900300000,
  },
  {
    id: 'hero-5',
    treeId: 'hero',
    senderName: 'Sofía',
    message: 'Que tus deseos se cumplan bajo el árbol.',
    shape: 'hatbox',
    finish: 'candy',
    boxColor: 'crimson',
    ribbonColor: 'cream',
    bowStyle: 'double',
    createdAtMs: 1765900400000,
  },
  {
    id: 'hero-6',
    treeId: 'hero',
    senderName: 'Lucas',
    message: '¡Por muchas risas más juntos este próximo año!',
    shape: 'flat',
    finish: 'dots',
    boxColor: 'burgundy',
    ribbonColor: 'cream',
    bowStyle: 'classic',
    createdAtMs: 1765900500000,
  },
];

export const DEMO_TREE_ID = 'demo-cronos';

export const DEMO_TREE_RECORD: TreeRecord = {
  id: DEMO_TREE_ID,
  ownerName: 'Cronos',
  style: 'ceramic',
  treeColor: 'pine',
  topper: 'star',
  lights: 'warm',
  ornaments: 'candy',
  baseStyle: 'terrazzo',
  environment: 'studio',
  weather: 'snow',
  socialLinks: {
    instagram: 'https://instagram.com/cronos6x',
    tiktok: 'https://www.tiktok.com/@cronos6x',
    youtube: 'https://www.youtube.com/@cronos6x',
  },
  unlockYear: 2026,
  lastReceiptId: 'init_demo',
  createdAtMs: new Date('2026-12-16T12:00:00Z').getTime(),
  updatedAtMs: new Date('2026-12-16T12:00:00Z').getTime(),
};

export const DEMO_TREE_GIFTS: GiftRecord[] = [
  {
    id: 'demo-gift-1',
    treeId: DEMO_TREE_ID,
    senderName: 'Sofía',
    message: '¡Feliz Navidad, Cronos! Gracias por crear apps tan bonitas y gratis para todos.',
    shape: 'tall',
    finish: 'snowflakes',
    boxColor: 'navy',
    ribbonColor: 'silver',
    bowStyle: 'double',
    createdAtMs: new Date('2026-12-16T13:00:00Z').getTime(),
  },
  {
    id: 'demo-gift-2',
    treeId: DEMO_TREE_ID,
    senderName: 'Mariana',
    message: 'Te deseo una Nochebuena mágica llena de cafecito caliente y abrazos.',
    shape: 'hexagonal',
    finish: 'plaid',
    boxColor: 'emerald',
    ribbonColor: 'gold',
    bowStyle: 'tag',
    createdAtMs: new Date('2026-12-16T14:00:00Z').getTime(),
  },
  {
    id: 'demo-gift-3',
    treeId: DEMO_TREE_ID,
    senderName: 'Andrés',
    message: 'No importa la distancia, siempre celebramos contigo. ¡Felices fiestas!',
    shape: 'bag',
    finish: 'candy',
    boxColor: 'crimson',
    ribbonColor: 'cream',
    bowStyle: 'tag',
    createdAtMs: new Date('2026-12-16T15:00:00Z').getTime(),
  },
  {
    id: 'demo-gift-4',
    treeId: DEMO_TREE_ID,
    senderName: 'Amigo secreto',
    isSecretSanta: true,
    message: 'Por otro año de amistad incondicional y risas interminables.',
    shape: 'hatbox',
    finish: 'holographic',
    boxColor: 'teal',
    ribbonColor: 'cream',
    bowStyle: 'double',
    createdAtMs: new Date('2026-12-16T16:00:00Z').getTime(),
  },
  {
    id: 'demo-gift-5',
    treeId: DEMO_TREE_ID,
    senderName: 'Elena',
    message: 'Que el 2027 llegue cargado de salud, viajes y sueños cumplidos.',
    shape: 'tall',
    finish: 'trees',
    boxColor: 'cream',
    ribbonColor: 'wax',
    bowStyle: 'classic',
    createdAtMs: new Date('2026-12-16T17:00:00Z').getTime(),
  },
  {
    id: 'demo-gift-6',
    treeId: DEMO_TREE_ID,
    senderName: 'Javier',
    message: 'Un pequeño detalle lleno de cariño para abrir bajo el árbol.',
    shape: 'flat',
    finish: 'stars',
    boxColor: 'lavender',
    ribbonColor: 'rose',
    bowStyle: 'tag',
    createdAtMs: new Date('2026-12-16T18:00:00Z').getTime(),
  },
];

export function getSwatchHex<T extends string>(
  list: SwatchOption<T>[],
  id: T,
  fallback = '#284A3A'
): string {
  return list.find((item) => item.id === id)?.hex ?? fallback;
}

export function getSwatchLabel<T extends string>(
  list: SwatchOption<T>[],
  id: T,
  lang: Language
): string {
  const found = list.find((item) => item.id === id);
  return found ? found[lang] : id;
}
