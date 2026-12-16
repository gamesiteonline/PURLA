import React, { useMemo, useState } from 'react';
import { Heart, Search, Sparkles, Star } from 'lucide-react';
import {
  PURLA_EMOJIS,
  PURLA_STICKERS,
  findPlushEmojiByToken,
  type PlushArtworkKind,
  type PlushEmojiCategory,
  type PlushEmojiItem,
  type PlushStickerItem,
} from '../../../packages/shared-utils';

/**
 * Custom 3D-sculpted plush vector artwork with pillow radial shading,
 * stitched rim highlights, and velvety drop shadows.
 * Never delegates to plain system Unicode characters.
 */
export function PlushArtwork({
  kind,
  size = 28,
  className = '',
}: {
  kind: PlushArtworkKind;
  size?: number;
  className?: string;
}) {
  const uid = React.useId().replace(/:/g, '');

  const renderShape = () => {
    switch (kind) {
      case 'heart_raspberry':
      case 'heart_coral':
      case 'heart_lavender':
      case 'heart_sparkle': {
        const c1 =
          kind === 'heart_coral'
            ? '#FFB2C8'
            : kind === 'heart_lavender'
              ? '#D4C5EE'
              : '#FF7BB2';
        const c2 =
          kind === 'heart_coral'
            ? '#DF5F87'
            : kind === 'heart_lavender'
              ? '#846EB2'
              : '#A82E62';
        return (
          <>
            <defs>
              <radialGradient id={`g-${uid}`} cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor={c1} />
                <stop offset="65%" stopColor={c2} />
                <stop offset="100%" stopColor="#4A122B" />
              </radialGradient>
            </defs>
            <path
              d="M32 54 C32 54 10 40 10 23 C10 14 17 9 24 9 C28.5 9 31 11.5 32 14 C33 11.5 35.5 9 40 9 C47 9 54 14 54 23 C54 40 32 54 32 54 Z"
              fill={`url(#g-${uid})`}
              stroke="rgba(255,235,244,0.65)"
              strokeWidth="2"
            />
            <path
              d="M17 20 C17 15 21 13 24 14"
              fill="none"
              stroke="rgba(255,255,255,0.65)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {kind === 'heart_sparkle' && (
              <>
                <path d="M48 11 L50 15 L54 17 L50 19 L48 23 L46 19 L42 17 L46 15 Z" fill="#FFF7DF" />
                <circle cx="15" cy="43" r="2.5" fill="#FFF7DF" />
              </>
            )}
          </>
        );
      }

      case 'face_smile':
      case 'face_laugh':
      case 'face_love':
      case 'face_cry':
      case 'face_wink': {
        return (
          <>
            <defs>
              <radialGradient id={`g-${uid}`} cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#FFE1AC" />
                <stop offset="68%" stopColor="#F0AE5A" />
                <stop offset="100%" stopColor="#B86B26" />
              </radialGradient>
            </defs>
            <circle cx="32" cy="32" r="23" fill={`url(#g-${uid})`} stroke="rgba(255,247,232,0.75)" strokeWidth="2" />
            <ellipse cx="19" cy="36" rx="4" ry="2.4" fill="rgba(232,87,128,0.48)" />
            <ellipse cx="45" cy="36" rx="4" ry="2.4" fill="rgba(232,87,128,0.48)" />
            {kind === 'face_love' ? (
              <>
                <path d="M18 28 C18 24 23 24 24 27 C25 24 30 24 30 28 C30 32 24 35 24 35 C24 35 18 32 18 28 Z" fill="#C93B6B" />
                <path d="M34 28 C34 24 39 24 40 27 C41 24 46 24 46 28 C46 32 40 35 40 35 C40 35 34 32 34 28 Z" fill="#C93B6B" />
                <path d="M23 41 Q32 49 41 41" fill="none" stroke="#4D2114" strokeWidth="3" strokeLinecap="round" />
              </>
            ) : kind === 'face_laugh' ? (
              <>
                <path d="M18 27 Q22 22 26 27" fill="none" stroke="#4D2114" strokeWidth="3" strokeLinecap="round" />
                <path d="M38 27 Q42 22 46 27" fill="none" stroke="#4D2114" strokeWidth="3" strokeLinecap="round" />
                <path d="M20 36 Q32 50 44 36 Z" fill="#7D2337" stroke="#4D2114" strokeWidth="2" />
                <ellipse cx="13" cy="34" rx="3" ry="4" fill="#8CD7FF" />
                <ellipse cx="51" cy="34" rx="3" ry="4" fill="#8CD7FF" />
              </>
            ) : kind === 'face_cry' ? (
              <>
                <circle cx="23" cy="28" r="3.4" fill="#3B1A13" />
                <circle cx="41" cy="28" r="3.4" fill="#3B1A13" />
                <circle cx="22" cy="27" r="1.2" fill="#FFF" />
                <circle cx="40" cy="27" r="1.2" fill="#FFF" />
                <ellipse cx="21" cy="36" rx="2.5" ry="4.5" fill="#85D2FF" />
                <ellipse cx="43" cy="36" rx="2.5" ry="4.5" fill="#85D2FF" />
                <path d="M25 44 Q32 39 39 44" fill="none" stroke="#4D2114" strokeWidth="2.8" strokeLinecap="round" />
              </>
            ) : kind === 'face_wink' ? (
              <>
                <circle cx="23" cy="28" r="3" fill="#3B1A13" />
                <path d="M37 28 Q41 24 45 28" fill="none" stroke="#3B1A13" strokeWidth="3" strokeLinecap="round" />
                <path d="M23 39 Q32 47 41 39" fill="none" stroke="#4D2114" strokeWidth="3" strokeLinecap="round" />
              </>
            ) : (
              <>
                <path d="M19 28 Q23 24 27 28" fill="none" stroke="#4D2114" strokeWidth="3" strokeLinecap="round" />
                <path d="M37 28 Q41 24 45 28" fill="none" stroke="#4D2114" strokeWidth="3" strokeLinecap="round" />
                <path d="M22 39 Q32 47 42 39" fill="none" stroke="#4D2114" strokeWidth="3" strokeLinecap="round" />
              </>
            )}
          </>
        );
      }

      case 'teddy_cocoa':
      case 'teddy_pink': {
        const fur = kind === 'teddy_pink' ? '#F388AB' : '#B77856';
        const dark = kind === 'teddy_pink' ? '#9B3A61' : '#6A3F2B';
        const muzzle = kind === 'teddy_pink' ? '#FCE4EC' : '#F4D9C6';
        return (
          <>
            <defs>
              <radialGradient id={`g-${uid}`} cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor={fur} />
                <stop offset="100%" stopColor={dark} />
              </radialGradient>
            </defs>
            <circle cx="17" cy="18" r="8" fill={`url(#g-${uid})`} stroke="rgba(255,240,232,0.5)" strokeWidth="1.5" />
            <circle cx="47" cy="18" r="8" fill={`url(#g-${uid})`} stroke="rgba(255,240,232,0.5)" strokeWidth="1.5" />
            <circle cx="17" cy="18" r="4" fill={muzzle} />
            <circle cx="47" cy="18" r="4" fill={muzzle} />
            <circle cx="32" cy="34" r="20" fill={`url(#g-${uid})`} stroke="rgba(255,240,232,0.65)" strokeWidth="2" />
            <ellipse cx="32" cy="40" rx="9" ry="7" fill={muzzle} />
            <circle cx="24" cy="30" r="2.6" fill="#2A1215" />
            <circle cx="40" cy="30" r="2.6" fill="#2A1215" />
            <ellipse cx="32" cy="37" rx="3.4" ry="2.4" fill="#3B1A1E" />
            <path d="M29 42 Q32 45 35 42" fill="none" stroke="#3B1A1E" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      }

      case 'bunny_cream':
      case 'kitty_plum': {
        const isBunny = kind === 'bunny_cream';
        return (
          <>
            <defs>
              <radialGradient id={`g-${uid}`} cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor={isBunny ? '#FFFDFB' : '#B57B96'} />
                <stop offset="100%" stopColor={isBunny ? '#DEC3B4' : '#4C1B34'} />
              </radialGradient>
            </defs>
            {isBunny ? (
              <>
                <ellipse cx="22" cy="16" rx="5.5" ry="12" fill={`url(#g-${uid})`} stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" />
                <ellipse cx="42" cy="16" rx="5.5" ry="12" fill={`url(#g-${uid})`} stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" />
                <ellipse cx="22" cy="17" rx="2.5" ry="7" fill="#F18BA7" />
                <ellipse cx="42" cy="17" rx="2.5" ry="7" fill="#F18BA7" />
              </>
            ) : (
              <>
                <polygon points="13,28 16,10 29,21" fill={`url(#g-${uid})`} />
                <polygon points="51,28 48,10 35,21" fill={`url(#g-${uid})`} />
              </>
            )}
            <circle cx="32" cy="37" r="18" fill={`url(#g-${uid})`} stroke="rgba(255,244,238,0.65)" strokeWidth="2" />
            <circle cx="25" cy="34" r="2.6" fill="#2A1019" />
            <circle cx="39" cy="34" r="2.6" fill="#2A1019" />
            <ellipse cx="32" cy="39" rx="3" ry="2" fill="#E96E94" />
            <path d="M29 42 Q32 45 35 42" fill="none" stroke="#4D2130" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      }

      case 'star_gold':
      case 'crown_plush': {
        return (
          <>
            <defs>
              <radialGradient id={`g-${uid}`} cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#FFF0B8" />
                <stop offset="65%" stopColor="#E6AE3F" />
                <stop offset="100%" stopColor="#9A6414" />
              </radialGradient>
            </defs>
            {kind === 'crown_plush' ? (
              <path
                d="M12 46 L10 22 L22 32 L32 16 L42 32 L54 22 L52 46 Z"
                fill={`url(#g-${uid})`}
                stroke="rgba(255,250,224,0.8)"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            ) : (
              <path
                d="M32 9 L39 23 L54 25 L43 36 L46 51 L32 44 L18 51 L21 36 L10 25 L25 23 Z"
                fill={`url(#g-${uid})`}
                stroke="rgba(255,250,224,0.8)"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            )}
          </>
        );
      }

      case 'flower_cherry':
      case 'rose_velvet': {
        return (
          <>
            <defs>
              <radialGradient id={`g-${uid}`} cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor={kind === 'rose_velvet' ? '#FF7BA8' : '#FFD9E7'} />
                <stop offset="100%" stopColor={kind === 'rose_velvet' ? '#8B1F48' : '#C95A87'} />
              </radialGradient>
            </defs>
            {[0, 72, 144, 216, 288].map((deg) => (
              <circle
                key={deg}
                cx={32 + Math.cos((deg * Math.PI) / 180) * 13}
                cy={32 + Math.sin((deg * Math.PI) / 180) * 13}
                r="10"
                fill={`url(#g-${uid})`}
                stroke="rgba(255,244,248,0.6)"
                strokeWidth="1.4"
              />
            ))}
            <circle cx="32" cy="32" r="7" fill="#FFE6A3" stroke="#C9882C" strokeWidth="1.5" />
          </>
        );
      }

      case 'gift_plush':
      case 'ribbon_pink':
      case 'confetti_burst':
      case 'clap_plush':
      case 'gem_lavender':
      default: {
        return (
          <>
            <defs>
              <radialGradient id={`g-${uid}`} cx="35%" cy="28%" r="72%">
                <stop offset="0%" stopColor={kind === 'gem_lavender' ? '#EAE0FF' : '#FFB8D0'} />
                <stop offset="100%" stopColor={kind === 'gem_lavender' ? '#6D54A3' : '#AE2D60'} />
              </radialGradient>
            </defs>
            {kind === 'gem_lavender' ? (
              <polygon
                points="20,16 44,16 54,29 32,53 10,29"
                fill={`url(#g-${uid})`}
                stroke="rgba(255,255,255,0.75)"
                strokeWidth="2"
              />
            ) : kind === 'ribbon_pink' ? (
              <>
                <ellipse cx="21" cy="28" rx="11" ry="8" fill={`url(#g-${uid})`} stroke="rgba(255,240,246,0.7)" strokeWidth="1.5" />
                <ellipse cx="43" cy="28" rx="11" ry="8" fill={`url(#g-${uid})`} stroke="rgba(255,240,246,0.7)" strokeWidth="1.5" />
                <path d="M27 33 L19 52 L28 48 Z" fill="#C94E83" />
                <path d="M37 33 L45 52 L36 48 Z" fill="#C94E83" />
                <circle cx="32" cy="29" r="6" fill="#FF89B4" stroke="white" strokeWidth="1.5" />
              </>
            ) : kind === 'confetti_burst' ? (
              <>
                <polygon points="15,49 27,21 43,37" fill={`url(#g-${uid})`} stroke="rgba(255,245,235,0.8)" strokeWidth="2" />
                <circle cx="44" cy="18" r="4" fill="#FFD97D" />
                <circle cx="51" cy="30" r="3.2" fill="#90E0EF" />
                <circle cx="32" cy="13" r="3" fill="#FF8FB7" />
              </>
            ) : (
              <>
                <rect x="14" y="24" width="36" height="28" rx="7" fill={`url(#g-${uid})`} stroke="rgba(255,240,246,0.7)" strokeWidth="2" />
                <rect x="11" y="18" width="42" height="9" rx="4" fill="#FF8BB3" stroke="rgba(255,240,246,0.7)" strokeWidth="1.5" />
                <rect x="29" y="18" width="6" height="34" fill="#FFF3E5" />
              </>
            )}
          </>
        );
      }
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`inline-block shrink-0 drop-shadow-[0_4px_6px_rgba(24,4,14,0.45)] ${className}`}
      aria-hidden="true"
    >
      {renderShape()}
    </svg>
  );
}

