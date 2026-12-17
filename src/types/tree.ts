export type Language = 'es' | 'en';

export type TreeStyle = 'ceramic' | 'minecraft';

export type TreeColorId =
  | 'pine'
  | 'sage'
  | 'midnight'
  | 'burgundy'
  | 'cream'
  | 'plum'
  | 'rose'
  | 'teal'
  | 'lavender';

export type TopperId = 'star' | 'diamond' | 'heart' | 'moon' | 'flower';

export type LightsId = 'warm' | 'multicolor' | 'ice' | 'none';

export type OrnamentsId = 'classic' | 'pastel' | 'gold' | 'frost' | 'none';

export type BaseStyleId = 'terrazzo' | 'wood' | 'snow' | 'marble' | 'minecraft';

export type EnvironmentId = 'studio' | 'night' | 'sunset' | 'aurora' | 'cabin';

export type WeatherId = 'none' | 'snow' | 'blizzard' | 'sparkles';

export type GiftShapeId = 'cube' | 'tall' | 'flat' | 'hatbox' | 'bag';

export type GiftFinishId =
  | 'matte'
  | 'glossy'
  | 'metallic'
  | 'holographic'
  | 'dots'
  | 'stripes'
  | 'stars';

export type BoxColorId =
  | 'wax'
  | 'rose'
  | 'mustard'
  | 'sage'
  | 'pine'
  | 'teal'
  | 'navy'
  | 'lavender'
  | 'plum'
  | 'burgundy'
  | 'cream'
  | 'obsidian';

export type RibbonColorId =
  | 'brass'
  | 'silver'
  | 'cream'
  | 'rose'
  | 'wax'
  | 'pine'
  | 'black';

export interface TreeConfig {
  style: TreeStyle;
  treeColor: TreeColorId;
  topper: TopperId;
  lights: LightsId;
  ornaments: OrnamentsId;
  baseStyle: BaseStyleId;
  environment: EnvironmentId;
  weather: WeatherId;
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
};

export const DEFAULT_GIFT_DRAFT: GiftDraft = {
  shape: 'cube',
  finish: 'glossy',
  boxColor: 'wax',
  ribbonColor: 'brass',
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
  { id: 'sage', hex: '#5D7B65', es: 'Salvia', en: 'Sage' },
  { id: 'midnight', hex: '#203152', es: 'Medianoche', en: 'Midnight' },
  { id: 'burgundy', hex: '#6E1E1A', es: 'Borgoña', en: 'Burgundy' },
  { id: 'cream', hex: '#DDD7C7', es: 'Crema nevado', en: 'Snowy Cream' },
  { id: 'plum', hex: '#492D5A', es: 'Ciruela', en: 'Plum' },
  { id: 'rose', hex: '#C0838C', es: 'Rosa antiguo', en: 'Dusty Rose' },
  { id: 'teal', hex: '#2F6F74', es: 'Petróleo', en: 'Teal' },
  { id: 'lavender', hex: '#8F85B8', es: 'Lavanda', en: 'Lavender' },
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
    bgHex: '#ECECE7',
    horizonHex: '#E5E4DE',
    isDark: false,
    swatch: '#ECECE7',
    ambientHex: '#FFFFFF',
    keyHex: '#FFF6E8',
    keyIntensity: 2.1,
    hemiSkyHex: '#F3F6FA',
    hemiGroundHex: '#CFCBC0',
    hemiIntensity: 1.1,
    rimHex: '#D8E6F5',
    rimIntensity: 0.75,
    envIntensity: 0.72,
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
    bgHex: '#DFC7B7',
    horizonHex: '#E8BFA8',
    isDark: false,
    swatch: '#DFC1AC',
    ambientHex: '#FFDCC2',
    keyHex: '#FFBA7A',
    keyIntensity: 2.2,
    hemiSkyHex: '#F3C6B8',
    hemiGroundHex: '#7A635A',
    hemiIntensity: 1.0,
    rimHex: '#FFD599',
    rimIntensity: 0.9,
    envIntensity: 0.65,
    showStars: false,
  },
  aurora: {
    id: 'aurora',
    es: 'Aurora Boreal',
    en: 'Northern Lights',
    bgHex: '#0B1D24',
    horizonHex: '#12333D',
    isDark: true,
    swatch: '#133C42',
    ambientHex: '#2C5E63',
    keyHex: '#A7F3D0',
    keyIntensity: 1.35,
    hemiSkyHex: '#1D5B63',
    hemiGroundHex: '#0B1720',
    hemiIntensity: 0.95,
    rimHex: '#81E6D9',
    rimIntensity: 1.15,
    envIntensity: 0.48,
    showStars: true,
  },
  cabin: {
    id: 'cabin',
    es: 'Cabaña',
    en: 'Cozy Cabin',
    bgHex: '#281F1A',
    horizonHex: '#3A2B23',
    isDark: true,
    swatch: '#382921',
    ambientHex: '#6B4E3D',
    keyHex: '#FFD29D',
    keyIntensity: 1.8,
    hemiSkyHex: '#5C4233',
    hemiGroundHex: '#1E1510',
    hemiIntensity: 0.85,
    rimHex: '#FFB76B',
    rimIntensity: 1.05,
    envIntensity: 0.5,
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
  { id: 'bag', es: 'Bolsa', en: 'Gift Bag' },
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
  { id: 'dots', es: 'Estampado', esSub: 'lunares', en: 'Patterned', enSub: 'polka dots' },
  { id: 'stripes', es: 'Rayas', esSub: 'clásicas', en: 'Striped', enSub: 'classic' },
  { id: 'stars', es: 'Estrellas', esSub: 'festivo', en: 'Starry', enSub: 'festive' },
];

