import { useState } from 'react';
import {
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  CloudSnow,
  Flower2,
  Heart,
  Maximize2,
  Moon,
  Share2,
  Sparkles,
  Star,
  Sun,
  X,
} from 'lucide-react';
import {
  BASE_OPTIONS,
  ENVIRONMENT_THEMES,
  getSwatchLabel,
  LIGHT_OPTIONS,
  ORNAMENT_OPTIONS,
  SOCIAL_PLATFORMS,
  TOPPER_OPTIONS,
  TREE_COLORS,
  WEATHER_OPTIONS,
  type EnvironmentId,
  type Language,
  type SocialLinks,
  type SocialPlatformId,
  type TopperId,
  type TreeConfig,
} from '../types/tree';
import type { EditorFocusArea } from '../three/TreeSceneCanvas';
import {
  extractSocialDisplayHandle,
  normalizeSocialUrl,
  validateTreeOwnerName,
} from '../utils/treeLogic';

interface TreeCustomizerSheetProps {
  mode: 'create' | 'edit';
  lang: Language;
  ownerName: string;
  config: TreeConfig;
  editorFocus: EditorFocusArea;
  saving: boolean;
  errorMessage?: string | null;
  onChangeName: (name: string) => void;
  onChangeConfig: (patch: Partial<TreeConfig>) => void;
  onChangeFocus: (focus: EditorFocusArea) => void;
  onSubmit: () => void;
  onClose: () => void;
}

type CustomizerTab = 'tree' | 'decor' | 'scene' | 'social';

function TopperGlyph({ id }: { id: TopperId }) {
  if (id === 'star') return <Star className="h-5 w-5" strokeWidth={1.6} />;
  if (id === 'heart') return <Heart className="h-5 w-5" strokeWidth={1.6} />;
  if (id === 'moon') return <Moon className="h-5 w-5" strokeWidth={1.6} />;
  if (id === 'flower') return <Flower2 className="h-5 w-5" strokeWidth={1.6} />;
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
      <polygon points="12,3 17,12 12,21 7,12" />
    </svg>
  );
}