/**
 * Renders either custom PURLA 3D artwork if mapped from reaction/message token,
 * or graceful fallback pill if external Unicode was already stored.
 */
export function PlushEmojiGlyph({ token, size = 22 }: { token: string; size?: number }) {
  const mapped = findPlushEmojiByToken(token);
  if (mapped) {
    return <PlushArtwork kind={mapped.artwork} size={size} />;
  }
  return <PlushArtwork kind="heart_raspberry" size={size} />;
}

export function PlushReaction({
  emojiToken,
  count,
  active,
  onClick,
}: {
  emojiToken: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`plush-btn inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
        active
          ? 'plush-medallion'
          : 'plush-cushion text-[#321323] dark:text-[#F7E8DC]'
      }`}
    >
      <PlushEmojiGlyph token={emojiToken} size={18} />
      <span className="font-mono-tabular">{count}</span>
    </button>
  );
}

const CATEGORIES: Array<{ id: 'all' | 'favorites' | 'recent' | PlushEmojiCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'recent', label: 'Recent' },
  { id: 'hearts', label: 'Hearts' },
  { id: 'faces', label: 'Faces' },
  { id: 'animals', label: 'Teddy & Pets' },
  { id: 'celebration', label: 'Celebrate' },
  { id: 'nature', label: 'Flowers' },
  { id: 'gifts', label: 'Gifts' },
];