export const BOX_COLORS: SwatchOption<BoxColorId>[] = [
  { id: 'wax', hex: '#A42E22', es: 'Lacre', en: 'Wax Red' },
  { id: 'rose', hex: '#CA8E95', es: 'Rosa', en: 'Rose' },
  { id: 'mustard', hex: '#C2932D', es: 'Mostaza', en: 'Mustard' },
  { id: 'sage', hex: '#8FA38B', es: 'Salvia', en: 'Sage' },
  { id: 'pine', hex: '#284C37', es: 'Pino', en: 'Pine' },
  { id: 'teal', hex: '#387A82', es: 'Petróleo', en: 'Teal' },
  { id: 'navy', hex: '#263554', es: 'Marino', en: 'Navy' },
  { id: 'lavender', hex: '#9E96C2', es: 'Lavanda', en: 'Lavender' },
  { id: 'plum', hex: '#543466', es: 'Morado', en: 'Plum' },
  { id: 'burgundy', hex: '#4E2235', es: 'Borgoña', en: 'Burgundy' },
  { id: 'cream', hex: '#EFE7DA', es: 'Crema', en: 'Cream' },
  { id: 'obsidian', hex: '#1F2320', es: 'Obsidiana', en: 'Obsidian' },
];

export const RIBBON_COLORS: SwatchOption<RibbonColorId>[] = [
  { id: 'brass', hex: '#B99752', es: 'Latón', en: 'Brass' },
  { id: 'silver', hex: '#C4C6C8', es: 'Plata', en: 'Silver' },
  { id: 'cream', hex: '#F4EFE4', es: 'Crema', en: 'Cream' },
  { id: 'rose', hex: '#CE929A', es: 'Rosa', en: 'Rose' },
  { id: 'wax', hex: '#A12D21', es: 'Lacre', en: 'Wax Red' },
  { id: 'pine', hex: '#294C38', es: 'Pino', en: 'Pine' },
  { id: 'black', hex: '#1C201D', es: 'Negro', en: 'Black' },
];

