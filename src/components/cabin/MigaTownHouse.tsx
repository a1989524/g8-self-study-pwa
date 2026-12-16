import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Armchair,
  Award,
  ChevronDown,
  ChevronUp,
  FlipHorizontal2,
  Gift,
  Hammer,
  Heart,
  Home,
  Layers,
  Lock,
  Maximize2,
  Minus,
  Moon,
  Package,
  Plus,
  RotateCcw,
  Shirt,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  Sunset,
  Trash2,
  Trophy,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import type {
  AppStateV1,
  CabinItemDef,
  CabinSlotId,
  DollOutfitState,
  TownPlacement,
} from '../../core/types';
import {
  CABIN_CATALOG,
  CABIN_ITEM_BY_ID,
  cloneDefaultTownPlacements,
  DEFAULT_STAR_CABIN,
  getTownItemBaseWidthPx,
  MIGA_ROOM_BY_ID,
  MIGA_ROOMS_META,
  STARTER_CABIN_ITEM_IDS,
  type ExpandedCabinItemDef,
  type MigaRoomId,
} from '../../data/cabinCatalog';
import { evaluateAchievements } from '../../data/achievements';
import {
  DOLL_CHARACTER_BY_ID,
  DOLL_CHARACTERS,
  DOLL_WARDROBE_CATALOG,
  getDollOutfitForCharacter,
  getStarterWardrobeIds,
  isDollCharacterUnlocked,
  mapLegacyMascotItemsToWardrobe,
  type DollExpression,
} from '../../core/dollRig';
import { isCabinDecorUnlocked } from '../../core/rewardEngine';
import {
  playDragDrop,
  playDragLift,
  playMascotBoop,
  playPlaceFurniture,
  playTap,
} from '../../core/soundEngine';
import {
  clampEntityRoomPct,
  roomToWorldCoords,
  useTownCameraAndDrag,
  WORLD_H,
  WORLD_W,
  type DraggableEntityPayload,
  type EntityDropCommit,
  type EntityRoomZone,
} from '../../hooks/useTownCameraAndDrag';
import { AppIcon } from '../AppIcon';
import { PaperDollRenderer } from './PaperDollRenderer';

export interface MigaTownHouseProps {
  state: AppStateV1;
  dateKey: string;
  onUpdatePlacements?: (nextPlacements: TownPlacement[]) => void;
  onEquipCabinItem?: (
    slot: CabinSlotId,
    itemId: string | null
  ) => { ok: boolean; reason?: string };
  onSelectDoll?: (dollId: string) => void;
  onChangeDollOutfit?: (dollId: string, nextOutfit: DollOutfitState) => void;
  onToggleCabinLamp: () => void;
  onOpenShop: (initialTab: 'gacha' | 'shop') => void;
  onOpenWardrobe?: () => void;
  onOpenAchievements?: () => void;
}

type TownPlayMode = 'play' | 'decorate';
type SkyMode = 'sunny' | 'sunset' | 'starry';
type BackpackTab = 'furniture' | 'pet' | 'trophy' | 'dolls';
type DollActivity = 'idle' | 'sleep' | 'study' | 'eat_drink' | 'swing' | 'pet_play' | 'dressup';

interface DollStageState {
  dollId: string;
  roomId: MigaRoomId;
  xPct: number;
  yPct: number;
  activity: DollActivity;
  anchorInstanceId?: string;
  expressionOverride?: DollExpression;
}

interface AnchorMatch {
  placement: TownPlacement;
  item: CabinItemDef;
  activity: Exclude<DollActivity, 'idle'>;
  snapWorldX: number;
  snapWorldY: number;
  hintLabel: string;
  expression: DollExpression;
}

const ROOM_PILL_LABELS: Record<MigaRoomId, string> = {
  'room-observatory': '4F 天文台',
  'room-bakery': '4F 烘焙阁',
  'room-bedroom': '3F 主卧',
  'room-closet': '3F 衣帽间',
  'room-study': '2F 书房',
  'room-studio': '2F 画室',
  'room-living': '1F 客厅',
  'room-garden': '1F 花园',
};

const ALL_MIGA_ROOM_IDS: readonly MigaRoomId[] = [
  'room-observatory',
  'room-bakery',
  'room-bedroom',
  'room-closet',
  'room-study',
  'room-studio',
  'room-living',
  'room-garden',
];

const AUTO_FILL_MAX_PER_ROOM = 18;

const WALL_CANDIDATE_SLOTS: ReadonlyArray<{ xPct: number; yPct: number }> = [
  { xPct: 14, yPct: 38 },
  { xPct: 28, yPct: 44 },
  { xPct: 42, yPct: 36 },
  { xPct: 56, yPct: 44 },
  { xPct: 70, yPct: 38 },
  { xPct: 84, yPct: 44 },
  { xPct: 21, yPct: 52 },
  { xPct: 49, yPct: 52 },
  { xPct: 77, yPct: 52 },
];

const RUG_CANDIDATE_SLOTS: ReadonlyArray<{ xPct: number; yPct: number }> = [
  { xPct: 26, yPct: 91 },
  { xPct: 50, yPct: 93 },
  { xPct: 74, yPct: 91 },
];

const FLOOR_CANDIDATE_SLOTS: ReadonlyArray<{ xPct: number; yPct: number }> = [
  { xPct: 11, yPct: 83 },
  { xPct: 23, yPct: 84 },
  { xPct: 35, yPct: 83 },
  { xPct: 47, yPct: 84 },
  { xPct: 59, yPct: 83 },
  { xPct: 71, yPct: 84 },
  { xPct: 83, yPct: 83 },
  { xPct: 91, yPct: 85 },
  { xPct: 17, yPct: 92 },
  { xPct: 31, yPct: 91 },
  { xPct: 45, yPct: 92 },
  { xPct: 59, yPct: 91 },
  { xPct: 73, yPct: 92 },
  { xPct: 87, yPct: 91 },
];

function getPreferredRoomOrder(item: ExpandedCabinItemDef): readonly MigaRoomId[] {
  const cat = item.shopCategoryId;
  if (item.category === 'pet' || cat === 'cat-pet' || cat === 'cat-garden' || item.id === 'swing-star' || item.id === 'cat-tree' || item.id === 'plant-monstera') {
    return ['room-garden', 'room-living', 'room-bakery', 'room-bedroom', 'room-observatory', 'room-studio', 'room-closet', 'room-study'];
  }
  if (cat === 'cat-vanity' || item.interactionKind === 'dressup') {
    return ['room-closet', 'room-bedroom', 'room-observatory', 'room-living', 'room-bakery', 'room-studio', 'room-study', 'room-garden'];
  }
  if (cat === 'cat-bed' || item.slot === 'bed') {
    return ['room-bedroom', 'room-observatory', 'room-closet', 'room-living', 'room-bakery', 'room-garden', 'room-studio', 'room-study'];
  }
  if (cat === 'cat-desk' || item.slot === 'desk' || item.interactionKind === 'study' || item.interactionKind === 'trophy') {
    return ['room-study', 'room-observatory', 'room-studio', 'room-bedroom', 'room-living', 'room-bakery', 'room-closet', 'room-garden'];
  }
  if (cat === 'cat-hobby' || item.interactionKind === 'music') {
    return ['room-studio', 'room-bakery', 'room-living', 'room-study', 'room-observatory', 'room-bedroom', 'room-closet', 'room-garden'];
  }
  if (cat === 'cat-dessert' || cat === 'cat-sofa' || item.id === 'gacha-booth' || item.id === 'fireplace-cozy') {
    return ['room-bakery', 'room-living', 'room-garden', 'room-studio', 'room-bedroom', 'room-observatory', 'room-closet', 'room-study'];
  }
  return ALL_MIGA_ROOM_IDS;
}

function pickFarthestCandidateSlot(
  zone: EntityRoomZone,
  existingInRoom: readonly TownPlacement[]
): { xPct: number; yPct: number } {
  const candidates =
    zone === 'wall'
      ? WALL_CANDIDATE_SLOTS
      : zone === 'rug'
        ? RUG_CANDIDATE_SLOTS
        : FLOOR_CANDIDATE_SLOTS;

  const sameBand = existingInRoom.filter((p) => {
    const def = CABIN_ITEM_BY_ID[p.itemId];
    const pZone = def?.roomZone ?? 'floor';
    if (zone === 'wall') return pZone === 'wall';
    if (zone === 'rug') return pZone === 'rug';
    return pZone !== 'wall' && pZone !== 'rug';
  });

  if (sameBand.length === 0) {
    return clampEntityRoomPct(zone, candidates[0]!.xPct, candidates[0]!.yPct);
  }

  let best = candidates[0]!;
  let bestMinDist = -1;
  for (const cand of candidates) {
    let minDist = Number.POSITIVE_INFINITY;
    for (const p of sameBand) {
      const dx = (cand.xPct - p.xPct) * 1.3;
      const dy = (cand.yPct - p.yPct) * 1.8;
      const d = Math.hypot(dx, dy);
      if (d < minDist) minDist = d;
    }
    if (minDist > bestMinDist) {
      bestMinDist = minDist;
      best = cand;
    }
  }
  return clampEntityRoomPct(zone, best.xPct, best.yPct);
}

const SCALE_STEPS: readonly number[] = [0.8, 1, 1.25];
const SCALE_LABELS: Record<number, string> = {
  0.8: '小',
  1: '中',
  1.25: '大',
};

const SKY_CYCLE: readonly SkyMode[] = ['sunny', 'sunset', 'starry'];
const SKY_META: Record<
  SkyMode,
  { label: string; bg: string; quote: string }
> = {
  sunny: {
    label: '晴空云朵',
    bg: 'linear-gradient(180deg, #CBEAFE 0%, #E0F2FE 55%, #FEF9C3 100%)',
    quote: '推开晴空小窗，软绵绵的白云飘过，远眺二十秒保护明亮双眼！',
  },
  sunset: {
    label: '蜜桃晚霞',
    bg: 'linear-gradient(180deg, #FDBA74 0%, #F9A8D4 52%, #DDD6FE 100%)',
    quote: '窗外染上了蜜桃色晚霞，把今天学到的核心思路温柔收进记忆库吧。',
  },
  starry: {
    label: '紫夜繁星',
    bg: 'linear-gradient(180deg, #1E1B4B 0%, #3B1F6B 55%, #581C87 100%)',
    quote: '满天繁星点亮夜空，打开小夜灯在静谧星河下复盘最舒服啦。',
  },
};

const DEFAULT_DOLL_STAGES: readonly DollStageState[] = [
  {
    dollId: 'berry',
    roomId: 'room-bedroom',
    xPct: 44,
    yPct: 89,
    activity: 'idle',
  },
  {
    dollId: 'dango',
    roomId: 'room-living',
    xPct: 32,
    yPct: 89,
    activity: 'idle',
  },
];

const EXTRA_DOLL_SPAWN_POINTS: Record<
  string,
  { roomId: MigaRoomId; xPct: number; yPct: number }
> = {
  berry: { roomId: 'room-bedroom', xPct: 44, yPct: 89 },
  dango: { roomId: 'room-living', xPct: 32, yPct: 89 },
  yuzu: { roomId: 'room-study', xPct: 46, yPct: 88 },
  nightcat: { roomId: 'room-garden', xPct: 48, yPct: 89 },
};

const DOLL_BOOP_LINES: Record<string, readonly string[]> = {
  berry: [
    '紫莓酱整理了一下尖耳兜帽：慢慢审题，甜酷学霸从不被小陷阱骗到！',
    '紫莓酱朝你眨眨眼：每攻克一关，我们就给大房子添一件梦中情物！',
    '紫莓酱递来一杯黑巧波霸：累了就去三楼蕾丝床小憩一下再继续哦。',
  ],
  yuzu: [
    '星柚挥舞小手给你打气：今天的错题复盘完，知识点就稳稳锁住啦！',
    '星柚元气满满：一步一步写清过程，物理和数学都会越来越顺手。',
  ],
  dango: [
    '星团子晃了晃小天线：慢慢想，你每弄懂一题，大房子就更亮一点！',
    '星团子开心转圈：认真思考的样子，比任何 5 星家具都闪亮！',
    '星团子提醒你：记得喝口温水，抬头看看远处的绿植保护眼睛哦。',
  ],
  nightcat: [
    '夜莓喵轻甩星光尾巴：喵呜！把易错词记在心里，下一次必拿 3 星满冠。',
    '夜莓喵点亮弯月额印：今晚的星海守护Buff已生效，冲刺吧！',
  ],
};