export function PlushEmojiPicker({
  onSelectEmoji,
  onSelectSticker,
  initialMode = 'emojis',
}: {
  onSelectEmoji: (item: PlushEmojiItem) => void;
  onSelectSticker?: (sticker: PlushStickerItem) => void;
  initialMode?: 'emojis' | 'stickers';
}) {
  const [tab, setTab] = useState<'emojis' | 'stickers'>(initialMode);
  const [category, setCategory] = useState<'all' | 'favorites' | 'recent' | PlushEmojiCategory>('all');
  const [stickerPack, setStickerPack] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [recentIds, setRecentIds] = useState<string[]>(['heart_raspberry', 'teddy_cocoa', 'face_love', 'confetti_burst']);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(['heart_raspberry', 'teddy_cocoa', 'star_gold']);

  const frequentEmojis = useMemo(
    () => [...PURLA_EMOJIS].sort((a, b) => b.popularScore - a.popularScore).slice(0, 6),
    []
  );

  const filteredEmojis = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PURLA_EMOJIS.filter((item) => {
      if (category === 'favorites' && !favoriteIds.includes(item.id)) return false;
      if (category === 'recent' && !recentIds.includes(item.id)) return false;
      if (
        category !== 'all' &&
        category !== 'favorites' &&
        category !== 'recent' &&
        item.category !== category
      ) {
        return false;
      }
      if (q) {
        return item.label.toLowerCase().includes(q) || item.keywords.some((k) => k.includes(q));
      }
      return true;
    });
  }, [category, query, favoriteIds, recentIds]);

  const filteredStickers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PURLA_STICKERS.filter((s) => {
      if (stickerPack !== 'all' && s.packId !== stickerPack) return false;
      if (q && !s.label.toLowerCase().includes(q) && !s.caption.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [stickerPack, query]);

  const handleChooseEmoji = (item: PlushEmojiItem) => {
    setRecentIds((prev) => [item.id, ...prev.filter((id) => id !== item.id)].slice(0, 8));
    onSelectEmoji(item);
  };

  const toggleFavorite = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setFavoriteIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="plush-animate-pop w-full rounded-3xl plush-panel p-3.5 space-y-3">
      {/* Header Row: Mode Switch + Search */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-1 rounded-2xl plush-felt-inset">
          <button
            type="button"
            onClick={() => setTab('emojis')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              tab === 'emojis' ? 'plush-medallion' : 'text-[#623D4E] dark:text-[#E3C7D3]'
            }`}
          >
            <Heart className="w-3.5 h-3.5" /> Plush Emojis
          </button>
          {onSelectSticker && (
            <button
              type="button"
              onClick={() => setTab('stickers')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'stickers' ? 'plush-medallion' : 'text-[#623D4E] dark:text-[#E3C7D3]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Sticker Packs
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full plush-felt-inset flex-1 min-w-[160px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-[#DF6698] shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tab === 'emojis' ? 'Search plush emojis...' : 'Search stickers...'}
            className="flex-1 bg-transparent text-xs outline-none text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6]"
          />
        </div>
      </div>

      {tab === 'emojis' ? (
        <>
          {/* Frequently Used Strip */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-[11px] font-semibold text-[#886173] dark:text-[#B994A6] shrink-0">Frequent</span>
            <div className="flex items-center gap-1.5">
              {frequentEmojis.map((item) => (
                <button
                  key={`freq-${item.id}`}
                  type="button"
                  onClick={() => handleChooseEmoji(item)}
                  title={item.label}
                  className="p-1.5 rounded-2xl plush-cushion plush-btn cursor-pointer"
                >
                  <PlushArtwork kind={item.artwork} size={24} />
                </button>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                  category === c.id
                    ? 'plush-medallion'
                    : 'plush-felt-inset text-[#623D4E] dark:text-[#E3C7D3]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Grid */}
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-52 overflow-y-auto pr-1">
            {filteredEmojis.map((item) => {
              const isFav = favoriteIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleChooseEmoji(item)}
                  onKeyDown={(e) => e.key === 'Enter' && handleChooseEmoji(item)}
                  title={item.label}
                  className="group relative p-2 rounded-2xl plush-cushion plush-btn flex flex-col items-center gap-1 cursor-pointer"
                >
                  <button
                    type="button"
                    aria-label={isFav ? 'Remove favorite emoji' : 'Favorite emoji'}
                    onClick={(e) => toggleFavorite(e, item.id)}
                    className={`absolute top-1 right-1 p-0.5 rounded-full transition-opacity cursor-pointer ${
                      isFav ? 'opacity-100 text-[#F18BA7]' : 'opacity-0 group-hover:opacity-100 text-[#B994A6]'
                    }`}
                  >
                    <Star className={`w-3 h-3 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                  <PlushArtwork kind={item.artwork} size={32} />
                  <span className="text-[10px] text-center truncate w-full opacity-80">{item.label.split(' ')[0]}</span>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <PlushStickerPicker
          stickers={filteredStickers}
          pack={stickerPack}
          onChangePack={setStickerPack}
          onSelect={(stk) => onSelectSticker?.(stk)}
        />
      )}
    </div>
  );
}