export const HERO_SHOWCASE_GIFTS: GiftRecord[] = [
  {
    id: 'hero-1',
    treeId: 'hero',
    senderName: 'Valentina',
    message: 'Que esta Navidad te traiga tanta paz y alegría como la que tú compartes.',
    shape: 'tall',
    finish: 'matte',
    boxColor: 'cream',
    ribbonColor: 'rose',
    createdAtMs: 1765900000000,
  },
  {
    id: 'hero-2',
    treeId: 'hero',
    senderName: 'Mateo',
    message: 'Brindemos por todas las aventuras que vienen en el año nuevo.',
    shape: 'flat',
    finish: 'metallic',
    boxColor: 'mustard',
    ribbonColor: 'rose',
    createdAtMs: 1765900100000,
  },
  {
    id: 'hero-3',
    treeId: 'hero',
    senderName: 'Camila',
    message: 'Gracias por estar siempre. ¡Feliz Nochebuena!',
    shape: 'bag',
    finish: 'matte',
    boxColor: 'sage',
    ribbonColor: 'cream',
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
    createdAtMs: 1765900300000,
  },
  {
    id: 'hero-5',
    treeId: 'hero',
    senderName: 'Sofía',
    message: 'Que tus deseos se cumplan bajo el árbol.',
    shape: 'hatbox',
    finish: 'glossy',
    boxColor: 'navy',
    ribbonColor: 'brass',
    createdAtMs: 1765900400000,
  },
  {
    id: 'hero-6',
    treeId: 'hero',
    senderName: 'Lucas',
    message: '¡Por muchas risas más juntos este próximo año!',
    shape: 'cube',
    finish: 'dots',
    boxColor: 'burgundy',
    ribbonColor: 'cream',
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
  ornaments: 'classic',
  baseStyle: 'terrazzo',
  environment: 'studio',
  weather: 'none',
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
    finish: 'dots',
    boxColor: 'navy',
    ribbonColor: 'silver',
    createdAtMs: new Date('2026-12-16T13:00:00Z').getTime(),
  },
  {
    id: 'demo-gift-2',
    treeId: DEMO_TREE_ID,
    senderName: 'Mariana',
    message: 'Te deseo una Nochebuena mágica llena de cafecito caliente y abrazos.',
    shape: 'flat',
    finish: 'glossy',
    boxColor: 'mustard',
    ribbonColor: 'brass',
    createdAtMs: new Date('2026-12-16T14:00:00Z').getTime(),
  },
  {
    id: 'demo-gift-3',
    treeId: DEMO_TREE_ID,
    senderName: 'Andrés',
    message: 'No importa la distancia, siempre celebramos contigo. ¡Felices fiestas!',
    shape: 'bag',
    finish: 'matte',
    boxColor: 'wax',
    ribbonColor: 'brass',
    createdAtMs: new Date('2026-12-16T15:00:00Z').getTime(),
  },
  {
    id: 'demo-gift-4',
    treeId: DEMO_TREE_ID,
    senderName: 'Lucía',
    message: 'Por otro año de amistad incondicional y risas interminables.',
    shape: 'hatbox',
    finish: 'holographic',
    boxColor: 'teal',
    ribbonColor: 'cream',
    createdAtMs: new Date('2026-12-16T16:00:00Z').getTime(),
  },
  {
    id: 'demo-gift-5',
    treeId: DEMO_TREE_ID,
    senderName: 'Elena',
    message: 'Que el 2027 llegue cargado de salud, viajes y sueños cumplidos.',
    shape: 'tall',
    finish: 'dots',
    boxColor: 'rose',
    ribbonColor: 'rose',
    createdAtMs: new Date('2026-12-16T17:00:00Z').getTime(),
  },
  {
    id: 'demo-gift-6',
    treeId: DEMO_TREE_ID,
    senderName: 'Javier',
    message: 'Un pequeño detalle lleno de cariño para abrir bajo el árbol.',
    shape: 'flat',
    finish: 'matte',
    boxColor: 'lavender',
    ribbonColor: 'rose',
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