function isValidMigaRoomId(id: string): id is MigaRoomId {
  return (
    id === 'room-observatory' ||
    id === 'room-bakery' ||
    id === 'room-bedroom' ||
    id === 'room-closet' ||
    id === 'room-study' ||
    id === 'room-studio' ||
    id === 'room-living' ||
    id === 'room-garden'
  );
}

function getPlacementZIndex(placement: TownPlacement, item: CabinItemDef): number {
  const boost = placement.zBoost ?? 0;
  if (item.roomZone === 'wall') {
    return 10 + Math.round(placement.yPct * 0.1) + boost;
  }
  if (item.roomZone === 'rug') {
    return 16 + boost;
  }
  return 30 + Math.round(placement.yPct * 2) + boost;
}

function findNearestDollAnchor(
  worldX: number,
  worldY: number,
  placements: readonly TownPlacement[]
): AnchorMatch | null {
  let best: AnchorMatch | null = null;
  let bestDist = Number.POSITIVE_INFINITY;

  for (const p of placements) {
    const item = CABIN_ITEM_BY_ID[p.itemId];
    if (!item || !isValidMigaRoomId(p.roomId)) continue;
    const kind = item.interactionKind;
    if (
      kind !== 'sleep' &&
      kind !== 'study' &&
      kind !== 'eat_drink' &&
      kind !== 'swing' &&
      kind !== 'pet_play' &&
      kind !== 'dressup'
    ) {
      continue;
    }

    const pos = roomToWorldCoords(p.roomId, p.xPct, p.yPct);
    const radius = kind === 'sleep' ? 116 : kind === 'pet_play' ? 92 : 106;
    const dist = Math.hypot(worldX - pos.worldX, worldY - (pos.worldY - 36));
    if (dist <= radius && dist < bestDist) {
      bestDist = dist;
      if (kind === 'sleep') {
        best = {
          placement: p,
          item,
          activity: 'sleep',
          snapWorldX: pos.worldX,
          snapWorldY: pos.worldY - 12,
          hintLabel: '松手盖被小憩',
          expression: 'sleep',
        };
      } else if (kind === 'dressup') {
        best = {
          placement: p,
          item,
          activity: 'dressup',
          snapWorldX: pos.worldX + 24,
          snapWorldY: pos.worldY + 4,
          hintLabel: '松手照魔镜换装',
          expression: 'starry',
        };
      } else if (kind === 'study') {
        best = {
          placement: p,
          item,
          activity: 'study',
          snapWorldX: pos.worldX + 26,
          snapWorldY: pos.worldY + 4,
          hintLabel: '松手坐下专注学习',
          expression: 'think',
        };
      } else if (kind === 'eat_drink') {
        best = {
          placement: p,
          item,
          activity: 'eat_drink',
          snapWorldX: pos.worldX - 28,
          snapWorldY: pos.worldY + 4,
          hintLabel: '松手品尝草莓甜点',
          expression: 'starry',
        };
      } else if (kind === 'swing') {
        best = {
          placement: p,
          item,
          activity: 'swing',
          snapWorldX: pos.worldX,
          snapWorldY: pos.worldY - 10,
          hintLabel: '松手坐上星月秋千',
          expression: 'happy',
        };
      } else {
        best = {
          placement: p,
          item,
          activity: 'pet_play',
          snapWorldX: pos.worldX - 38,
          snapWorldY: pos.worldY + 4,
          hintLabel: '松手和萌宠玩耍',
          expression: 'wink',
        };
      }
    }
  }

  return best;
}