export function PlushStickerPicker({
  stickers,
  pack,
  onChangePack,
  onSelect,
}: {
  stickers: PlushStickerItem[];
  pack: string;
  onChangePack: (p: string) => void;
  onSelect: (sticker: PlushStickerItem) => void;
}) {
  const packs = [
    { id: 'all', label: 'All Packs' },
    { id: 'cozy_teddy', label: 'Cozy Teddy' },
    { id: 'velvet_hearts', label: 'Velvet Hearts' },
    { id: 'celebration', label: 'Celebration' },
  ];

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {packs.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onChangePack(p.id)}
            className={`px-3 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              pack === p.id ? 'plush-medallion' : 'plush-felt-inset text-[#623D4E] dark:text-[#E3C7D3]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto pr-1">
        {stickers.map((s) => {
          const mat =
            s.bgTone === 'fur'
              ? 'plush-mat-fur'
              : s.bgTone === 'satin'
                ? 'plush-mat-satin text-[#321323]'
                : s.bgTone === 'embroidery'
                  ? 'plush-mat-embroidery text-white'
                  : 'plush-cushion text-[#321323] dark:text-[#F7E8DC]';
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelect(s)}
              className={`rounded-2xl p-3 plush-btn flex flex-col items-center gap-1.5 cursor-pointer ${mat}`}
            >
              <PlushArtwork kind={s.artwork} size={46} />
              <span className="text-xs font-bold truncate w-full text-center">{s.label}</span>
              <span className="text-[10px] opacity-80 truncate w-full text-center">{s.caption}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