function LightStrandGlyph({ colors, active }: { colors: string[]; active: boolean }) {
  const stroke = active ? '#E5E7EB' : '#374151';
  if (colors.length === 0) {
    return (
      <svg viewBox="0 0 44 18" className="h-5 w-11" fill="none">
        <path d="M4 4 Q22 14 40 4" stroke={stroke} strokeWidth="1.4" />
        <circle cx="13" cy="9.5" r="2.6" stroke={stroke} strokeWidth="1.3" fill="none" />
        <circle cx="22" cy="11.5" r="2.6" stroke={stroke} strokeWidth="1.3" fill="none" />
        <circle cx="31" cy="9.5" r="2.6" stroke={stroke} strokeWidth="1.3" fill="none" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 44 18" className="h-5 w-11" fill="none">
      <path d="M4 4 Q22 14 40 4" stroke={stroke} strokeWidth="1.4" />
      <circle cx="13" cy="9.5" r="3" fill={colors[0]} />
      <circle cx="22" cy="11.5" r="3" fill={colors[1 % colors.length]} />
      <circle cx="31" cy="9.5" r="3" fill={colors[2 % colors.length]} />
    </svg>
  );
}

export function TreeCustomizerSheet({
  mode,
  lang,
  ownerName,
  config,
  editorFocus,
  saving,
  errorMessage,
  onChangeName,
  onChangeConfig,
  onChangeFocus,
  onSubmit,
  onClose,
}: TreeCustomizerSheetProps) {
  const [activeTab, setActiveTab] = useState<CustomizerTab>('tree');
  const [expanded, setExpanded] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [socialDrafts, setSocialDrafts] = useState<Partial<Record<SocialPlatformId, string>>>(() => {
    const initial: Partial<Record<SocialPlatformId, string>> = {};
    if (config.socialLinks) {
      for (const p of SOCIAL_PLATFORMS) {
        const url = config.socialLinks[p.id];
        if (url) {
          initial[p.id] = extractSocialDisplayHandle(p.id, url);
        }
      }
    }
    return initial;
  });

  const activeSocialCount = Object.keys(config.socialLinks ?? {}).length;

  const selectedColorLabel = getSwatchLabel(TREE_COLORS, config.treeColor, lang);
  const selectedTopperLabel =
    TOPPER_OPTIONS.find((t) => t.id === config.topper)?.[lang] ?? config.topper;
  const selectedLightsLabel =
    LIGHT_OPTIONS.find((l) => l.id === config.lights)?.[lang] ?? config.lights;
  const selectedOrnLabel =
    ORNAMENT_OPTIONS.find((o) => o.id === config.ornaments)?.[lang] ?? config.ornaments;
  const selectedBaseLabel =
    BASE_OPTIONS.find((b) => b.id === config.baseStyle)?.[lang] ?? config.baseStyle;
  const selectedEnvLabel = ENVIRONMENT_THEMES[config.environment]?.[lang] ?? config.environment;
  const selectedWeatherLabel =
    WEATHER_OPTIONS.find((w) => w.id === config.weather)?.[lang] ?? config.weather;

  const handleTabChange = (tab: CustomizerTab) => {
    setActiveTab(tab);
    if (tab === 'decor' || tab === 'social') {
      onChangeFocus('lights');
    } else {
      onChangeFocus('full');
    }
  };

  const handleSocialInputChange = (platform: SocialPlatformId, rawValue: string) => {
    setSocialDrafts((prev) => ({ ...prev, [platform]: rawValue }));
    const nextLinks: SocialLinks = { ...(config.socialLinks ?? {}) };
    const normalized = normalizeSocialUrl(platform, rawValue);
    if (normalized) {
      nextLinks[platform] = normalized;
    } else {
      delete nextLinks[platform];
    }
    onChangeConfig({ socialLinks: nextLinks });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateTreeOwnerName(ownerName, lang);
    if (!check.valid) {
      setLocalError(check.error ?? null);
      setActiveTab('tree');
      onChangeFocus('full');
      return;
    }
    setLocalError(null);
    onSubmit();
  };

  const envList: EnvironmentId[] = ['studio', 'night', 'sunset', 'aurora', 'cabin'];
  const displayedError = localError || errorMessage;

  const focusHintLabel =
    editorFocus === 'topper'
      ? lang === 'es'
        ? 'Zoom en remate'
        : 'Zoomed on topper'
      : editorFocus === 'lights'
        ? lang === 'es'
          ? 'Zoom en luces y esferas'
          : 'Zoomed on lights & trim'
        : editorFocus === 'base'
          ? lang === 'es'
            ? 'Zoom en la base'
            : 'Zoomed on base'
          : null;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 flex flex-col items-center px-0 sm:px-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'create' ? 'Crea tu árbol' : 'Personaliza tu árbol'}
    >
      {/* Floating quick reset-zoom pill above drawer when zoomed into a detail area */}
      {focusHintLabel && (
        <div className="mb-2 flex w-full max-w-[540px] justify-end px-4 sm:px-0">
          <button
            type="button"
            onClick={() => onChangeFocus('full')}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#17211B]/12 bg-[#F6F6F2]/94 px-3.5 py-1.5 text-[12px] font-medium text-[#17211B] shadow-md transition-colors hover:bg-[#FFFFFF] cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5 text-[#1A3124]" />
            <span>
              {focusHintLabel} · <strong>{lang === 'es' ? 'Ver árbol completo' : 'Full view'}</strong>
            </span>
          </button>
        </div>
      )}

      <form
        onSubmit={handleFormSubmit}
        className={`flex w-full max-w-[540px] flex-col rounded-t-[26px] border border-[#17211B]/10 bg-[#F6F6F2] text-[#17211B] shadow-[0_-12px_40px_rgba(16,24,18,0.14)] transition-[max-height] duration-200 ${
          expanded ? 'max-h-[70vh]' : 'max-h-[55vh] sm:max-h-[52vh]'
        }`}
      >
        {/* Compact Header & Expand Handle */}
        <div className="shrink-0 px-4 pt-2 pb-2.5 sm:px-6 sm:pt-2.5">
          <div className="mb-1.5 flex items-center justify-center">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label={
                expanded
                  ? lang === 'es'
                    ? 'Reducir panel'
                    : 'Collapse panel'
                  : lang === 'es'
                    ? 'Ampliar panel'
                    : 'Expand panel'
              }
              className="flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium text-[#5B645D] transition-colors hover:bg-[#17211B]/6 cursor-pointer"
            >
              {expanded ? (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  <span>{lang === 'es' ? 'Ver más árbol' : 'Show more tree'}</span>
                </>
              ) : (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span>{lang === 'es' ? 'Ampliar opciones' : 'Expand options'}</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-editorial text-[24px] leading-tight font-medium tracking-tight text-[#17211B] sm:text-[27px]">
                {mode === 'create'
                  ? lang === 'es'
                    ? 'Crea tu árbol'
                    : 'Create your tree'
                  : lang === 'es'
                    ? 'Personaliza tu árbol'
                    : 'Customize your tree'}
              </h2>
              <p className="text-[12px] text-[#5B645D]">
                {lang === 'es'
                  ? 'Elige cada detalle. Puedes cambiarlo cuando quieras.'
                  : 'Pick every detail. You can change it anytime.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#3D4740] transition-colors hover:bg-[#17211B]/8 cursor-pointer"
            >
              <X className="h-5 w-5" strokeWidth={1.7} />
            </button>
          </div>

          {/* Section Tabs (Touch-friendly 38px+ height, 4 clear sections) */}
          <div className="mt-2.5 grid grid-cols-4 gap-1 rounded-xl bg-[#EAE9E2] p-1">
            {(
              [
                { id: 'tree', es: 'Árbol', en: 'Tree' },
                { id: 'decor', es: 'Adornos', en: 'Trim' },
                { id: 'scene', es: 'Fondo', en: 'Scene' },
                { id: 'social', es: 'Redes', en: 'Social' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`relative min-h-[38px] rounded-lg px-1.5 py-2 text-[12px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#141D18] text-[#F6F6F2]'
                    : 'text-[#4B554E] hover:text-[#17211B]'
                }`}
              >
                <span>{tab[lang]}</span>
                {tab.id === 'social' && activeSocialCount > 0 && (
                  <span
                    className={`ml-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                      activeTab === 'social'
                        ? 'bg-[#F6F6F2] text-[#141D18]'
                        : 'bg-[#1A3124] text-[#F6F6F2]'
                    }`}
                  >
                    {activeSocialCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Content Body — Generous Breathing Room */}
        <div className="custom-scroll flex-1 space-y-5 overflow-y-auto px-4 py-2.5 sm:px-6">
          {activeTab === 'tree' && (
            <>
              {/* Owner Name */}
              <div>
                <label
                  htmlFor="tree-owner-name"
                  className="block text-[13px] font-medium text-[#2A352E]"
                >
                  {lang === 'es' ? 'Tu nombre' : 'Your name'}
                </label>
                <input
                  id="tree-owner-name"
                  type="text"
                  maxLength={60}
                  value={ownerName}
                  onFocus={() => onChangeFocus('full')}
                  onChange={(e) => {
                    onChangeName(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder={lang === 'es' ? 'Ej. Cronos' : 'e.g. Cronos'}
                  className="mt-1.5 w-full rounded-xl border border-[#17211B]/18 bg-[#F6F6F2] px-4 py-3 text-base text-[#17211B] placeholder:text-[#8A928B] focus:border-[#1A3124] focus:outline-none"
                />
              </div>

              {/* Tree Style: Ceramic Classic vs Minecraft Voxel */}
              <div>
                <div className="mb-2 flex items-center gap-2 text-[13px]">
                  <span className="font-medium text-[#2A352E]">
                    {lang === 'es' ? 'Estilo' : 'Style'}
                  </span>
                  <span className="text-[#6B746D]">
                    {config.style === 'minecraft'
                      ? 'Minecraft (Vóxel)'
                      : lang === 'es'
                        ? 'Cerámica (Clásico)'
                        : 'Glazed Ceramic'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onChangeFocus('full');
                      onChangeConfig({
                        style: 'ceramic',
                        baseStyle: config.baseStyle === 'minecraft' ? 'terrazzo' : config.baseStyle,
                      });
                    }}
                    className={`flex min-h-[56px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                      config.style === 'ceramic'
                        ? 'bg-[#141D18] text-[#F6F6F2]'
                        : 'bg-[#E9E8E1] text-[#222B25] hover:bg-[#E1E0D8]'
                    }`}
                  >
                    <Sparkles className="h-5 w-5 shrink-0" strokeWidth={1.6} />
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold">
                        {lang === 'es' ? 'Cerámica' : 'Ceramic'}
                      </div>
                      <div
                        className={`text-[11px] italic ${
                          config.style === 'ceramic' ? 'text-[#C8D0CA]' : 'text-[#626C64]'
                        }`}
                      >
                        {lang === 'es' ? 'esmalte brillante' : 'sculptural glaze'}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onChangeFocus('full');
                      onChangeConfig({
                        style: 'minecraft',
                        baseStyle: 'minecraft',
                      });
                    }}
                    className={`flex min-h-[56px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                      config.style === 'minecraft'
                        ? 'bg-[#141D18] text-[#F6F6F2]'
                        : 'bg-[#E9E8E1] text-[#222B25] hover:bg-[#E1E0D8]'
                    }`}
                  >
                    <Box className="h-5 w-5 shrink-0" strokeWidth={1.6} />
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold">Minecraft</div>
                      <div
                        className={`text-[11px] italic ${
                          config.style === 'minecraft' ? 'text-[#C8D0CA]' : 'text-[#626C64]'
                        }`}
                      >
                        {lang === 'es' ? 'bloques vóxel' : 'pixel voxel blocks'}
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Tree Glaze / Foliage Color */}
              <div>
                <div className="mb-2.5 flex items-center gap-2 text-[13px]">
                  <span className="font-medium text-[#2A352E]">
                    {lang === 'es' ? 'Color del árbol' : 'Tree color'}
                  </span>
                  <span className="text-[#6B746D]">{selectedColorLabel}</span>
                </div>
                <div className="flex flex-wrap gap-3">
                  {TREE_COLORS.map((swatch) => {
                    const active = config.treeColor === swatch.id;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() => {
                          onChangeFocus('full');
                          onChangeConfig({ treeColor: swatch.id });
                        }}
                        aria-label={swatch[lang]}
                        title={swatch[lang]}
                        className={`relative h-10 w-10 rounded-full transition-transform cursor-pointer ${
                          active
                            ? 'ring-2 ring-[#141D18] ring-offset-2 ring-offset-[#F6F6F2] scale-105'
                            : 'hover:scale-105'
                        }`}
                        style={{
                          backgroundColor: swatch.hex,
                          border:
                            swatch.id === 'cream' || swatch.id === 'snowwhite'
                              ? '1px solid rgba(23,33,27,0.22)'
                              : 'none',
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Topper (Zooms into the crown when selected!) */}
              <div>
                <div className="mb-2 flex items-center justify-between text-[13px]">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[#2A352E]">
                      {lang === 'es' ? 'Remate' : 'Topper'}
                    </span>
                    <span className="text-[#6B746D]">{selectedTopperLabel}</span>
                  </div>
                  <span className="text-[11px] text-[#727B74]">
                    {lang === 'es' ? 'Acerca la punta' : 'Zooms to top'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {TOPPER_OPTIONS.map((t) => {
                    const active = config.topper === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          onChangeFocus('topper');
                          onChangeConfig({ topper: t.id });
                        }}
                        className={`flex min-h-[56px] flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#141D18] text-[#F6F6F2]'
                            : 'bg-[#E9E8E1] text-[#222B25] hover:bg-[#E1E0D8]'
                        }`}
                      >
                        <TopperGlyph id={t.id} />
                        <span className="text-[12px] font-medium whitespace-nowrap">{t[lang]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {mode === 'create' && (
                <p className="rounded-xl bg-[#EAE9E2] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#4F5951]">
                  {lang === 'es'
                    ? 'Sin cuenta ni contraseña. Al crear tu árbol te daremos un código de acceso para volver a abrirlo desde cualquier dispositivo.'
                    : 'No account or password needed. We will give you a private access code to return from any device.'}
                </p>
              )}
            </>
          )}

          {activeTab === 'decor' && (
            <>
              {/* Fairy Lights (Zooms into branches) */}
              <div>
                <div className="mb-2 flex items-center gap-2 text-[13px]">
                  <span className="font-medium text-[#2A352E]">
                    {lang === 'es' ? 'Luces' : 'Lights'}
                  </span>
                  <span className="text-[#6B746D]">{selectedLightsLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {LIGHT_OPTIONS.map((opt) => {
                    const active = config.lights === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onChangeFocus('lights');
                          onChangeConfig({ lights: opt.id });
                        }}
                        className={`flex min-h-[60px] flex-col items-center justify-center gap-1.5 rounded-xl px-2.5 py-2.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#141D18] text-[#F6F6F2]'
                            : 'bg-[#E9E8E1] text-[#222B25] hover:bg-[#E1E0D8]'
                        }`}
                      >
                        <LightStrandGlyph colors={opt.colors} active={active} />
                        <span className="text-[12px] font-medium whitespace-nowrap">
                          {opt[lang]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ornaments (Zooms into branches) */}
              <div className="pb-1">
                <div className="mb-2 flex items-center gap-2 text-[13px]">
                  <span className="font-medium text-[#2A352E]">
                    {lang === 'es' ? 'Esferas y adornos' : 'Ornaments'}
                  </span>
                  <span className="text-[#6B746D]">{selectedOrnLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {ORNAMENT_OPTIONS.map((opt) => {
                    const active = config.ornaments === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onChangeFocus('lights');
                          onChangeConfig({ ornaments: opt.id });
                        }}
                        className={`flex min-h-[48px] items-center justify-between rounded-xl px-3.5 py-3 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#141D18] text-[#F6F6F2]'
                            : 'bg-[#E9E8E1] text-[#222B25] hover:bg-[#E1E0D8]'
                        }`}
                      >
                        <span className="text-[12px] font-medium whitespace-nowrap">
                          {opt[lang]}
                        </span>
                        <span className="flex items-center gap-1">
                          {opt.palette.slice(0, 3).map((hex, i) => (
                            <span
                              key={i}
                              className="h-3 w-3 rounded-full border border-black/15"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === 'scene' && (
            <>
              {/* Environment / Day, Night, Sunset, Aurora, Cabin (Pulls back to full view) */}
              <div>
                <div className="mb-2 flex items-center gap-2 text-[13px]">
                  <span className="font-medium text-[#2A352E]">
                    {lang === 'es' ? 'Fondo y hora' : 'Backdrop & Time'}
                  </span>
                  <span className="text-[#6B746D]">{selectedEnvLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {envList.map((envId) => {
                    const env = ENVIRONMENT_THEMES[envId];
                    const active = config.environment === envId;
                    return (
                      <button
                        key={envId}
                        type="button"
                        onClick={() => {
                          onChangeFocus('full');
                          onChangeConfig({ environment: envId });
                        }}
                        className={`flex min-h-[48px] items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#141D18] text-[#F6F6F2]'
                            : 'bg-[#E9E8E1] text-[#222B25] hover:bg-[#E1E0D8]'
                        }`}
                      >
                        <span
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-black/15"
                          style={{ backgroundColor: env.swatch }}
                        >
                          {env.isDark ? (
                            <Moon className="h-3.5 w-3.5 text-[#F6F6F2]" />
                          ) : (
                            <Sun className="h-3.5 w-3.5 text-[#3B332A]" />
                          )}
                        </span>
                        <span className="truncate text-[12px] font-medium">{env[lang]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Weather: Clear, Snowing, Blizzard, Gold Sparkles (Full view) */}
              <div>
                <div className="mb-2 flex items-center gap-2 text-[13px]">
                  <span className="font-medium text-[#2A352E]">
                    {lang === 'es' ? 'Clima y magia' : 'Weather & Effects'}
                  </span>
                  <span className="text-[#6B746D]">{selectedWeatherLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {WEATHER_OPTIONS.map((w) => {
                    const active = config.weather === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => {
                          onChangeFocus('full');
                          onChangeConfig({ weather: w.id });
                        }}
                        className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-2.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#141D18] text-[#F6F6F2]'
                            : 'bg-[#E9E8E1] text-[#222B25] hover:bg-[#E1E0D8]'
                        }`}
                      >
                        {w.id === 'sparkles' ? (
                          <Sparkles className="h-4 w-4" strokeWidth={1.7} />
                        ) : w.id === 'none' ? (
                          <Sun className="h-4 w-4" strokeWidth={1.7} />
                        ) : (
                          <CloudSnow className="h-4 w-4" strokeWidth={1.7} />
                        )}
                        <span className="text-[12px] font-medium whitespace-nowrap">{w[lang]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pedestal / Base (Zooms down to the pedestal!) */}
              <div className="pb-1">
                <div className="mb-2 flex items-center justify-between text-[13px]">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[#2A352E]">
                      {lang === 'es' ? 'Base del árbol' : 'Tree Base'}
                    </span>
                    <span className="text-[#6B746D]">{selectedBaseLabel}</span>
                  </div>
                  <span className="text-[11px] text-[#727B74]">
                    {lang === 'es' ? 'Acerca la base' : 'Zooms to base'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {BASE_OPTIONS.map((b) => {
                    const active = config.baseStyle === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          onChangeFocus('base');
                          onChangeConfig({ baseStyle: b.id });
                        }}
                        className={`flex min-h-[48px] items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#141D18] text-[#F6F6F2]'
                            : 'bg-[#E9E8E1] text-[#222B25] hover:bg-[#E1E0D8]'
                        }`}
                      >
                        <span
                          className="h-5 w-5 shrink-0 rounded-full border border-black/15"
                          style={{ backgroundColor: b.swatch }}
                        />
                        <span className="truncate text-[12px] font-medium">{b[lang]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === 'social' && (
            <div className="space-y-3 pb-2">
              <div className="flex items-start gap-2.5 rounded-xl bg-[#EAE9E2] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#3D4740]">
                <Share2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1A3124]" />
                <p>
                  {lang === 'es'
                    ? 'Cuelga tus redes sociales como adornos 3D en el árbol. Quienes entren podrán dar clic en los logos para ir directo a tu perfil.'
                    : 'Hang your social profiles as 3D medallion ornaments on your tree. Visitors can tap them to visit your links.'}
                </p>
              </div>

              <div className="space-y-2.5">
                {SOCIAL_PLATFORMS.map((platform) => {
                  const rawVal = socialDrafts[platform.id] ?? '';
                  const savedUrl = config.socialLinks?.[platform.id];
                  const isConnected = Boolean(savedUrl);

                  return (
                    <div
                      key={platform.id}
                      className="flex items-center gap-2.5 rounded-xl border border-[#17211B]/12 bg-[#FFFFFF]/70 px-3 py-2"
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white shadow-sm"
                        style={{ backgroundColor: platform.color }}
                        aria-hidden="true"
                      >
                        {platform.id === 'instagram'
                          ? 'IG'
                          : platform.id === 'tiktok'
                            ? 'TT'
                            : platform.id === 'facebook'
                              ? 'f'
                              : platform.id === 'whatsapp'
                                ? 'WA'
                                : platform.id === 'x'
                                  ? 'X'
                                  : platform.id === 'telegram'
                                    ? 'TG'
                                    : 'YT'}
                      </span>

                      <div className="min-w-0 flex-1">
                        <label
                          htmlFor={`social-input-${platform.id}`}
                          className="flex items-center justify-between text-[11px] font-semibold text-[#3C463F]"
                        >
                          <span>{platform.label}</span>
                          {isConnected && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#1F7A54]">
                              <Check className="h-3 w-3" />
                              {lang === 'es' ? 'En el árbol' : 'On tree'}
                            </span>
                          )}
                        </label>
                        <input
                          id={`social-input-${platform.id}`}
                          type="text"
                          value={rawVal}
                          onFocus={() => onChangeFocus('lights')}
                          onChange={(e) => handleSocialInputChange(platform.id, e.target.value)}
                          placeholder={platform.placeholder}
                          className="mt-0.5 w-full bg-transparent text-base text-[#17211B] placeholder:text-[#8E9690] focus:outline-none"
                        />
                      </div>

                      {rawVal && (
                        <button
                          type="button"
                          onClick={() => handleSocialInputChange(platform.id, '')}
                          aria-label={`Quitar ${platform.label}`}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#6B746D] hover:bg-[#17211B]/8 hover:text-[#17211B] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {displayedError && (
            <p className="rounded-xl bg-[#A42E22]/10 px-3.5 py-2.5 text-xs font-medium text-[#8B2318]">
              {displayedError}
            </p>
          )}
        </div>

        {/* Sleek Sticky Footer CTA (compact so options have maximum room on small screens) */}
        <div className="shrink-0 border-t border-[#17211B]/8 bg-[#F6F6F2] px-4 py-3 sm:px-6">
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-full bg-[#1A3124] px-6 py-3 text-[15px] font-semibold text-[#F6F6F2] transition-colors hover:bg-[#223F2F] disabled:opacity-60 cursor-pointer"
          >
            {saving
              ? lang === 'es'
                ? 'Guardando tu árbol...'
                : 'Saving your tree...'
              : mode === 'create'
                ? lang === 'es'
                  ? 'Crear mi árbol · Gratis'
                  : 'Create my tree · Free'
                : lang === 'es'
                  ? 'Guardar cambios'
                  : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