/** Crisp inline SVG musical note icon (zero Unicode emoji/dingbats). */
const SvgMusicNote: React.FC<{ color: string; size?: number }> = ({
  color,
  size = 18,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M9 18V5l10-2v13"
      stroke={color}
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="6.5" cy="18" r="2.8" fill={color} />
    <circle cx="16.5" cy="16" r="2.8" fill={color} />
  </svg>
);

/** Crisp inline SVG 4-point sparkle for sky & reactions. */
const SvgSparkle: React.FC<{ color: string; size?: number }> = ({
  color,
  size = 14,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={color}
    aria-hidden="true"
  >
    <path d="M12 2 Q14.5 9.5 22 12 Q14.5 14.5 12 22 Q9.5 14.5 2 12 Q9.5 9.5 12 2 Z" />
  </svg>
);

/** 3-floor transparent star-moon glass sightseeing elevator connecting 3F/2F/1F continuously at world x:1200..1440. */
const CentralSpiralStaircase: React.FC<{ lampOn: boolean; skyMode: SkyMode }> = ({
  lampOn,
  skyMode,
}) => {
  const bulbGlow = lampOn || skyMode === 'starry';
  const atriumBg =
    skyMode === 'starry'
      ? 'linear-gradient(180deg, rgba(49, 46, 129, 0.88) 0%, rgba(76, 29, 149, 0.9) 55%, rgba(59, 25, 118, 0.92) 100%)'
      : skyMode === 'sunset'
        ? 'linear-gradient(180deg, rgba(254, 240, 199, 0.85) 0%, rgba(252, 231, 243, 0.9) 55%, rgba(243, 232, 255, 0.92) 100%)'
        : 'linear-gradient(180deg, rgba(224, 242, 254, 0.88) 0%, rgba(245, 243, 255, 0.92) 55%, rgba(253, 244, 255, 0.94) 100%)';

  return (
    <div
      className="miga-stair-atrium-inner"
      data-testid="miga-3d-staircase"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: atriumBg,
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: '10px 8px 8px 8px',
          borderRadius: '112px 112px 12px 12px',
          background: 'rgba(255, 255, 255, 0.24)',
          border: '2px solid rgba(216, 194, 236, 0.72)',
          pointerEvents: 'none',
        }}
      />
      {bulbGlow && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 50% 24%, rgba(254, 240, 138, 0.34) 0%, transparent 56%), radial-gradient(circle at 50% 54%, rgba(244, 114, 182, 0.22) 0%, transparent 56%), radial-gradient(circle at 50% 82%, rgba(254, 240, 138, 0.3) 0%, transparent 55%)',
            pointerEvents: 'none',
          }}
        />
      )}
      <img
        src="./art/cabin/house-elevator-4floor.webp"
        alt=""
        className="miga-stair-img"
        draggable={false}
        style={{
          position: 'relative',
          zIndex: 2,
          width: '272px',
          height: '1804px',
          objectFit: 'fill',
          filter: bulbGlow
            ? 'drop-shadow(0 10px 20px rgba(76, 29, 149, 0.22)) brightness(1.03)'
            : 'drop-shadow(0 8px 14px rgba(30, 27, 46, 0.16))',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};

export const MigaTownHouse: React.FC<MigaTownHouseProps> = ({
  state,
  dateKey,
  onUpdatePlacements,
  onEquipCabinItem,
  onSelectDoll,
  onChangeDollOutfit,
  onToggleCabinLamp,
  onOpenShop,
  onOpenWardrobe,
  onOpenAchievements,
}) => {
  const cabin = state.starCabin ?? DEFAULT_STAR_CABIN;
  const soundEnabled = state.settings.soundEnabled;
  const unlockInfo = isCabinDecorUnlocked(state, dateKey);
  const gachaTokens = state.wallet.gachaTokens ?? 0;

  const ownedSet = useMemo(
    () =>
      new Set<string>([
        ...STARTER_CABIN_ITEM_IDS,
        ...(cabin.ownedItemIds ?? []).filter((id) => typeof id === 'string' && id.trim().length > 0),
      ]),
    [cabin.ownedItemIds]
  );

  // Sync placements from state or fall back cleanly to cozy unboxing layout (preserve explicit empty [])
  const [localPlacements, setLocalPlacements] = useState<TownPlacement[]>(() =>
    cabin.placements !== undefined
      ? cabin.placements.map((p) => ({ ...p }))
      : cloneDefaultTownPlacements()
  );

  useEffect(() => {
    if (cabin.placements !== undefined) {
      setLocalPlacements(cabin.placements.map((p) => ({ ...p })));
    }
  }, [cabin.placements]);

  const placements = localPlacements;

  const commitPlacements = useCallback(
    (next: TownPlacement[]) => {
      setLocalPlacements(next);
      onUpdatePlacements?.(next);
    },
    [onUpdatePlacements]
  );

  const [mode, setMode] = useState<TownPlayMode>('play');
  const [skyMode, setSkyMode] = useState<SkyMode>('sunny');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);
  const [backpackOpen, setBackpackOpen] = useState<boolean>(false);
  const [backpackTab, setBackpackTab] = useState<BackpackTab>('furniture');
  const [hoveredAnchor, setHoveredAnchor] = useState<AnchorMatch | null>(null);
  const [playingMusicIds, setPlayingMusicIds] = useState<Record<string, boolean>>({});
  const [bouncingIds, setBouncingIds] = useState<Record<string, number>>({});
  const [trophyModalOpen, setTrophyModalOpen] = useState<boolean>(false);
  const trophyModalOpenedAtRef = useRef<number>(0);

  // Controlled room theme derived directly from persisted cabin.equipped.room
  const activeRoomTheme = cabin.equipped?.room ?? 'room-cream';

  // Multi-doll stage state (supports up to 4 characters visiting simultaneously)
  const [dollsOnStage, setDollsOnStage] = useState<DollStageState[]>(() =>
    DEFAULT_DOLL_STAGES.map((d) => ({ ...d }))
  );

  // Floating warm speech bubble
  const [bubble, setBubble] = useState<{ speaker: string; text: string } | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const justDraggedRef = useRef<boolean>(false);
  const justDraggedTimerRef = useRef<number | null>(null);
  const lastPointerTapAtRef = useRef<{ key: string; at: number } | null>(null);
  const quoteCounterRef = useRef<number>(0);

  // Exit fullscreen cleanly on Escape key ONLY when no upper modal (Shop / Wardrobe / Trophy) is open
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (trophyModalOpen) return;
        if (typeof document !== 'undefined' && document.querySelector('.modal-backdrop')) return;
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, trophyModalOpen]);

  // Force back to play mode if parent lock engages
  useEffect(() => {
    if (!unlockInfo.unlocked && mode === 'decorate') {
      setMode('play');
      setSelectedInstanceId(null);
      setBackpackOpen(false);
    }
  }, [unlockInfo.unlocked, mode]);

  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current !== null) window.clearTimeout(bubbleTimerRef.current);
      if (justDraggedTimerRef.current !== null) window.clearTimeout(justDraggedTimerRef.current);
    };
  }, []);

  const showSpeech = useCallback((speaker: string, text: string) => {
    setBubble({ speaker, text });
    if (bubbleTimerRef.current !== null) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => {
      setBubble(null);
      bubbleTimerRef.current = null;
    }, 4800);
  }, []);

  const markJustDragged = useCallback(() => {
    justDraggedRef.current = true;
    if (justDraggedTimerRef.current !== null) window.clearTimeout(justDraggedTimerRef.current);
    justDraggedTimerRef.current = window.setTimeout(() => {
      justDraggedRef.current = false;
      justDraggedTimerRef.current = null;
    }, 150);
  }, []);

  const triggerBounce = useCallback((id: string) => {
    setBouncingIds((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
  }, []);

  const placementsRef = useRef(placements);
  placementsRef.current = placements;

  const handleCommitDrop = useCallback(
    (commit: EntityDropCommit) => {
      markJustDragged();

      if (commit.entity.entityType === 'furniture') {
        if (!unlockInfo.unlocked) return;
        playDragDrop(soundEnabled);
        const next = placementsRef.current.map((p) =>
          p.instanceId === commit.entity.id
            ? {
                ...p,
                roomId: commit.roomId,
                xPct: commit.xPct,
                yPct: commit.yPct,
              }
            : p
        );
        commitPlacements(next);
        setSelectedInstanceId(commit.entity.id);
        return;
      }

      // Doll dropped -> evaluate declarative InteractionAnchor proximity
      const dollId = commit.entity.id;
      const charDef = DOLL_CHARACTER_BY_ID[dollId];
      const charName = charDef?.name ?? cabin.mascotName;
      const anchor = findNearestDollAnchor(
        commit.worldX,
        commit.worldY,
        placementsRef.current
      );

      if (anchor && isValidMigaRoomId(anchor.placement.roomId)) {
        const roomMeta = MIGA_ROOM_BY_ID[anchor.placement.roomId];
        const snapXPct =
          ((anchor.snapWorldX - roomMeta.bounds.x) / roomMeta.bounds.width) * 100;
        const snapYPct =
          ((anchor.snapWorldY - roomMeta.bounds.y) / roomMeta.bounds.height) * 100;
        const clamped = clampEntityRoomPct('doll', snapXPct, snapYPct);

        playDragDrop(soundEnabled);
        setDollsOnStage((prev) =>
          prev.map((d) =>
            d.dollId === dollId
              ? {
                  ...d,
                  roomId: anchor.placement.roomId as MigaRoomId,
                  xPct: clamped.xPct,
                  yPct: clamped.yPct,
                  activity: anchor.activity,
                  anchorInstanceId: anchor.placement.instanceId,
                  expressionOverride: anchor.expression,
                }
              : d
          )
        );
        triggerBounce(anchor.placement.instanceId);

        if (anchor.activity === 'dressup') {
          showSpeech(
            charName,
            `站到「${anchor.item.name}」前转个圈，快挑一套甜酷新穿搭吧！`
          );
          if (unlockInfo.unlocked && onOpenWardrobe) {
            onSelectDoll?.(dollId);
            onOpenWardrobe();
          }
        } else if (anchor.activity === 'sleep') {
          showSpeech(
            charName,
            `钻进「${anchor.item.name}」盖好小棉被打个小盹 Zzz……醒来继续精神百倍闯关！`
          );
        } else if (anchor.activity === 'study') {
          showSpeech(
            charName,
            `坐在「${anchor.item.name}」前认真推导思路：审清条件，这一题一定稳拿！`
          );
        } else if (anchor.activity === 'eat_drink') {
          showSpeech(
            charName,
            `哇！在「${anchor.item.name}」吃到了草莓奶油蛋糕，星星眼能量加满！`
          );
        } else if (anchor.activity === 'swing') {
          showSpeech(
            charName,
            `在「${anchor.item.name}」上轻轻荡起来啦，吹着星光微风真惬意！`
          );
        } else {
          showSpeech(charName, `开心地摸了摸「${anchor.item.name}」：${anchor.item.interactQuote}`);
        }
        return;
      }

      // Plain cross-room move onto floor -> also wake doll if previously persisted asleep
      playDragDrop(soundEnabled);
      setDollsOnStage((prev) =>
        prev.map((d) =>
          d.dollId === dollId
            ? {
                ...d,
                roomId: commit.roomId,
                xPct: commit.xPct,
                yPct: commit.yPct,
                activity: 'idle',
                anchorInstanceId: undefined,
                expressionOverride: undefined,
              }
            : d
        )
      );
      if (onChangeDollOutfit) {
        const curOutfit = getDollOutfitForCharacter(cabin.dollOutfits, dollId);
        if (curOutfit.expression === 'sleep') {
          onChangeDollOutfit(dollId, { ...curOutfit, expression: 'happy' });
        }
      }
      const roomLabel = MIGA_ROOM_BY_ID[commit.roomId].name;
      showSpeech(charName, `来到了${roomLabel}串门！把我拖到床、书桌、魔镜或甜品桌试试互动吧。`);
    },
    [
      cabin.mascotName,
      commitPlacements,
      markJustDragged,
      showSpeech,
      soundEnabled,
      triggerBounce,
      unlockInfo.unlocked,
    ]
  );

  const hoveredAnchorIdRef = useRef<string | null>(null);
  const handleDragHoverWorld = useCallback(
    (entity: { entityType: 'furniture' | 'doll' }, worldX: number, worldY: number) => {
      if (entity.entityType !== 'doll') return;
      const match = findNearestDollAnchor(worldX, worldY, placementsRef.current);
      const nextId = match?.placement.instanceId ?? null;
      if (nextId !== hoveredAnchorIdRef.current) {
        hoveredAnchorIdRef.current = nextId;
        setHoveredAnchor(match);
      }
    },
    []
  );

  const handleDragHoverEnd = useCallback(() => {
    if (hoveredAnchorIdRef.current !== null) {
      hoveredAnchorIdRef.current = null;
      setHoveredAnchor(null);
    }
  }, []);

  // Sync a doll's expression change only for non-transient expressions (never persist temporary bed 'sleep')
  const syncDollExpressionIfNeeded = useCallback(
    (dollId: string, expr: DollExpression) => {
      if (!onChangeDollOutfit || expr === 'sleep') return;
      const base = getDollOutfitForCharacter(cabin.dollOutfits, dollId);
      if (base.expression !== expr) {
        onChangeDollOutfit(dollId, { ...base, expression: expr });
      }
    },
    [cabin.dollOutfits, onChangeDollOutfit]
  );

  const executeFurnitureClick = (placement: TownPlacement, item: CabinItemDef) => {
    if (mode === 'decorate' && unlockInfo.unlocked) {
      playTap(soundEnabled);
      setSelectedInstanceId((prev) =>
        prev === placement.instanceId ? null : placement.instanceId
      );
      return;
    }

    // Play Mode rich declarative furniture interactions
    triggerBounce(placement.instanceId);

    if (item.id === 'gacha-booth') {
      if (!unlockInfo.unlocked) {
        playTap(soundEnabled);
        showSpeech(
          cabin.mascotName,
          `今日还差 ${unlockInfo.remainingLevels} 关就能启动客厅星光扭蛋机啦！`
        );
        return;
      }
      playTap(soundEnabled);
      onOpenShop('gacha');
      return;
    }

    switch (item.interactionKind) {
      case 'dressup': {
        if (!unlockInfo.unlocked) {
          playTap(soundEnabled);
          showSpeech(
            cabin.mascotName,
            `今日还差 ${unlockInfo.remainingLevels} 关就能打开甜酷魔法换装间哦！`
          );
          return;
        }
        playPlaceFurniture(soundEnabled);
        if (onOpenWardrobe) {
          onOpenWardrobe();
        } else {
          showSpeech('魔镜梳妆台', item.interactQuote);
        }
        break;
      }
      case 'trophy': {
        playPlaceFurniture(soundEnabled);
        trophyModalOpenedAtRef.current = Date.now();
        setTrophyModalOpen(true);
        showSpeech('荣誉展柜', item.interactQuote);
        break;
      }
      case 'lamp': {
        playTap(soundEnabled);
        onToggleCabinLamp();
        showSpeech(
          item.name,
          cabin.lampOn
            ? '柔光小灯轻轻歇息啦，再点一下随时重新点亮。'
            : item.interactQuote
        );
        break;
      }
      case 'window': {
        playTap(soundEnabled);
        const curIdx = SKY_CYCLE.indexOf(skyMode);
        const nextSky = SKY_CYCLE[(curIdx + 1) % SKY_CYCLE.length] ?? 'sunny';
        setSkyMode(nextSky);
        showSpeech(item.name, SKY_META[nextSky].quote);
        break;
      }
      case 'music': {
        playMascotBoop(soundEnabled);
        setPlayingMusicIds((prev) => {
          const nextPlaying = !prev[placement.instanceId];
          showSpeech(
            item.name,
            nextPlaying
              ? item.interactQuote
              : `暂停了「${item.name}」的旋律，静心专注一小会儿。`
          );
          return { ...prev, [placement.instanceId]: nextPlaying };
        });
        break;
      }
      case 'pet_play': {
        playMascotBoop(soundEnabled);
        showSpeech(item.name, item.interactQuote);
        break;
      }
      case 'sleep':
      case 'study':
      case 'eat_drink':
      case 'swing': {
        playPlaceFurniture(soundEnabled);
        const tip =
          item.interactionKind === 'sleep'
            ? '把角色拖到床上就能盖被睡觉啦！'
            : item.interactionKind === 'study'
              ? '把角色拖到书桌旁就能开启思考打气模式！'
              : item.interactionKind === 'eat_drink'
                ? '把角色拖到甜品桌旁就能星星眼吃甜点！'
                : '把角色拖到秋千上就能一起轻轻晃荡！';
        showSpeech(item.name, `${item.interactQuote}（${tip}）`);
        break;
      }
      default: {
        playPlaceFurniture(soundEnabled);
        showSpeech(item.name, item.interactQuote);
        break;
      }
    }
  };

  const executeDollClick = (doll: DollStageState) => {
    playMascotBoop(soundEnabled);
    onSelectDoll?.(doll.dollId);
    triggerBounce(`doll-${doll.dollId}`);

    const charDef = DOLL_CHARACTER_BY_ID[doll.dollId];
    const name = charDef?.name ?? cabin.mascotName;
    const lines = DOLL_BOOP_LINES[doll.dollId] ?? DOLL_BOOP_LINES['dango']!;
    const idx = quoteCounterRef.current % lines.length;
    quoteCounterRef.current += 1;
    showSpeech(name, lines[idx] ?? '今天也要元气满满地探索新知识！');
  };

  const handleTapEntity = (entity: DraggableEntityPayload) => {
    // Pointer gesture moved <= TAP_SLOP_PX: clear any stale drag guard and dispatch once
    justDraggedRef.current = false;
    if (justDraggedTimerRef.current !== null) {
      window.clearTimeout(justDraggedTimerRef.current);
      justDraggedTimerRef.current = null;
    }

    if (entity.entityType === 'furniture') {
      const placement = placements.find((p) => p.instanceId === entity.id);
      const item = placement ? CABIN_ITEM_BY_ID[placement.itemId] : undefined;
      if (!placement || !item) return;
      lastPointerTapAtRef.current = {
        key: `furniture:${placement.instanceId}`,
        at: Date.now(),
      };
      executeFurnitureClick(placement, item);
      return;
    }

    const doll = dollsOnStage.find((d) => d.dollId === entity.id);
    if (!doll) return;
    lastPointerTapAtRef.current = {
      key: `doll:${doll.dollId}`,
      at: Date.now(),
    };
    const outfit = getDollOutfitForCharacter(cabin.dollOutfits, doll.dollId);
    const effectiveExpr: DollExpression =
      doll.expressionOverride ?? outfit.expression ?? 'happy';
    syncDollExpressionIfNeeded(doll.dollId, effectiveExpr);
    executeDollClick(doll);
  };

  const canDragFurniture = mode === 'decorate' && unlockInfo.unlocked;

  const {
    viewportRef,
    worldLayerRef,
    gestureMode,
    activeDrag,
    focusedRoom,
    zoomPct,
    isRecentDragOrPan,
    viewportPointerHandlers,
    createEntityPointerDownHandler,
    focusRoom,
    zoomIn,
    zoomOut,
    resetView,
  } = useTownCameraAndDrag({
    canDragFurniture,
    onCommitDrop: handleCommitDrop,
    onTapEntity: handleTapEntity,
    onTapBackground: () => {
      if (selectedInstanceId !== null) setSelectedInstanceId(null);
    },
    onDragHoverWorld: handleDragHoverWorld,
    onDragHoverEnd: handleDragHoverEnd,
  });

  // Re-fit camera cleanly to current focusedRoom whenever fullscreen toggles
  const prevFullscreenRef = useRef<boolean>(isFullscreen);
  useEffect(() => {
    if (prevFullscreenRef.current === isFullscreen) return;
    prevFullscreenRef.current = isFullscreen;
    const rafId = window.requestAnimationFrame(() => {
      focusRoom(focusedRoom);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isFullscreen, focusedRoom, focusRoom]);

  // Play tactile lift sound whenever a doll or furniture piece is picked up
  useEffect(() => {
    if (activeDrag?.moved) {
      playDragLift(soundEnabled);
    }
  }, [activeDrag?.id, activeDrag?.moved, soundEnabled]);

  // Evaluate achievements lazily when trophy cabinet is inspected
  const achievementProgressList = useMemo(
    () => evaluateAchievements(state, dateKey),
    [state, dateKey]
  );
  const unlockedAchievementCount = useMemo(
    () => achievementProgressList.filter((a) => a.unlocked).length,
    [achievementProgressList]
  );
  const claimableAchievementCount = useMemo(
    () => achievementProgressList.filter((a) => a.canClaim).length,
    [achievementProgressList]
  );

  const handleFurnitureClick = (placement: TownPlacement, item: CabinItemDef) => {
    if (justDraggedRef.current || isRecentDragOrPan()) {
      justDraggedRef.current = false;
      return;
    }
    const key = `furniture:${placement.instanceId}`;
    const lastTap = lastPointerTapAtRef.current;
    if (lastTap && lastTap.key === key && Date.now() - lastTap.at < 400) {
      lastPointerTapAtRef.current = null;
      return;
    }
    executeFurnitureClick(placement, item);
  };

  const handleDollClick = (doll: DollStageState, effectiveExpr: DollExpression) => {
    if (justDraggedRef.current || isRecentDragOrPan()) {
      justDraggedRef.current = false;
      return;
    }
    const key = `doll:${doll.dollId}`;
    const lastTap = lastPointerTapAtRef.current;
    if (lastTap && lastTap.key === key && Date.now() - lastTap.at < 400) {
      lastPointerTapAtRef.current = null;
      return;
    }
    syncDollExpressionIfNeeded(doll.dollId, effectiveExpr);
    executeDollClick(doll);
  };

  // Decorate toolbar actions on selected furniture
  const selectedPlacement = useMemo(
    () => placements.find((p) => p.instanceId === selectedInstanceId) ?? null,
    [placements, selectedInstanceId]
  );

  const handleFlipSelected = () => {
    if (!selectedPlacement || !unlockInfo.unlocked) return;
    playTap(soundEnabled);
    commitPlacements(
      placements.map((p) =>
        p.instanceId === selectedPlacement.instanceId
          ? { ...p, flipped: !p.flipped }
          : p
      )
    );
  };

  const handleCycleScaleSelected = () => {
    if (!selectedPlacement || !unlockInfo.unlocked) return;
    playTap(soundEnabled);
    const curScale = selectedPlacement.scale ?? 1;
    const curIdx = SCALE_STEPS.findIndex((s) => Math.abs(s - curScale) < 0.05);
    const nextScale = SCALE_STEPS[(curIdx + 1) % SCALE_STEPS.length] ?? 1;
    commitPlacements(
      placements.map((p) =>
        p.instanceId === selectedPlacement.instanceId
          ? { ...p, scale: nextScale }
          : p
      )
    );
  };

  const handleBringForwardSelected = () => {
    if (!selectedPlacement || !unlockInfo.unlocked) return;
    playTap(soundEnabled);
    const nextBoost = ((selectedPlacement.zBoost ?? 0) + 12) % 48;
    commitPlacements(
      placements.map((p) =>
        p.instanceId === selectedPlacement.instanceId
          ? { ...p, zBoost: nextBoost }
          : p
      )
    );
  };

  const handleRemoveSelected = () => {
    if (!selectedPlacement || !unlockInfo.unlocked) return;
    playTap(soundEnabled);
    commitPlacements(
      placements.filter((p) => p.instanceId !== selectedPlacement.instanceId)
    );
    setSelectedInstanceId(null);
    showSpeech(cabin.mascotName, '已将家具收回背包，随时可以再摆回任意房间！');
  };

  const handleResetDefaultLayout = () => {
    if (!unlockInfo.unlocked) return;
    playPlaceFurniture(soundEnabled);
    commitPlacements(cloneDefaultTownPlacements());
    setSelectedInstanceId(null);
    showSpeech(cabin.mascotName, '已恢复四层八房推荐温馨布局！');
  };

  const unplacedOwnedItems = useMemo(() => {
    const placedIds = new Set(placements.map((p) => p.itemId));
    return CABIN_CATALOG.filter(
      (item) =>
        ownedSet.has(item.id) &&
        item.slot !== 'room' &&
        item.category !== 'outfit' &&
        !placedIds.has(item.id)
    );
  }, [ownedSet, placements]);

  const hasEmpty4FRooms = useMemo(
    () =>
      placements.length > 0 &&
      !placements.some(
        (p) => p.roomId === 'room-observatory' || p.roomId === 'room-bakery'
      ),
    [placements]
  );

  const handlePopulate4FNewRooms = () => {
    if (!unlockInfo.unlocked) return;
    const defaults4F = cloneDefaultTownPlacements().filter(
      (p) => p.roomId === 'room-observatory' || p.roomId === 'room-bakery'
    );
    const existingIds = new Set(placements.map((p) => p.instanceId));
    const toAdd = defaults4F.filter((p) => !existingIds.has(p.instanceId));
    if (toAdd.length === 0) return;
    playPlaceFurniture(soundEnabled);
    commitPlacements([...placements, ...toAdd]);
    showSpeech(cabin.mascotName, '已为 4F 星空阁楼天文台与梦幻烘焙游乐阁布置好全套温馨软装（原有 1–3F 布局完好保留）！');
  };

  const handleAutoFillOwnedItems = () => {
    if (!unlockInfo.unlocked) return;
    if (unplacedOwnedItems.length === 0) {
      playTap(soundEnabled);
      showSpeech(
        cabin.mascotName,
        '所有已购家具和萌宠都已经在 8 间大屋里摆好啦，去好物商店或星光扭蛋机逛逛吧！'
      );
      return;
    }

    const working: TownPlacement[] = placements.map((p) => ({ ...p }));
    const countByRoom: Record<MigaRoomId, number> = {
      'room-observatory': 0,
      'room-bakery': 0,
      'room-bedroom': 0,
      'room-closet': 0,
      'room-study': 0,
      'room-studio': 0,
      'room-living': 0,
      'room-garden': 0,
    };
    for (const p of working) {
      if (isValidMigaRoomId(p.roomId)) {
        countByRoom[p.roomId] += 1;
      }
    }

    const nowTs = Date.now();
    let addedCount = 0;

    for (let i = 0; i < unplacedOwnedItems.length; i++) {
      const item = unplacedOwnedItems[i]!;
      const preferredOrder = getPreferredRoomOrder(item);

      // Prefer semantic room if under capacity; otherwise pick least crowded room under cap
      let targetRoom: MigaRoomId | null = null;
      const firstPreferred = preferredOrder[0]!;
      if (countByRoom[firstPreferred] < AUTO_FILL_MAX_PER_ROOM) {
        targetRoom = firstPreferred;
      } else {
        let minCount = Number.POSITIVE_INFINITY;
        for (const candidateRoom of preferredOrder) {
          const cnt = countByRoom[candidateRoom];
          if (cnt < AUTO_FILL_MAX_PER_ROOM && cnt < minCount) {
            minCount = cnt;
            targetRoom = candidateRoom;
          }
        }
      }

      if (!targetRoom) {
        // All 8 rooms reached AUTO_FILL_MAX_PER_ROOM (144 items total) -> stop cleanly
        break;
      }

      const zone: EntityRoomZone = item.roomZone ?? 'floor';
      const existingInRoom = working.filter((p) => p.roomId === targetRoom);
      const slotPos = pickFarthestCandidateSlot(zone, existingInRoom);

      working.push({
        instanceId: `plc-${item.id}-${nowTs}-${i}`,
        itemId: item.id,
        roomId: targetRoom,
        xPct: slotPos.xPct,
        yPct: slotPos.yPct,
        scale: 1,
      });
      countByRoom[targetRoom] += 1;
      addedCount += 1;
    }

    if (addedCount === 0) {
      playTap(soundEnabled);
      showSpeech(
        cabin.mascotName,
        '8 间大屋已经摆得满满当当啦（每房 18 件），可以收回几件或手动从家具背包摆放！'
      );
      return;
    }

    playPlaceFurniture(soundEnabled);
    commitPlacements(working);
    setSelectedInstanceId(null);
    const remaining = unplacedOwnedItems.length - addedCount;
    showSpeech(
      cabin.mascotName,
      remaining > 0
        ? `已一键摆进 ${addedCount} 件已购好物（8 间大屋已铺满），其余 ${remaining} 件仍保存在背包里随时替换！`
        : `已将 ${addedCount} 件已购好物自动分散摆进 8 间大屋啦，还可以自由拖动微调位置哦！`
    );
  };

  // Place an owned item from backpack into currently focused room (supports duplicates!)
  const handlePlaceItemFromBackpack = (item: CabinItemDef) => {
    if (!unlockInfo.unlocked) return;
    const targetRoom: MigaRoomId =
      focusedRoom === 'all' ? 'room-living' : focusedRoom;
    const sameCount = placements.filter(
      (p) => p.roomId === targetRoom && p.itemId === item.id
    ).length;
    const zone: EntityRoomZone = item.roomZone ?? 'floor';
    const rawX = 32 + ((sameCount * 17 + placements.length * 7) % 42);
    const rawY = zone === 'wall' ? 44 : zone === 'rug' ? 90 : 84;
    const clamped = clampEntityRoomPct(zone, rawX, rawY);

    const newInstance: TownPlacement = {
      instanceId: `plc-${item.id}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      itemId: item.id,
      roomId: targetRoom,
      xPct: clamped.xPct,
      yPct: clamped.yPct,
      scale: 1,
    };

    playPlaceFurniture(soundEnabled);
    commitPlacements([...placements, newInstance]);
    setSelectedInstanceId(newInstance.instanceId);
    showSpeech(
      item.name,
      `已放进${MIGA_ROOM_BY_ID[targetRoom].name}！可以直接拖到任意楼层房间。`
    );
  };

  const handleToggleDollVisiting = (dollId: string) => {
    const charDef = DOLL_CHARACTER_BY_ID[dollId];
    if (!charDef) return;
    const unlocked = isDollCharacterUnlocked(dollId, ownedSet);
    if (!unlocked) {
      playTap(soundEnabled);
      showSpeech(
        charDef.name,
        `「${charDef.name}」尚未解锁，去魔法换装间或星光扭蛋机邀请她来串门吧！`
      );
      return;
    }

    const exists = dollsOnStage.some((d) => d.dollId === dollId);
    if (exists) {
      if (dollsOnStage.length <= 1) {
        showSpeech(charDef.name, '大房子里至少要留一位小伙伴看家哦！');
        return;
      }
      playTap(soundEnabled);
      setDollsOnStage((prev) => prev.filter((d) => d.dollId !== dollId));
      showSpeech(cabin.mascotName, `${charDef.name}暂时回房间休息啦，随时点名再来串门。`);
    } else {
      if (dollsOnStage.length >= 4) return;
      playPlaceFurniture(soundEnabled);
      const spawn = EXTRA_DOLL_SPAWN_POINTS[dollId] ?? {
        roomId: 'room-living' as MigaRoomId,
        xPct: 50,
        yPct: 88,
      };
      const targetRoom: MigaRoomId =
        focusedRoom === 'all' ? spawn.roomId : focusedRoom;
      setDollsOnStage((prev) => [
        ...prev,
        {
          dollId,
          roomId: targetRoom,
          xPct: spawn.xPct,
          yPct: spawn.yPct,
          activity: 'idle',
        },
      ]);
      onSelectDoll?.(dollId);
      showSpeech(charDef.name, `叮咚！${charDef.name}来${MIGA_ROOM_BY_ID[targetRoom].name}串门啦！`);
    }
  };

  // Items available in the collapsible backpack
  const backpackItems = useMemo(() => {
    const ownedPlaceable = CABIN_CATALOG.filter(
      (item) =>
        ownedSet.has(item.id) &&
        item.slot !== 'room' &&
        item.category !== 'outfit'
    );
    if (backpackTab === 'pet') {
      return ownedPlaceable.filter((i) => i.category === 'pet');
    }
    if (backpackTab === 'trophy') {
      return ownedPlaceable.filter(
        (i) => i.acquireMode === 'achievement' || i.interactionKind === 'trophy'
      );
    }
    return ownedPlaceable.filter(
      (i) => i.category === 'furniture' && i.acquireMode !== 'achievement'
    );
  }, [ownedSet, backpackTab]);

  const ownedRoomThemes = useMemo(
    () =>
      CABIN_CATALOG.filter((item) => item.slot === 'room' && ownedSet.has(item.id)),
    [ownedSet]
  );

  const placementCountByItemId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of placements) {
      map[p.itemId] = (map[p.itemId] ?? 0) + 1;
    }
    return map;
  }, [placements]);

  // Compute toolbar anchor position in world coords when an item is selected in decorate mode
  const selectedWorldPos = useMemo(() => {
    if (!selectedPlacement || !isValidMigaRoomId(selectedPlacement.roomId)) return null;
    return roomToWorldCoords(
      selectedPlacement.roomId,
      selectedPlacement.xPct,
      selectedPlacement.yPct
    );
  }, [selectedPlacement]);

  const ownedCount = useMemo(() => {
    const cabinOwned = CABIN_CATALOG.filter((item) => ownedSet.has(item.id)).length;
    const wardrobeOwnedSet = new Set<string>([
      ...getStarterWardrobeIds(),
      ...mapLegacyMascotItemsToWardrobe(cabin.ownedItemIds ?? []),
    ]);
    const wardrobeOwned = DOLL_WARDROBE_CATALOG.filter((item) =>
      wardrobeOwnedSet.has(item.id)
    ).length;
    return cabinOwned + wardrobeOwned;
  }, [cabin.ownedItemIds, ownedSet]);

  const totalCatalogCount = CABIN_CATALOG.length + DOLL_WARDROBE_CATALOG.length;

  const handleToggleMode = (nextMode: TownPlayMode) => {
    if (nextMode === 'decorate' && !unlockInfo.unlocked) return;
    playTap(soundEnabled);
    setMode(nextMode);
    if (nextMode === 'decorate') {
      setBackpackOpen(true);
    } else {
      setSelectedInstanceId(null);
      setBackpackOpen(false);
    }
  };

    return (
    <section
      className={`card miga-house-card ${isFullscreen ? 'is-fullscreen' : ''}`}
      data-testid="miga-town-house"
      aria-label="四层八房全景星屋"
    >
      <style>{`
        .miga-house-card {
          position: relative;
          padding: 12px;
          border-radius: 22px;
          background: linear-gradient(160deg, #FFFDF9 0%, #FAF5FF 55%, #FDF2F8 100%);
          border: 1.5px solid #E9D5FF;
          display: flex;
          flex-direction: column;
          gap: 8px;
          overflow: hidden;
        }
        .miga-house-card.is-fullscreen {
          position: fixed;
          inset: 0;
          z-index: 85;
          border-radius: 0;
          border: none;
          padding: 10px 12px;
          background: #F6F0FF;
        }
        .miga-house-card.is-fullscreen .miga-viewport {
          flex: 1 1 auto;
          height: auto;
          min-height: 0;
        }
        .miga-hud-top {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .miga-room-pills {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 5px;
          padding: 4px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.88);
          border: 1.5px solid #E9D5FF;
        }
        .miga-room-pill {
          min-height: 36px;
          padding: 5px 12px;
          border-radius: 999px;
          border: none;
          background: transparent;
          color: #475569;
          font-size: 0.8rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          cursor: pointer;
          transition: background 0.16s ease, color 0.16s ease;
        }
        .miga-room-pill.active {
          background: linear-gradient(135deg, #1E1B2E 0%, #6D28D9 100%);
          color: #FFFDF9;
          box-shadow: 0 3px 10px rgba(109, 40, 217, 0.28);
        }
        .miga-hud-right {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
        }
        .miga-zoom-group {
          display: inline-flex;
          align-items: center;
          background: #FFFFFF;
          border: 1.5px solid #E2E8F0;
          border-radius: 12px;
          overflow: hidden;
        }
        .miga-zoom-btn {
          min-width: 34px;
          min-height: 36px;
          border: none;
          background: transparent;
          color: #334155;
          font-size: 0.78rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          padding: 0 7px;
        }
        .miga-zoom-btn:hover {
          background: #F3E8FF;
          color: #6D28D9;
        }
        .miga-mode-switch {
          display: inline-flex;
          padding: 3px;
          border-radius: 12px;
          background: #F1F5F9;
          border: 1.5px solid #E2E8F0;
          gap: 3px;
        }
        .miga-mode-btn {
          min-height: 34px;
          padding: 4px 10px;
          border-radius: 9px;
          border: none;
          background: transparent;
          color: #475569;
          font-size: 0.78rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          cursor: pointer;
        }
        .miga-mode-btn.active {
          background: linear-gradient(135deg, #A855F7 0%, #EC4899 100%);
          color: #FFFFFF;
        }
        .miga-mode-btn:disabled {
          opacity: 0.48;
          cursor: not-allowed;
        }
        .miga-action-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .miga-action-btns {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 7px;
        }
        .miga-cta-btn {
          min-height: 40px;
          padding: 6px 12px;
          border-radius: 13px;
          border: 1.5px solid transparent;
          font-size: 0.82rem;
          font-weight: 800;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
          transition: transform 0.14s ease, box-shadow 0.14s ease;
        }
        .miga-cta-btn:active:not(:disabled) {
          transform: translateY(1px);
        }
        .miga-cta-btn:disabled {
          opacity: 0.52;
          cursor: not-allowed;
        }
        .miga-cta-btn.wardrobe {
          background: linear-gradient(135deg, #2E1065 0%, #7C3AED 55%, #EC4899 100%);
          color: #FFFDF9;
          border-color: #FDE68A;
          box-shadow: 0 4px 12px rgba(124, 58, 237, 0.25);
        }
        .miga-cta-btn.gacha {
          background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%);
          color: #FFFDF9;
          box-shadow: 0 4px 12px rgba(217, 119, 6, 0.25);
        }
        .miga-cta-btn.shop {
          background: linear-gradient(135deg, #0F766E 0%, #0D9488 100%);
          color: #FFFDF9;
          box-shadow: 0 4px 12px rgba(13, 148, 136, 0.22);
        }
        .miga-cta-btn.sky {
          background: #FFFFFF;
          color: #4C1D95;
          border-color: #DDD6FE;
        }
        .miga-cta-btn.autofill {
          background: linear-gradient(135deg, #7C3AED 0%, #EC4899 100%);
          color: #FFFDF9;
          border-color: #FBCFE8;
          box-shadow: 0 4px 12px rgba(168, 85, 247, 0.28);
        }
        .miga-pill-count {
          padding: 1px 7px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.22);
          font-size: 0.74rem;
          font-weight: 800;
        }
        .miga-viewport {
          position: relative;
          width: 100%;
          height: clamp(500px, 74vh, 840px);
          border-radius: 20px;
          overflow: hidden;
          touch-action: none;
          user-select: none;
          -webkit-user-select: none;
          border: 2px solid #DDD6FE;
          box-shadow: inset 0 2px 12px rgba(30, 27, 46, 0.08);
          cursor: grab;
        }
        .miga-viewport.is-panning,
        .miga-viewport.is-dragging {
          cursor: grabbing;
        }
        .miga-world-layer {
          position: absolute;
          top: 0;
          left: 0;
          width: ${WORLD_W}px;
          height: ${WORLD_H}px;
          transform-origin: 0 0;
          will-change: transform;
        }
        .miga-mansion-shell {
          position: absolute;
          left: 24px;
          top: 126px;
          width: 2952px;
          height: 1850px;
          border-radius: 20px 20px 10px 10px;
          background: linear-gradient(180deg, #FFF8F0 0%, #F7EEFF 50%, #F4E9F6 100%);
          border: 5px solid #D8B4FE;
          box-shadow: 0 26px 60px rgba(46, 16, 101, 0.22);
          pointer-events: none;
          z-index: 1;
        }
        .miga-garden-base {
          position: absolute;
          left: 0;
          top: 1962px;
          width: 3000px;
          height: 58px;
          border-radius: 0 0 24px 24px;
          background:
            radial-gradient(circle at 120px 26px, #FEF3C7 0 12px, transparent 13px),
            radial-gradient(circle at 2860px 28px, #FBCFE8 0 12px, transparent 13px),
            linear-gradient(180deg, #A7F3D0 0%, #6EE7B7 45%, #34D399 100%);
          border-top: 5px solid #FDE68A;
          pointer-events: none;
          z-index: 6;
        }
        .miga-roof-crown {
          position: absolute;
          top: 0;
          left: 16px;
          width: 2968px;
          height: 146px;
          pointer-events: none;
          z-index: 14;
        }
        .miga-roof-eaves-band {
          position: absolute;
          left: 8px;
          top: 66px;
          width: 2952px;
          height: 74px;
          border-radius: 34px 34px 10px 10px;
          background:
            repeating-linear-gradient(
              90deg,
              rgba(255, 255, 255, 0.2) 0 48px,
              rgba(168, 85, 247, 0.12) 48px 96px
            ),
            linear-gradient(180deg, #C4B5FD 0%, #A78BFA 58%, #9333EA 100%);
          border: 3px solid #7C5AA8;
          border-bottom: 7px solid #FEF08A;
          box-shadow:
            inset 0 4px 12px rgba(255, 255, 255, 0.5),
            0 8px 18px rgba(76, 29, 149, 0.2);
        }
        .miga-roof-attic-img {
          position: absolute;
          left: 50%;
          top: 0;
          height: 146px;
          width: auto;
          transform: translateX(-50%);
          filter: drop-shadow(0 6px 12px rgba(60, 32, 102, 0.26));
          pointer-events: none;
        }
        .miga-room-box {
          position: absolute;
          border-radius: 12px;
          overflow: hidden;
          border: 2px solid rgba(167, 139, 250, 0.45);
          box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.85);
          pointer-events: none;
          z-index: 2;
        }
        .miga-room-bg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          background-size: 100% 100%;
          background-position: center;
          background-repeat: no-repeat;
          pointer-events: none;
        }
        .miga-room-label {
          position: absolute;
          top: 10px;
          left: 12px;
          padding: 4px 12px;
          border-radius: 999px;
          background: rgba(34, 24, 58, 0.68);
          color: #FFFDF9;
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 0.03em;
          border: 1px solid rgba(253, 230, 138, 0.5);
          z-index: 4;
        }
        .miga-floor-slab {
          position: absolute;
          height: 20px;
          border-radius: 6px;
          background: linear-gradient(180deg, #FEF3C7 0%, #E9D5FF 48%, #C4B5FD 100%);
          border-top: 2px solid #FFFDF9;
          border-bottom: 2px solid #A78BFA;
          z-index: 5;
          pointer-events: none;
        }
        .miga-stair-atrium {
          position: absolute;
          left: 1360px;
          top: 140px;
          width: 280px;
          height: 1820px;
          z-index: 12;
          pointer-events: none;
          border-left: 3px solid #C4B5FD;
          border-right: 3px solid #C4B5FD;
          box-shadow: 0 0 26px rgba(139, 92, 246, 0.16);
        }
        .miga-night-veil {
          position: absolute;
          inset: 0;
          background: rgba(15, 23, 42, 0.24);
          pointer-events: none;
          z-index: 260;
          transition: opacity 0.35s ease;
        }
        .miga-entity {
          position: absolute;
          transform: translate(-50%, -100%);
          background: transparent;
          border: none;
          padding: 0;
          cursor: pointer;
          touch-action: none;
          user-select: none;
          z-index: 20;
        }
        .miga-bed-quilt-fg {
          position: absolute;
          left: 50%;
          bottom: 4px;
          width: 96%;
          height: 46%;
          transform: translateX(-50%);
          border-radius: 18px 18px 14px 14px;
          background: linear-gradient(135deg, #FBCFE8 0%, #DDD6FE 55%, #C4B5FD 100%);
          border: 2.5px solid #FFFDF9;
          box-shadow: 0 4px 12px rgba(76, 29, 149, 0.24);
          pointer-events: none;
        }
        .miga-entity.can-drag {
          cursor: grab;
        }
        .miga-entity.is-dragging {
          cursor: grabbing;
          filter: drop-shadow(0 18px 20px rgba(30, 27, 46, 0.34));
        }
        .miga-entity.is-selected {
          outline: 3px dashed #A855F7;
          outline-offset: 5px;
          border-radius: 14px;
          background: rgba(168, 85, 247, 0.08);
        }
        .miga-entity.is-anchor-target {
          outline: 3px solid #F472B6;
          outline-offset: 6px;
          border-radius: 18px;
          box-shadow: 0 0 24px rgba(244, 114, 182, 0.55);
        }
        .miga-entity-inner {
          position: relative;
          display: block;
          transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .miga-entity-img {
          display: block;
          width: 100%;
          height: auto;
          pointer-events: none;
          filter: drop-shadow(0 6px 8px rgba(30, 27, 46, 0.16));
        }
        .miga-lamp-halo {
          position: absolute;
          left: 50%;
          top: 46%;
          width: 185%;
          height: 185%;
          transform: translate(-50%, -50%);
          border-radius: 50%;
          background: radial-gradient(circle, rgba(254, 240, 138, 0.45) 0%, rgba(251, 191, 36, 0.14) 45%, transparent 72%);
          pointer-events: none;
        }
        .miga-anchor-hint {
          position: absolute;
          top: -34px;
          left: 50%;
          transform: translateX(-50%);
          white-space: nowrap;
          padding: 4px 10px;
          border-radius: 999px;
          background: linear-gradient(135deg, #EC4899 0%, #A855F7 100%);
          color: #FFFFFF;
          font-size: 12px;
          font-weight: 800;
          box-shadow: 0 4px 12px rgba(236, 72, 153, 0.36);
          pointer-events: none;
          z-index: 40;
        }
        @keyframes migaFloatUp {
          0% { transform: translate(-50%, 0) scale(0.85); opacity: 0; }
          20% { opacity: 1; }
          100% { transform: translate(-50%, -38px) scale(1.1); opacity: 0; }
        }
        @keyframes migaBouncePopA {
          0% { transform: scale(1); }
          35% { transform: scale(1.08, 0.94); }
          70% { transform: scale(0.97, 1.04); }
          100% { transform: scale(1); }
        }
        @keyframes migaBouncePopB {
          0% { transform: scale(1); }
          35% { transform: scale(1.08, 0.94); }
          70% { transform: scale(0.97, 1.04); }
          100% { transform: scale(1); }
        }
        @keyframes migaSwingSway {
          0%, 100% { transform: rotate(-4deg); }
          50% { transform: rotate(4deg); }
        }
        .miga-bounce-pop-a {
          animation: migaBouncePopA 380ms ease-out;
        }
        .miga-bounce-pop-b {
          animation: migaBouncePopB 380ms ease-out;
        }
        .miga-doll-swinging {
          transform-origin: 50% 10%;
          animation: migaSwingSway 2.2s ease-in-out infinite;
        }
        .miga-doll-sleeping {
          transform: rotate(-16deg) translateY(8px);
        }
        .miga-float-fx {
          position: absolute;
          top: -18px;
          left: 50%;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 3px 8px;
          border-radius: 999px;
          background: rgba(255, 253, 249, 0.94);
          border: 1.5px solid #C084FC;
          color: #4C1D95;
          font-size: 12px;
          font-weight: 800;
          white-space: nowrap;
          pointer-events: none;
          box-shadow: 0 4px 10px rgba(76, 29, 149, 0.16);
        }
        .miga-float-notes {
          position: absolute;
          top: -22px;
          left: 50%;
          pointer-events: none;
          display: flex;
          gap: 6px;
          animation: migaFloatUp 1.9s ease-out infinite;
        }
        .miga-doll-nametag {
          position: absolute;
          bottom: -16px;
          left: 50%;
          transform: translateX(-50%);
          padding: 2px 8px;
          border-radius: 999px;
          background: rgba(30, 27, 46, 0.78);
          color: #FFFDF9;
          font-size: 11px;
          font-weight: 800;
          white-space: nowrap;
          pointer-events: none;
        }
        .miga-furn-toolbar {
          position: absolute;
          transform: translate(-50%, -100%);
          z-index: 420;
          display: flex;
          align-items: center;
          gap: 4px;
          padding: 6px 8px;
          border-radius: 999px;
          background: rgba(30, 27, 46, 0.92);
          border: 1.5px solid #FDE68A;
          box-shadow: 0 10px 26px rgba(30, 27, 46, 0.36);
          white-space: nowrap;
        }
        .miga-tool-btn {
          min-height: 32px;
          padding: 4px 9px;
          border-radius: 999px;
          border: 1px solid rgba(233, 213, 255, 0.25);
          background: rgba(255, 255, 255, 0.1);
          color: #FFFDF9;
          font-size: 12px;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 4px;
          cursor: pointer;
        }
        .miga-tool-btn:hover {
          background: rgba(168, 85, 247, 0.55);
        }
        .miga-tool-btn.danger:hover {
          background: rgba(225, 29, 72, 0.72);
        }
        .miga-speech-overlay {
          position: absolute;
          left: 50%;
          bottom: 12px;
          transform: translateX(-50%);
          max-width: min(92%, 560px);
          padding: 9px 15px;
          border-radius: 16px;
          background: rgba(255, 253, 249, 0.96);
          border: 2px solid #A855F7;
          box-shadow: 0 10px 26px rgba(30, 27, 46, 0.22);
          color: #1E1B2E;
          font-size: 0.86rem;
          line-height: 1.45;
          z-index: 30;
          pointer-events: none;
        }
        .miga-speech-speaker {
          font-weight: 800;
          color: #7C3AED;
          margin-right: 4px;
        }
        .miga-mode-hint-row {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: -2px;
        }
        .miga-mode-hint-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 4px 12px;
          border-radius: 999px;
          background: rgba(243, 232, 255, 0.88);
          border: 1px solid #DDD6FE;
          color: #5B21B6;
          font-size: 0.75rem;
          font-weight: 700;
          line-height: 1.3;
        }
        .miga-backpack {
          border-radius: 16px;
          background: #FFFFFF;
          border: 1.5px solid #E9D5FF;
          padding: 10px 12px;
          display: flex;
          flex-direction: column;
          gap: 9px;
        }
        .miga-backpack-head {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .miga-backpack-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .miga-bp-tab {
          min-height: 34px;
          padding: 4px 11px;
          border-radius: 10px;
          border: 1.5px solid #E9D5FF;
          background: #FAF5FF;
          color: #5B21B6;
          font-size: 0.78rem;
          font-weight: 700;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          cursor: pointer;
        }
        .miga-bp-tab.active {
          background: #6D28D9;
          border-color: #6D28D9;
          color: #FFFFFF;
        }
        .miga-bp-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
          gap: 8px;
          max-height: 210px;
          overflow-y: auto;
          padding-right: 2px;
        }
        .miga-bp-card {
          padding: 8px;
          border-radius: 13px;
          border: 1.5px solid #EDE9FE;
          background: #FFFDF9;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 5px;
          text-align: center;
          cursor: pointer;
          transition: border-color 0.14s ease, transform 0.14s ease;
        }
        .miga-bp-card:hover:not(:disabled) {
          border-color: #A855F7;
          transform: translateY(-1px);
        }
        .miga-bp-card.is-active {
          border-color: #EC4899;
          background: #FDF2F8;
        }
        .miga-bp-thumb {
          width: 52px;
          height: 52px;
          object-fit: contain;
        }
        .miga-bp-name {
          font-size: 0.76rem;
          font-weight: 700;
          color: #1E1B2E;
          line-height: 1.25;
        }
        .miga-bp-meta {
          font-size: 0.7rem;
          font-weight: 700;
          color: #7C3AED;
        }
        .miga-trophy-modal {
          position: fixed;
          inset: 0;
          z-index: 92;
          background: rgba(18, 12, 34, 0.56);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
        }
        .miga-trophy-panel {
          width: min(94vw, 540px);
          max-height: 82vh;
          overflow-y: auto;
          border-radius: 22px;
          background: #FFFDF9;
          border: 2px solid #FDE68A;
          padding: 18px;
          box-shadow: 0 20px 50px rgba(30, 27, 46, 0.34);
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        @media (prefers-reduced-motion: reduce) {
          .miga-float-notes,
          .miga-bounce-pop-a,
          .miga-bounce-pop-b,
          .miga-doll-swinging {
            animation: none !important;
          }
        }
      `}</style>

      {/* Top Row: 5-Key Room Camera Switcher + Zoom + Mode Toggle */}
      <div className="miga-hud-top">
        <div
          className="miga-room-pills"
          role="group"
          aria-label="房间视角快切"
        >
          <button
            type="button"
            className={`miga-room-pill ${focusedRoom === 'all' ? 'active' : ''}`}
            data-testid="btn-room-focus-all"
            onClick={() => {
              playTap(soundEnabled);
              focusRoom('all');
            }}
          >
            <Home size={14} />
            <span>全栋全景</span>
          </button>
          {MIGA_ROOMS_META.map((room) => (
            <button
              key={room.id}
              type="button"
              className={`miga-room-pill ${focusedRoom === room.id ? 'active' : ''}`}
              data-testid={`btn-room-focus-${room.id}`}
              onClick={() => {
                playTap(soundEnabled);
                focusRoom(room.id);
              }}
            >
              <span>{ROOM_PILL_LABELS[room.id] ?? room.name}</span>
            </button>
          ))}
        </div>

        <div className="miga-hud-right">
          <div className="miga-zoom-group" role="group" aria-label="画面缩放控制">
            <button
              type="button"
              className="miga-zoom-btn"
              data-testid="btn-zoom-out"
              aria-label="缩小画面"
              onClick={() => {
                playTap(soundEnabled);
                zoomOut();
              }}
            >
              <Minus size={14} />
            </button>
            <button
              type="button"
              className="miga-zoom-btn"
              data-testid="btn-zoom-reset"
              aria-label="重置视角"
              onClick={() => {
                playTap(soundEnabled);
                resetView();
              }}
            >
              {zoomPct}%
            </button>
            <button
              type="button"
              className="miga-zoom-btn"
              data-testid="btn-zoom-in"
              aria-label="放大画面"
              onClick={() => {
                playTap(soundEnabled);
                zoomIn();
              }}
            >
              <Plus size={14} />
            </button>
          </div>

          <div className="miga-mode-switch" role="group" aria-label="星屋模式切换">
            <button
              type="button"
              className={`miga-mode-btn ${mode === 'play' ? 'active' : ''}`}
              data-testid="btn-mode-play"
              aria-pressed={mode === 'play'}
              onClick={() => handleToggleMode('play')}
            >
              <Sparkles size={14} />
              <span>游玩互动</span>
            </button>
            <button
              type="button"
              className={`miga-mode-btn ${mode === 'decorate' ? 'active' : ''}`}
              data-testid="btn-mode-decorate"
              aria-pressed={mode === 'decorate'}
              disabled={!unlockInfo.unlocked}
              onClick={() => handleToggleMode('decorate')}
            >
              <Hammer size={14} />
              <span>自由装修</span>
            </button>
          </div>
        </div>
      </div>

      {/* Second Row: Wardrobe, Gacha, Shop, Sky & Visiting Dolls Quick Actions */}
      <div className="miga-action-row">
        <div className="miga-action-btns">
          <button
            type="button"
            className="miga-cta-btn wardrobe"
            data-testid="btn-open-wardrobe"
            disabled={!unlockInfo.unlocked}
            onClick={() => {
              if (!unlockInfo.unlocked) return;
              playTap(soundEnabled);
              if (onOpenWardrobe) {
                onOpenWardrobe();
              } else {
                showSpeech('魔法换装间', '14 层零穿模甜酷换装间已准备就绪！');
              }
            }}
          >
            <Shirt size={16} />
            <span>魔法换装间</span>
          </button>

          <button
            type="button"
            className="miga-cta-btn gacha"
            data-testid="btn-open-gacha"
            disabled={!unlockInfo.unlocked}
            onClick={() => {
              if (!unlockInfo.unlocked) return;
              playTap(soundEnabled);
              onOpenShop('gacha');
            }}
          >
            <Gift size={16} />
            <span>星光扭蛋机</span>
            <span
              className="miga-pill-count"
              data-testid="cabin-gacha-token-badge"
            >
              {gachaTokens}
            </span>
          </button>

          <button
            type="button"
            className="miga-cta-btn shop"
            data-testid="btn-open-cabin-shop"
            disabled={!unlockInfo.unlocked}
            onClick={() => {
              if (!unlockInfo.unlocked) return;
              playTap(soundEnabled);
              onOpenShop('shop');
            }}
          >
            <ShoppingBag size={16} />
            <span>好物商店</span>
            <span
              className="miga-pill-count"
              data-testid="cabin-owned-progress"
            >
              {ownedCount}/{totalCatalogCount}
            </span>
          </button>
        </div>

        <div className="miga-action-btns">
          <button
            type="button"
            className="miga-cta-btn sky"
            data-testid="btn-cycle-sky"
            onClick={() => {
              playTap(soundEnabled);
              const idx = SKY_CYCLE.indexOf(skyMode);
              const next = SKY_CYCLE[(idx + 1) % SKY_CYCLE.length] ?? 'sunny';
              setSkyMode(next);
              showSpeech('天空窗景', SKY_META[next].quote);
            }}
          >
            {skyMode === 'sunny' ? (
              <Sun size={15} />
            ) : skyMode === 'sunset' ? (
              <Sunset size={15} />
            ) : (
              <Moon size={15} />
            )}
            <span>{SKY_META[skyMode].label}</span>
          </button>

          <button
            type="button"
            className="miga-cta-btn sky"
            data-testid="btn-toggle-fullscreen"
            aria-pressed={isFullscreen}
            onClick={() => {
              playTap(soundEnabled);
              setIsFullscreen((v) => !v);
            }}
          >
            <Maximize2 size={15} />
            <span>{isFullscreen ? '退出全屏' : '全屏大屋'}</span>
          </button>

          <button
            type="button"
            className="miga-cta-btn sky"
            data-testid="btn-toggle-backpack"
            onClick={() => {
              playTap(soundEnabled);
              setBackpackOpen((v) => !v);
            }}
          >
            <Package size={15} />
            <span>{mode === 'decorate' ? '家具背包' : '串门与背包'}</span>
            {backpackOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
        </div>
      </div>

      {/* Mode Hint & Decorate Quick-Fill Toolbar */}
      <div className="miga-mode-hint-row">
        {hasEmpty4FRooms && unlockInfo.unlocked && (
          <button
            type="button"
            className="miga-cta-btn autofill"
            style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.78rem' }}
            data-testid="btn-populate-4f-rooms"
            onClick={handlePopulate4FNewRooms}
          >
            <Sparkles size={14} />
            <span>一键布置 4F 新房（保留 1–3F）</span>
          </button>
        )}
        {mode === 'decorate' && unlockInfo.unlocked && (
          <button
            type="button"
            className="miga-cta-btn autofill"
            style={{ minHeight: 34, padding: '4px 12px', fontSize: '0.78rem' }}
            data-testid="btn-auto-fill-owned"
            onClick={handleAutoFillOwnedItems}
          >
            <Wand2 size={14} />
            <span>
              一键填充已购好物
              {unplacedOwnedItems.length > 0 ? ` (${unplacedOwnedItems.length})` : ''}
            </span>
          </button>
        )}
        <div className="miga-mode-hint-chip" data-testid="miga-mode-hint-chip">
          {mode === 'decorate'
            ? '装修模式：拖拽家具跨 8 房摆放 · 点击弹出调整环'
            : '互动模式：单指漫游 · 双指缩放 · 拖角色到床/书桌/魔镜/甜品桌'}
        </div>
      </div>

      {/* Parent Anti-Distraction Lock Banner */}
      {!unlockInfo.unlocked && (
        <div
          className="cabin-lock-banner"
          data-testid="cabin-lock-banner"
          role="status"
        >
          <Lock size={17} />
          <span>
            今日还差 {unlockInfo.remainingLevels} 关即可解锁自由装修、魔法换装间与商店，当前可温和参观六房星屋并与小伙伴互动！
          </span>
        </div>
      )}

      {/* Main Interactive 2x2 Townhouse Viewport */}
      <div
        ref={viewportRef}
        className={`miga-viewport ${
          gestureMode === 'pan'
            ? 'is-panning'
            : gestureMode === 'drag-entity'
              ? 'is-dragging'
              : ''
        }`}
        style={{ background: SKY_META[skyMode].bg }}
        data-testid="miga-town-viewport"
        data-gesture-mode={gestureMode}
        {...viewportPointerHandlers}
      >
        {/* Subtle ambient sky SVG clouds / stars */}
        <svg
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
          }}
          viewBox="0 0 1200 600"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          {skyMode === 'starry' ? (
            <>
              <circle cx="110" cy="70" r="2.6" fill="#FDE68A" opacity="0.88" />
              <circle cx="290" cy="48" r="2" fill="#E9D5FF" opacity="0.8" />
              <circle cx="520" cy="82" r="2.8" fill="#FDE68A" opacity="0.9" />
              <circle cx="810" cy="54" r="2.2" fill="#FBCFE8" opacity="0.85" />
              <circle cx="1060" cy="78" r="3" fill="#FDE68A" opacity="0.92" />
              <path
                d="M 1020 34 A 24 24 0 1 0 1020 82 A 19 19 0 1 1 1020 34 Z"
                fill="#FDE68A"
                opacity="0.85"
              />
            </>
          ) : (
            <>
              <g fill="#FFFFFF" opacity={skyMode === 'sunset' ? 0.55 : 0.78}>
                <ellipse cx="140" cy="76" rx="54" ry="20" />
                <ellipse cx="174" cy="68" rx="34" ry="18" />
                <ellipse cx="960" cy="64" rx="64" ry="22" />
                <ellipse cx="1008" cy="56" rx="38" ry="18" />
              </g>
            </>
          )}
        </svg>

        {/* 2640 x 1480 3-Floor 6-Room Panoramic Mansion World Canvas */}
        <div
          ref={worldLayerRef}
          className="miga-world-layer"
          data-testid="miga-world-canvas"
        >
          {/* Outer Mansion Pastel Architectural Frame */}
          <div className="miga-mansion-shell" aria-hidden="true" />

          {/* 3D Star-Moon Attic Rooftop Crown spanning full 2640px mansion */}
          <div className="miga-roof-crown" data-testid="miga-rooftop-attic" aria-hidden="true">
            <div className="miga-roof-eaves-band" />
            <img
              src="./art/cabin/house-rooftop-attic.webp"
              alt=""
              className="miga-roof-attic-img"
              draggable={false}
            />
          </div>

          {/* 6 Linked Rooms: Unobstructed Full-Bleed 3D Room Illustrations (background-size: 100% 100%) */}
          {MIGA_ROOMS_META.map((room) => {
            const customRoomItem: ExpandedCabinItemDef | undefined =
              activeRoomTheme !== 'room-cream'
                ? CABIN_ITEM_BY_ID[activeRoomTheme]
                : undefined;
            const themeAsset =
              customRoomItem?.assetPath ?? room.defaultRoomBgAsset;
            const themeFilter = customRoomItem?.visualFilter;
            return (
              <div
                key={room.id}
                className="miga-room-box"
                data-testid={`miga-room-${room.id}`}
                style={{
                  left: `${room.bounds.x}px`,
                  top: `${room.bounds.y}px`,
                  width: `${room.bounds.width}px`,
                  height: `${room.bounds.height}px`,
                  background: room.wallBg,
                }}
              >
                <div
                  className="miga-room-bg"
                  style={{
                    backgroundImage: `url(${themeAsset})`,
                    backgroundSize: '100% 100%',
                    ...(themeFilter ? { filter: themeFilter } : {}),
                  }}
                />
                <div className="miga-room-label">{room.fullTitle}</div>
              </div>
            );
          })}

          {/* Split Between-Floor Moldings across 4 Floors (z-index 5 < elevator z-index 12) */}
          <div className="miga-floor-slab" style={{ left: '34px', top: '580px', width: '1328px' }} aria-hidden="true" />
          <div className="miga-floor-slab" style={{ left: '1638px', top: '580px', width: '1328px' }} aria-hidden="true" />
          <div className="miga-floor-slab" style={{ left: '34px', top: '1040px', width: '1328px' }} aria-hidden="true" />
          <div className="miga-floor-slab" style={{ left: '1638px', top: '1040px', width: '1328px' }} aria-hidden="true" />
          <div className="miga-floor-slab" style={{ left: '34px', top: '1500px', width: '1328px' }} aria-hidden="true" />
          <div className="miga-floor-slab" style={{ left: '1638px', top: '1500px', width: '1328px' }} aria-hidden="true" />

          {/* Storybook Garden Lawn Foundation Base */}
          <div className="miga-garden-base" aria-hidden="true" />

          {/* Continuous 4-Floor Central Star-Moon Glass Elevator Atrium (z-index 12) */}
          <div className="miga-stair-atrium" aria-hidden="true">
            <CentralSpiralStaircase lampOn={cabin.lampOn} skyMode={skyMode} />
          </div>

          {/* Placed Furniture, Trophies & Pets (2.5D yPct depth sorted!) */}
          {placements.map((placement) => {
            const item = CABIN_ITEM_BY_ID[placement.itemId];
            if (!item || !isValidMigaRoomId(placement.roomId)) return null;
            const pos = roomToWorldCoords(
              placement.roomId,
              placement.xPct,
              placement.yPct
            );
            const baseWidth = getTownItemBaseWidthPx(item);
            const scale = placement.scale ?? 1;
            const widthPx = Math.round(baseWidth * scale);
            const baseZIndex = getPlacementZIndex(placement, item);
            const isSelected =
              mode === 'decorate' && selectedInstanceId === placement.instanceId;
            const isDraggingThis =
              activeDrag?.entityType === 'furniture' &&
              activeDrag.id === placement.instanceId;
            const isAnchorHighlight =
              hoveredAnchor?.placement.instanceId === placement.instanceId;
            const isLampGlow =
              item.interactionKind === 'lamp' && cabin.lampOn;
            const zIndex = isLampGlow ? Math.max(baseZIndex, 268) : baseZIndex;
            const isMusicPlaying = Boolean(playingMusicIds[placement.instanceId]);
            const bounceKey = bouncingIds[placement.instanceId] ?? 0;

            return (
              <button
                key={placement.instanceId}
                type="button"
                className={`miga-entity ${canDragFurniture ? 'can-drag' : ''} ${
                  isDraggingThis ? 'is-dragging' : ''
                } ${isSelected ? 'is-selected' : ''} ${
                  isAnchorHighlight ? 'is-anchor-target' : ''
                }`}
                data-testid={`miga-item-${placement.instanceId}`}
                data-item-id={item.id}
                data-room-id={placement.roomId}
                aria-label={`${item.name}（${MIGA_ROOM_BY_ID[placement.roomId].name}）`}
                style={{
                  left: `${pos.worldX.toFixed(1)}px`,
                  top: `${pos.worldY.toFixed(1)}px`,
                  width: `${widthPx}px`,
                  zIndex,
                }}
                onPointerDown={createEntityPointerDownHandler({
                  entityType: 'furniture',
                  id: placement.instanceId,
                  roomId: placement.roomId,
                  roomZone: item.roomZone ?? 'floor',
                  startXPct: placement.xPct,
                  startYPct: placement.yPct,
                })}
                onClick={() => handleFurnitureClick(placement, item)}
              >
                {isAnchorHighlight && hoveredAnchor && (
                  <span className="miga-anchor-hint">{hoveredAnchor.hintLabel}</span>
                )}
                {isLampGlow && <span className="miga-lamp-halo" aria-hidden="true" />}
                {isMusicPlaying && (
                  <span className="miga-float-notes" aria-hidden="true">
                    <SvgMusicNote color="#A855F7" size={20} />
                    <SvgMusicNote color="#EC4899" size={16} />
                  </span>
                )}
                <span
                  className={`miga-entity-inner ${
                    bounceKey > 0
                      ? bounceKey % 2 === 1
                        ? 'miga-bounce-pop-a'
                        : 'miga-bounce-pop-b'
                      : ''
                  }`}
                  style={{
                    transform: placement.flipped ? 'scaleX(-1)' : undefined,
                  }}
                >
                  <img
                    src={item.assetPath}
                    alt={item.name}
                    className="miga-entity-img"
                    style={
                      item.visualFilter
                        ? {
                            filter: `${item.visualFilter} drop-shadow(0 6px 8px rgba(30, 27, 46, 0.16))`,
                          }
                        : undefined
                    }
                    draggable={false}
                  />
                </span>
              </button>
            );
          })}

          {/* Multi-Character Visiting Dolls (PaperDollRenderer 14-Layer Zero-Clipping SVG) */}
          {dollsOnStage.map((doll) => {
            const charDef = DOLL_CHARACTER_BY_ID[doll.dollId];
            if (!charDef) return null;
            const pos = roomToWorldCoords(doll.roomId, doll.xPct, doll.yPct);
            const outfit = getDollOutfitForCharacter(cabin.dollOutfits, doll.dollId);
            const isDraggingThis =
              activeDrag?.entityType === 'doll' && activeDrag.id === doll.dollId;
            const isSleeping = doll.activity === 'sleep';
            const effectiveExpr: DollExpression =
              doll.expressionOverride ?? outfit.expression ?? 'happy';

            // Compute 2.5D depth: tuck cleanly in front of active bed/swing anchor
            let dollZ = 30 + Math.round(doll.yPct * 2) + 2;
            if (doll.anchorInstanceId) {
              const anchorPlacement = placements.find(
                (p) => p.instanceId === doll.anchorInstanceId
              );
              const anchorDef = anchorPlacement
                ? CABIN_ITEM_BY_ID[anchorPlacement.itemId]
                : undefined;
              if (anchorPlacement && anchorDef) {
                dollZ = getPlacementZIndex(anchorPlacement, anchorDef) + 6;
              }
            }

            const isDango = doll.dollId === 'dango';
            const dollSizePx = charDef.bodyType === 'dango' ? 128 : 154;

            return (
              <button
                key={doll.dollId}
                type="button"
                className={`miga-entity can-drag ${isDraggingThis ? 'is-dragging' : ''}`}
                data-testid={isDango ? 'cabin-mascot-btn' : `miga-doll-${doll.dollId}`}
                data-doll-id={doll.dollId}
                data-doll-activity={doll.activity}
                aria-label={`${charDef.name}（可拖到不同房间或家具互动）`}
                style={{
                  left: `${pos.worldX.toFixed(1)}px`,
                  top: `${pos.worldY.toFixed(1)}px`,
                  width: `${dollSizePx}px`,
                  zIndex: dollZ,
                }}
                onPointerDown={createEntityPointerDownHandler({
                  entityType: 'doll',
                  id: doll.dollId,
                  roomId: doll.roomId,
                  roomZone: 'doll',
                  startXPct: doll.xPct,
                  startYPct: doll.yPct,
                })}
                onClick={() => handleDollClick(doll, effectiveExpr)}
              >
                {/* Activity Floating Reactions */}
                {doll.activity === 'sleep' && (
                  <span className="miga-float-fx" data-testid={`doll-fx-sleep-${doll.dollId}`}>
                    <span>Zzz</span>
                  </span>
                )}
                {doll.activity === 'study' && (
                  <span className="miga-float-fx" data-testid={`doll-fx-study-${doll.dollId}`}>
                    <SvgSparkle color="#6366F1" size={14} />
                    <span>专注打气</span>
                  </span>
                )}
                {doll.activity === 'eat_drink' && (
                  <span className="miga-float-fx" data-testid={`doll-fx-eat-${doll.dollId}`}>
                    <Heart size={13} fill="#EC4899" color="#EC4899" />
                    <span>甜蜜充电</span>
                  </span>
                )}
                {doll.activity === 'swing' && (
                  <span className="miga-float-fx" data-testid={`doll-fx-swing-${doll.dollId}`}>
                    <SvgSparkle color="#F59E0B" size={14} />
                    <span>悠闲荡秋千</span>
                  </span>
                )}
                {doll.activity === 'pet_play' && (
                  <span className="miga-float-fx" data-testid={`doll-fx-pet-${doll.dollId}`}>
                    <Heart size={13} fill="#A855F7" color="#A855F7" />
                    <span>萌宠贴贴</span>
                  </span>
                )}

                <span
                  className={`miga-entity-inner ${
                    doll.activity === 'swing'
                      ? 'miga-doll-swinging'
                      : isSleeping
                        ? 'miga-doll-sleeping'
                        : ''
                  }`}
                >
                  <PaperDollRenderer
                    dollId={doll.dollId}
                    outfit={outfit}
                    expression={effectiveExpr}
                    size={dollSizePx}
                    isHeld={isDraggingThis}
                    isSleeping={isSleeping}
                    animateIdle={!isDraggingThis}
                    showShadow={!isSleeping}
                  />
                  {isSleeping && (
                    <span
                      className="miga-bed-quilt-fg"
                      data-testid={`doll-quilt-fg-${doll.dollId}`}
                      aria-hidden="true"
                    />
                  )}
                </span>
                <span className="miga-doll-nametag">{charDef.name}</span>
              </button>
            );
          })}

          {/* Floating Furniture Ring Toolbar (Decorate Mode) */}
          {mode === 'decorate' &&
            unlockInfo.unlocked &&
            selectedPlacement &&
            selectedWorldPos && (
              <div
                className="miga-furn-toolbar"
                data-testid="miga-furn-toolbar"
                style={{
                  left: `${Math.max(180, Math.min(WORLD_W - 180, selectedWorldPos.worldX))}px`,
                  top: `${Math.max(150, selectedWorldPos.worldY - 156)}px`,
                }}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className="miga-tool-btn"
                  data-testid="btn-furn-flip"
                  onClick={handleFlipSelected}
                >
                  <FlipHorizontal2 size={14} />
                  <span>翻转</span>
                </button>
                <button
                  type="button"
                  className="miga-tool-btn"
                  data-testid="btn-furn-scale"
                  onClick={handleCycleScaleSelected}
                >
                  <Maximize2 size={14} />
                  <span>
                    大小：{SCALE_LABELS[selectedPlacement.scale ?? 1] ?? '中'}
                  </span>
                </button>
                <button
                  type="button"
                  className="miga-tool-btn"
                  data-testid="btn-furn-front"
                  onClick={handleBringForwardSelected}
                >
                  <Layers size={14} />
                  <span>前移</span>
                </button>
                <button
                  type="button"
                  className="miga-tool-btn danger"
                  data-testid="btn-furn-remove"
                  onClick={handleRemoveSelected}
                >
                  <Trash2 size={14} />
                  <span>收回</span>
                </button>
              </div>
            )}

          {/* Soft Night Ambience Veil when Lamps Off or Starry Sky (lit lamps sit above at z-index 268) */}
          {(!cabin.lampOn || skyMode === 'starry') && (
            <div
              className="miga-night-veil"
              style={{
                opacity: !cabin.lampOn && skyMode === 'starry' ? 0.42 : 0.24,
              }}
              aria-hidden="true"
            />
          )}
        </div>

        {/* Floating Warm Speech Bubble */}
        {bubble && (
          <div
            className="miga-speech-overlay"
            data-testid="cabin-speech-bubble"
            role="status"
            aria-live="polite"
          >
            <span className="miga-speech-speaker">{bubble.speaker}：</span>
            <span>{bubble.text}</span>
          </div>
        )}
      </div>

      {/* Collapsible Bottom Backpack & Visiting Dolls Drawer */}
      {backpackOpen && (
        <div
          className="miga-backpack"
          data-testid="miga-backpack-drawer"
        >
          <div className="miga-backpack-head">
            <div className="miga-backpack-tabs" role="tablist" aria-label="背包分类">
              <button
                type="button"
                role="tab"
                aria-selected={backpackTab === 'furniture'}
                className={`miga-bp-tab ${backpackTab === 'furniture' ? 'active' : ''}`}
                data-testid="bp-tab-furniture"
                onClick={() => {
                  playTap(soundEnabled);
                  setBackpackTab('furniture');
                }}
              >
                <Armchair size={14} />
                <span>家具摆件</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={backpackTab === 'pet'}
                className={`miga-bp-tab ${backpackTab === 'pet' ? 'active' : ''}`}
                data-testid="bp-tab-pet"
                onClick={() => {
                  playTap(soundEnabled);
                  setBackpackTab('pet');
                }}
              >
                <Heart size={14} />
                <span>萌宠伙伴</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={backpackTab === 'trophy'}
                className={`miga-bp-tab ${backpackTab === 'trophy' ? 'active' : ''}`}
                data-testid="bp-tab-trophy"
                onClick={() => {
                  playTap(soundEnabled);
                  setBackpackTab('trophy');
                }}
              >
                <Trophy size={14} />
                <span>荣誉奖杯</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={backpackTab === 'dolls'}
                className={`miga-bp-tab ${backpackTab === 'dolls' ? 'active' : ''}`}
                data-testid="bp-tab-dolls"
                onClick={() => {
                  playTap(soundEnabled);
                  setBackpackTab('dolls');
                }}
              >
                <Users size={14} />
                <span>小伙伴串门 ({dollsOnStage.length}/4)</span>
              </button>
            </div>

            <div className="miga-action-btns">
              {ownedRoomThemes.length > 1 && unlockInfo.unlocked && (
                <div className="miga-backpack-tabs" aria-label="房间氛围主题">
                  {ownedRoomThemes.map((themeItem) => (
                    <button
                      key={themeItem.id}
                      type="button"
                      className={`miga-bp-tab ${
                        activeRoomTheme === themeItem.id ? 'active' : ''
                      }`}
                      data-testid={`btn-room-theme-${themeItem.id}`}
                      onClick={() => {
                        const res = onEquipCabinItem?.('room', themeItem.id);
                        if (res && !res.ok) {
                          showSpeech(themeItem.name, res.reason ?? '房间主题切换暂未成功。');
                          return;
                        }
                        playPlaceFurniture(soundEnabled);
                        showSpeech(themeItem.name, themeItem.interactQuote);
                      }}
                    >
                      <span>{themeItem.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {unlockInfo.unlocked && (
                <button
                  type="button"
                  className="miga-bp-tab"
                  data-testid="btn-reset-town-layout"
                  onClick={handleResetDefaultLayout}
                >
                  <RotateCcw size={13} />
                  <span>重置推荐布局</span>
                </button>
              )}
            </div>
          </div>

          {backpackTab === 'dolls' ? (
            <div className="miga-bp-grid" data-testid="miga-dolls-grid">
              {DOLL_CHARACTERS.map((char) => {
                const isOnStage = dollsOnStage.some((d) => d.dollId === char.id);
                const isUnlocked = isDollCharacterUnlocked(char.id, ownedSet);
                const outfit = getDollOutfitForCharacter(cabin.dollOutfits, char.id);
                return (
                  <button
                    key={char.id}
                    type="button"
                    className={`miga-bp-card ${isOnStage ? 'is-active' : ''}`}
                    data-testid={`btn-toggle-doll-${char.id}`}
                    onClick={() => handleToggleDollVisiting(char.id)}
                  >
                    <PaperDollRenderer
                      dollId={char.id}
                      outfit={outfit}
                      size={56}
                      animateIdle={false}
                      showShadow={false}
                    />
                    <span className="miga-bp-name">{char.name}</span>
                    <span className="miga-bp-meta">
                      {!isUnlocked
                        ? `${char.starTier} 星待解锁`
                        : isOnStage
                          ? '正在房子里 · 点击收回'
                          : '点击邀请串门'}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="miga-bp-grid" data-testid="miga-backpack-items">
              {backpackItems.map((item) => {
                const placedCount = placementCountByItemId[item.id] ?? 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`miga-bp-card ${placedCount > 0 ? 'is-active' : ''}`}
                    data-testid={`btn-place-item-${item.id}`}
                    disabled={!unlockInfo.unlocked}
                    onClick={() => handlePlaceItemFromBackpack(item)}
                  >
                    <img
                      src={item.assetPath}
                      alt={item.name}
                      className="miga-bp-thumb"
                      style={item.visualFilter ? { filter: item.visualFilter } : undefined}
                      draggable={false}
                    />
                    <span className="miga-bp-name">{item.name}</span>
                    <span className="miga-bp-meta">
                      {placedCount > 0
                        ? `已摆 ${placedCount} 件 · 再放 1 件`
                        : '点击放进当前房'}
                    </span>
                  </button>
                );
              })}
              {backpackItems.length === 0 && (
                <div
                  style={{
                    gridColumn: '1 / -1',
                    padding: '14px 8px',
                    textAlign: 'center',
                    fontSize: '0.82rem',
                    color: '#64748B',
                  }}
                >
                  该分类暂未解锁更多物品，去星光扭蛋机、好物商店或成就荣誉厅收集吧！
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Trophy Cabinet Achievement Progress Modal */}
      {trophyModalOpen && (
        <div
          className="miga-trophy-modal"
          role="dialog"
          aria-modal="true"
          aria-label="星屋荣誉展柜成就进度"
          data-testid="miga-trophy-panel"
          onClick={(e) => {
            if (
              e.target === e.currentTarget &&
              Date.now() - trophyModalOpenedAtRef.current > 200
            ) {
              setTrophyModalOpen(false);
            }
          }}
        >
          <div className="miga-trophy-panel">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AppIcon name="trophy" size={24} />
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#1E1B2E' }}>
                    星屋荣誉展柜
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                    已点亮 {unlockedAchievementCount} / {achievementProgressList.length} 项成长成就
                    {claimableAchievementCount > 0
                      ? ` · 有 ${claimableAchievementCount} 项奖励待领取`
                      : ''}
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="miga-bp-tab"
                data-testid="btn-close-trophy-panel"
                onClick={() => setTrophyModalOpen(false)}
              >
                <X size={14} />
                <span>关闭</span>
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {achievementProgressList
                .filter((a) => a.def.tier === 4 || a.canClaim || a.unlocked)
                .slice(0, 6)
                .map((entry) => (
                  <div
                    key={entry.def.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 14,
                      background: entry.unlocked ? '#FAF5FF' : '#F8FAFC',
                      border: `1.5px solid ${entry.unlocked ? '#C084FC' : '#E2E8F0'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: '0.84rem',
                        fontWeight: 800,
                        color: '#1E1B2E',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        {entry.def.tier === 4 ? (
                          <Award size={15} color="#D97706" />
                        ) : (
                          <Star size={14} color="#7C3AED" />
                        )}
                        <span>{entry.def.title}</span>
                      </span>
                      <span style={{ fontSize: '0.76rem', color: '#6D28D9' }}>
                        {entry.current}/{entry.target} {entry.def.unit}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
                      {entry.def.desc}
                    </div>
                    <div
                      style={{
                        height: 6,
                        borderRadius: 999,
                        background: '#E2E8F0',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          height: '100%',
                          width: `${entry.pct}%`,
                          background: entry.unlocked
                            ? 'linear-gradient(90deg, #A855F7 0%, #F59E0B 100%)'
                            : '#6366F1',
                        }}
                      />
                    </div>
                  </div>
                ))}
            </div>

            {onOpenAchievements && (
              <button
                type="button"
                className="miga-cta-btn wardrobe"
                style={{ justifyContent: 'center' }}
                data-testid="btn-jump-achievements"
                onClick={() => {
                  setTrophyModalOpen(false);
                  onOpenAchievements();
                }}
              >
                <Trophy size={16} />
                <span>前往完整成就墙领取奖励</span>
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
