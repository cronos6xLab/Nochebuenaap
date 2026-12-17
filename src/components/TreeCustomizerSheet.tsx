import { useState } from 'react';
import {
  Box,
  CloudSnow,
  Flower2,
  Heart,
  Moon,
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
  TOPPER_OPTIONS,
  TREE_COLORS,
  WEATHER_OPTIONS,
  type EnvironmentId,
  type Language,
  type TopperId,
  type TreeConfig,
} from '../types/tree';
import { validateTreeOwnerName } from '../utils/treeLogic';

interface TreeCustomizerSheetProps {
  mode: 'create' | 'edit';
  lang: Language;
  ownerName: string;
  config: TreeConfig;
  saving: boolean;
  errorMessage?: string | null;
  onChangeName: (name: string) => void;
  onChangeConfig: (patch: Partial<TreeConfig>) => void;
  onSubmit: () => void;
  onClose: () => void;
}

type CustomizerTab = 'tree' | 'decor' | 'scene';

function TopperGlyph({ id }: { id: TopperId }) {
  if (id === 'star') return <Star className="h-5 w-5" strokeWidth={1.6} />;
  if (id === 'heart') return <Heart className="h-5 w-5" strokeWidth={1.6} />;
  if (id === 'moon') return <Moon className="h-5 w-5" strokeWidth={1.6} />;
  if (id === 'flower') return <Flower2 className="h-5 w-5" strokeWidth={1.6} />;
  // Diamond / Rombo custom geometric SVG matching reference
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
  saving,
  errorMessage,
  onChangeName,
  onChangeConfig,
  onSubmit,
  onClose,
}: TreeCustomizerSheetProps) {
  const [activeTab, setActiveTab] = useState<CustomizerTab>('tree');
  const [localError, setLocalError] = useState<string | null>(null);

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

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateTreeOwnerName(ownerName, lang);
    if (!check.valid) {
      setLocalError(check.error ?? null);
      setActiveTab('tree');
      return;
    }
    setLocalError(null);
    onSubmit();
  };

  const envList: EnvironmentId[] = ['studio', 'night', 'sunset', 'aurora', 'cabin'];
  const displayedError = localError || errorMessage;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-0 sm:px-4"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'create' ? 'Crea tu árbol' : 'Personaliza tu árbol'}
    >
      <form
        onSubmit={handleFormSubmit}
        className="flex max-h-[56vh] sm:max-h-[53vh] w-full max-w-[540px] flex-col rounded-t-[28px] border border-[#17211B]/10 bg-[#F6F6F2] text-[#17211B] shadow-[0_-12px_40px_rgba(16,24,18,0.14)]"
      >
        {/* Drag handle & Header */}
        <div className="shrink-0 px-6 pt-3 pb-3">
          <div className="mx-auto mb-3 h-1 w-11 rounded-full bg-[#17211B]/18" />
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-editorial text-[28px] leading-tight font-medium tracking-tight text-[#17211B]">
                {mode === 'create'
                  ? lang === 'es'
                    ? 'Crea tu árbol'
                    : 'Create your tree'
                  : lang === 'es'
                    ? 'Personaliza tu árbol'
                    : 'Customize your tree'}
              </h2>
              <p className="mt-0.5 text-[13px] text-[#5B645D]">
                {lang === 'es'
                  ? 'Elige cómo se ve. Lo puedes cambiar cuando quieras.'
                  : 'Choose how it looks. You can change it anytime.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'es' ? 'Cerrar' : 'Close'}
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#3D4740] transition-colors hover:bg-[#17211B]/8 cursor-pointer"
            >
              <X className="h-5 w-5" strokeWidth={1.7} />
            </button>
          </div>

          {/* Section Tabs */}
          <div className="mt-3.5 grid grid-cols-3 gap-1 rounded-xl bg-[#EAE9E2] p-1">
            {(
              [
                { id: 'tree', es: 'Árbol y estilo', en: 'Tree & Style' },
                { id: 'decor', es: 'Luces y adornos', en: 'Lights & Trim' },
                { id: 'scene', es: 'Fondo y clima', en: 'Scene & Base' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#141D18] text-[#F6F6F2]'
                    : 'text-[#4B554E] hover:text-[#17211B]'
                }`}
              >
                {tab[lang]}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="custom-scroll flex-1 space-y-5 overflow-y-auto px-6 py-2">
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
                  onChange={(e) => {
                    onChangeName(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder={lang === 'es' ? 'Ej. Paola Falcón' : 'e.g. Clara Bennett'}
                  className="mt-1.5 w-full rounded-xl border border-[#17211B]/18 bg-[#F6F6F2] px-4 py-3 text-[15px] text-[#17211B] placeholder:text-[#8A928B] focus:border-[#1A3124] focus:outline-none"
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
                    onClick={() =>
                      onChangeConfig({
                        style: 'ceramic',
                        baseStyle: config.baseStyle === 'minecraft' ? 'terrazzo' : config.baseStyle,
                      })
                    }
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-colors cursor-pointer ${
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
                    onClick={() =>
                      onChangeConfig({
                        style: 'minecraft',
                        baseStyle: 'minecraft',
                      })
                    }
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-colors cursor-pointer ${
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
                    {lang === 'es' ? 'Esmalte' : 'Glaze'}
                  </span>
                  <span className="text-[#6B746D]">{selectedColorLabel}</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {TREE_COLORS.map((swatch) => {
                    const active = config.treeColor === swatch.id;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() => onChangeConfig({ treeColor: swatch.id })}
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
                            swatch.id === 'cream' ? '1px solid rgba(23,33,27,0.18)' : 'none',
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Topper */}
              <div>
                <div className="mb-2 flex items-center gap-2 text-[13px]">
                  <span className="font-medium text-[#2A352E]">
                    {lang === 'es' ? 'Remate' : 'Topper'}
                  </span>
                  <span className="text-[#6B746D]">{selectedTopperLabel}</span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {TOPPER_OPTIONS.map((t) => {
                    const active = config.topper === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onChangeConfig({ topper: t.id })}
                        className={`flex flex-col items-center justify-center gap-1.5 rounded-xl py-3 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#141D18] text-[#F6F6F2]'
                            : 'bg-[#E9E8E1] text-[#222B25] hover:bg-[#E1E0D8]'
                        }`}
                      >
                        <TopperGlyph id={t.id} />
                        <span className="text-[11px] font-medium whitespace-nowrap">{t[lang]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {activeTab === 'decor' && (
            <>
              {/* Fairy Lights */}
              <div>
                <div className="mb-2 flex items-center gap-2 text-[13px]">
                  <span className="font-medium text-[#2A352E]">
                    {lang === 'es' ? 'Luces' : 'Lights'}
                  </span>
                  <span className="text-[#6B746D]">{selectedLightsLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {LIGHT_OPTIONS.map((opt) => {
                    const active = config.lights === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeConfig({ lights: opt.id })}
                        className={`flex flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-3 transition-colors cursor-pointer ${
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

              {/* Ornaments */}
              <div>
                <div className="mb-2 flex items-center gap-2 text-[13px]">
                  <span className="font-medium text-[#2A352E]">
                    {lang === 'es' ? 'Esferas y adornos' : 'Ornaments'}
                  </span>
                  <span className="text-[#6B746D]">{selectedOrnLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {ORNAMENT_OPTIONS.map((opt) => {
                    const active = config.ornaments === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeConfig({ ornaments: opt.id })}
                        className={`flex items-center justify-between rounded-xl px-3.5 py-3 transition-colors cursor-pointer ${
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
              {/* Environment / Day, Night, Sunset, Aurora, Cabin */}
              <div>
                <div className="mb-2 flex items-center gap-2 text-[13px]">
                  <span className="font-medium text-[#2A352E]">
                    {lang === 'es' ? 'Fondo y hora' : 'Backdrop & Time'}
                  </span>
                  <span className="text-[#6B746D]">{selectedEnvLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {envList.map((envId) => {
                    const env = ENVIRONMENT_THEMES[envId];
                    const active = config.environment === envId;
                    return (
                      <button
                        key={envId}
                        type="button"
                        onClick={() => onChangeConfig({ environment: envId })}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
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

              {/* Weather: Clear, Snowing, Blizzard, Gold Sparkles */}
              <div>
                <div className="mb-2 flex items-center gap-2 text-[13px]">
                  <span className="font-medium text-[#2A352E]">
                    {lang === 'es' ? 'Clima y magia' : 'Weather & Effects'}
                  </span>
                  <span className="text-[#6B746D]">{selectedWeatherLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {WEATHER_OPTIONS.map((w) => {
                    const active = config.weather === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => onChangeConfig({ weather: w.id })}
                        className={`flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2.5 transition-colors cursor-pointer ${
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
                        <span className="text-[11px] font-medium whitespace-nowrap">{w[lang]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pedestal / Base */}
              <div>
                <div className="mb-2 flex items-center gap-2 text-[13px]">
                  <span className="font-medium text-[#2A352E]">
                    {lang === 'es' ? 'Base del árbol' : 'Tree Base'}
                  </span>
                  <span className="text-[#6B746D]">{selectedBaseLabel}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {BASE_OPTIONS.map((b) => {
                    const active = config.baseStyle === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onChangeConfig({ baseStyle: b.id })}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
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

          {displayedError && (
            <p className="rounded-xl bg-[#A42E22]/10 px-3.5 py-2.5 text-xs font-medium text-[#8B2318]">
              {displayedError}
            </p>
          )}
        </div>

        {/* Sticky Footer CTA */}
        <div className="shrink-0 border-t border-[#17211B]/8 bg-[#F6F6F2] px-6 pt-3 pb-4">
          {mode === 'create' && (
            <p className="mb-3 rounded-xl bg-[#EAE9E2] px-3.5 py-2.5 text-[12px] leading-relaxed text-[#4F5951]">
              {lang === 'es'
                ? 'Sin cuenta ni contraseña. Al crear tu árbol te daremos un código de acceso para volver a abrirlo desde cualquier dispositivo.'
                : 'No account or password needed. We will give you a private access code to return from any device.'}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-full bg-[#1A3124] px-6 py-3.5 text-[15px] font-semibold text-[#F6F6F2] transition-colors hover:bg-[#223F2F] disabled:opacity-60 cursor-pointer"
          >
            {saving
              ? lang === 'es'
                ? 'Guardando tu árbol...'
                : 'Saving your tree...'
              : mode === 'create'
                ? lang === 'es'
                  ? 'Crear mi árbol'
                  : 'Create my tree'
                : lang === 'es'
                  ? 'Guardar cambios'
                  : 'Save changes'}
          </button>

          {mode === 'create' && (
            <p className="mt-2 text-center text-[12px] text-[#6B746D]">
              {lang === 'es' ? 'Gratis, sin crear cuenta.' : 'Free, no sign-up required.'}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
