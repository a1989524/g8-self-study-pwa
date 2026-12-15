import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  ExternalLink,
  Eye,
  FlaskConical,
  Keyboard,
  Lightbulb,
  Map as MapIcon,
  MousePointerClick,
  RotateCcw,
  Sparkles,
  Star,
  Timer,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {
  AppStateV1,
  ChoiceQuestion,
  DrillQuestion,
  EnglishTypeQuestion,
  FillQuestion,
  HistoryHuntQuestion,
  KnowledgePoint,
  LevelNode,
  MathFormulaTip,
  OcclusionQuestion,
  PhysicsObservationTask,
  PoetrySelfCheckQuestion,
  SavedQuestSession,
  SubjectKey,
} from '../core/types';
import type { LevelCompletionOutcome, LevelCompletionPayload } from '../core/rewardEngine';
import {
  diffEnglishWord,
  evaluatePoetrySelfCheck,
  gradeChoice,
  gradeFill,
  gradeOcclusionHotspot,
} from '../core/gradingEngine';
import {
  playCorrect,
  playGentleWrong,
  playLevelClear,
  playTap,
} from '../core/soundEngine';
import {
  KNOWLEDGE_BY_ID,
  OCCLUSION_BY_DIAGRAM_ID,
  PHYSICS8A_PHET_TASKS,
  QUESTION_BY_ID,
} from '../data/catalog';
import { OCCLUSION_SVGS } from '../data/diagrams';
import { ENGLISH_220_WORDS } from '../data/english220';
import { getBlockIdForSubject, LEVEL_BY_ID } from '../data/levelMap';
import {
  getChineseGuideForLevel,
  getMathTipForQuestions,
} from '../data/microLessonsExtra';
import { MASCOT_PATHS } from '../data/iconManifest';
import { AppIcon } from './AppIcon';
import { DiagramPreview } from './DiagramPreview';
import { MathText } from './MathText';

export interface MicroLessonEngineProps {
  level: LevelNode;
  isRevenge?: boolean;
  revengeQuestionIds?: string[];
  state: AppStateV1;
  dateKey: string;
  initialSession?: SavedQuestSession | null;
  nextLevel?: LevelNode | null;
  consecutiveClearsToday: number;
  onCardReviewed: (
    questionId: string,
    subject: SubjectKey,
    passed: boolean,
    wrongChars?: string[]
  ) => void;
  onSaveSession: (session: SavedQuestSession | null) => void;
  onToggleMathHelp: (questionId: string) => void;
  onToggleSound: () => void;
  onLevelComplete: (payload: LevelCompletionPayload) => LevelCompletionOutcome;
  onPhysicsTaskDone?: (taskId: string) => void;
  onStartNextLevel?: (nextLevelId: string) => void;
  onGoToStarHouse?: () => void;
  onExitToMap: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;
const CIRCLED_NUMS = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫';
const SYLLABLE_PALETTE = [
  { bg: '#ccfbf1', fg: '#0f766e', border: '#5eead4' },
  { bg: '#e0e7ff', fg: '#3730a3', border: '#a5b4fc' },
  { bg: '#fef3c7', fg: '#92400e', border: '#fcd34d' },
  { bg: '#fce7f3', fg: '#9d174d', border: '#f9a8d4' },
] as const;

const POEM_CONFUSABLE_MAP: Record<string, string> = {
  皋: '高',
  徙: '徒',
  倚: '椅',
  驱: '躯',
  犊: '读',
  禽: '擒',
  萋: '凄',
  鹦: '樱',
  洲: '州',
  蓬: '篷',
  雁: '燕',
  漠: '莫',
  圆: '园',
  莺: '荧',
  燕: '雁',
  啄: '琢',
  渐: '惭',
  没: '末',
  蹄: '缔',
  嶂: '障',
  蔽: '弊',
  曦: '羲',
  藻: '澡',
  荇: '行',
  盖: '益',
  鸢: '鸳',
  戾: '泪',
  反: '返',
  篱: '离',
  见: '望',
  烽: '峰',
  抵: '底',
  携: '镌',
  玉: '王',
  雀: '鹊',
  锁: '琐',
  鹏: '朋',
  忧: '优',
  患: '串',
};

const CHINESE_OBJ_WARMUPS: Record<
  string,
  { statement: string; isCorrect: boolean; why: string }
> = {
  'ch-obj-01': {
    statement: '《黄鹤楼》“芳草萋萋”形容草木茂盛，应该写草字头“萋”，不是两点水“凄”。',
    isCorrect: true,
    why: '义定偏旁！草木茂盛用草字头艹，两点水“凄”形容寒冷悲凉。',
  },
  'ch-obj-02': {
    statement: '选择问句“今天先复习生物？还是先复习地理？”中间和末尾都要打问号。',
    isCorrect: false,
    why: '选择问句全句只在句末用 1 个问号，中间停顿要用逗号！',
  },
  'ch-obj-03': {
    statement: '《红星照耀中国》是美国记者斯诺深入陕北写成的纪实新闻采访作品。',
    isCorrect: true,
    why: '它不是虚构小说，而是纪实作品，原名《西行漫记》。',
  },
  'ch-obj-04': {
    statement: '现代文阅读中，“承上启下”可以直接套用在文章结尾段的作用里。',
    isCorrect: false,
    why: '段落作用先看位置：中间段才说承上启下，结尾段常答首尾呼应、总结全文、点明主旨。',
  },
};

interface HistoryTrapCheck {
  prompt: string;
  rightText: string;
  wrongText: string;
  why: string;
}

const HISTORY_TRAP_CHECKS: Record<string, HistoryTrapCheck> = {
  'LS-HUNT-01': {
    prompt: '关于 1842 年《南京条约》，下面哪句表述准确无坑？',
    rightText: '割让的是“香港岛”，标志中国开始沦为半殖民地半封建社会。',
    wrongText: '割让的是整个香港地区，是中国新民主主义革命的开端。',
    why: '必防坑：割让的是“香港岛”而非整个香港，且它是中国近代史的开端！',
  },
  'LS-HUNT-02': {
    prompt: '天津乡土高频考点：哪一份条约增开“天津”为商埠？',
    rightText: '1860 年《北京条约》增开天津为商埠，并割九龙司地方一区。',
    wrongText: '1842 年《南京条约》五口通商里就已经增开了天津为商埠。',
    why: '口诀“天天陪酒”：1860 年《北京条约》增开天津，割九龙司地方一区！',
  },
  'LS-HUNT-03': {
    prompt: '洋务运动最终破产失败的根本原因是什么？',
    rightText: '只学西方器物技术，不改变落后的封建制度。',
    wrongText: '洋务派一开始就主张推翻清政府并建立君主立宪制。',
    why: '洋务派根本目的是维护清王朝统治，只学技术不改制度必然失败。',
  },
  'LS-HUNT-04': {
    prompt: '《马关条约》中最能体现列强侵略转向“资本输出”的是哪一条？',
    rightText: '允许日本在通商口岸开设工厂（同时割台湾全岛）。',
    wrongText: '开放广州、厦门、福州、宁波、上海五处为通商口岸。',
    why: '“允许开设工厂”是 1895 年《马关条约》独有高频考点，别与《南京条约》混淆！',
  },
  'LS-HUNT-05': {
    prompt: '戊戌变法与辛亥革命主张建立的政治制度分别是？',
    rightText: '戊戌变法主张君主立宪制；辛亥革命主张民主共和制。',
    wrongText: '戊戌变法与辛亥革命都主张推翻皇帝、建立民主共和制。',
    why: '牢记区分：康梁维新派＝君主立宪制；孙中山革命派＝民主共和制！',
  },
  'LS-HUNT-06': {
    prompt: '关于 1901 年《辛丑条约》，下面哪项判断最准确？',
    rightText: '没有割地条款，但赔款 4.5 亿两最巨额，清政府沦为“洋人的朝廷”。',
    wrongText: '割让台湾全岛和澎湖列岛，赔款 2100 万银元。',
    why: '《辛丑条约》无割地条款，但“保证严禁人民反帝”标志着清政府沦为洋人朝廷。',
  },
  'LS-HUNT-07': {
    prompt: '头号扣分坑自查：辛亥革命推翻了什么制度？',
    rightText: '推翻了存在两千多年的“封建君主专制制度（封建帝制）”。',
    wrongText: '彻底推翻了中国的封建制度和半殖民地社会性质。',
    why: '精准写法必带“君主专制”或“帝制”，绝不能漏写写成“推翻了封建制度”！',
  },
  'LS-HUNT-08': {
    prompt: '中国近代化探索三层递进的正确顺序是？',
    rightText: '器物技术（洋务）→ 政治制度（戊戌/辛亥）→ 思想文化（新文化）。',
    wrongText: '思想文化（新文化）→ 器物技术（洋务）→ 政治制度（戊戌/辛亥）。',
    why: '由表及里、层层深入：先学技术，再变制度，最后革新思想（民主与科学）！',
  },
  'LS-HUNT-09': {
    prompt: '为什么说 1919 年五四运动是新民主主义革命的开端？',
    rightText: '6 月 3 日后运动中心转到上海，工人阶级作为主力登上政治舞台。',
    wrongText: '五四运动全程都在北京举行，只由青年学生单独完成。',
    why: '核心关键词：工人阶级开始登上政治舞台＝新民主主义革命开端！',
  },
  'LS-HUNT-10': {
    prompt: '党史上被称为“生死攸关的转折点”的会议是？',
    rightText: '1935 年长征途中召开的遵义会议（1921 中共一大是开天辟地）。',
    wrongText: '1921 年在上海和嘉兴南湖召开的中国共产党第一次全国代表大会。',
    why: '精准区分：1921 中共一大＝开天辟地；1935 遵义会议＝生死攸关的转折点！',
  },
  'LS-HUNT-11': {
    prompt: '“十四年抗战起点”与“全民族抗战开始”对应哪两个事变？',
    rightText: '1931 年九一八事变是抗战起点；1937 年七七事变是全民族抗战开始。',
    wrongText: '中国人民抗日战争从 1937 年七七事变才正式开始。',
    why: '十四年抗战从 1931 年九一八算到 1945 年，1937 年七七事变是全民族抗战开始！',
  },
  'LS-HUNT-12': {
    prompt: '解放天津与北平（华北全境）的是三大战役中的哪一场？',
    rightText: '平津战役（随后 1949 年 4 月渡江战役占领南京）。',
    wrongText: '淮海战役（随后辽沈战役解放南京）。',
    why: '三大战役：辽沈（东北）、淮海（华东中原）、平津（华北含天津、北平）！',
  },
  'LS-HUNT-13': {
    prompt: '开卷防抄错：太平天国两份纲领文献《天朝田亩制度》与《资政新篇》的分工是？',
    rightText: '《天朝田亩制度》主张绝对平均分地；《资政新篇》首次提出向西方学习、改革内政。',
    wrongText: '《天朝田亩制度》首次提出向西方学习资本主义，且两份文献均在全国顺利实行。',
    why: '核心区分：《天朝田亩制度》＝绝对平均分地，《资政新篇》＝向西方学资本主义，且均未真正实行！',
  },
  'LS-HUNT-14': {
    prompt: '1 字防抄错：兴中会与中国同盟会的组织性质区分正确的是？',
    rightText: '1894 年兴中会是第一个革命“团体”；1905 年中国同盟会是第一个全国规模革命“政党”。',
    wrongText: '1894 年兴中会是第一个全国规模的统一资产阶级革命政党，旧三民主义已明确反帝。',
    why: '牢记 1 字之差：兴中会＝团体，中国同盟会＝政党；旧三民主义（民族、民权、民生）不含明确反帝主张。',
  },
  'LS-HUNT-15': {
    prompt: '按时间轴排雷：1913 年“二次革命”与 1915 年“护国战争”的直接起因分别是？',
    rightText: '1913 年“二次革命”因宋教仁案反袁独裁；1915 年“护国战争”因袁世凯复辟称帝。',
    wrongText: '1913 年“二次革命”是为了反对袁世凯称帝，1915 年“护国战争”由宋教仁遇刺引发。',
    why: '先独裁（1913 二次革命），后称帝（1915 蔡锷等云南护国战争），时间先后绝不能颠倒！',
  },
  'LS-HUNT-16': {
    prompt: '大会分工防混：中共一大与中共二大的核心成果配对正确的是？',
    rightText: '中共一大选陈独秀为中央局书记、确立共产主义目标；中共二大首次提出明确反帝反封建民主革命纲领。',
    wrongText: '中共一大选毛泽东为中央局书记，并在一大上首次提出了彻底反帝反封建的民主革命纲领。',
    why: '一大（1921 上海→嘉兴南湖）选陈独秀任中央局书记；二大（1922）才首次提出反帝反封建民主革命纲领！',
  },
  'LS-HUNT-17': {
    prompt: '开卷精准定位：标志着第一次国共合作正式建立的事件是？',
    rightText: '1924 年 1 月国民党一大召开（确立联俄、联共、扶助农工三大政策），同年创办广州黄埔军校。',
    wrongText: '1923 年中共三大召开标志国共合作正式建立，同年在上海黄浦江畔创办黄浦军校。',
    why: '中共三大是中共单方决定合作，1924 年国民党一大才标志正式建立；“黄埔”带土字旁，非上海“黄浦”！',
  },
  'LS-HUNT-18': {
    prompt: '军史红线区分：南昌起义、三湾改编与古田会议的历史作用分别是？',
    rightText: '南昌起义打响武装反抗第一枪；三湾改编确立党对军队领导；古田会议确立“思想建党、政治建军”。',
    wrongText: '秋收起义打响武装反抗第一枪；古田会议在组织上首次把党支部建在连上。',
    why: '1927.8.1 南昌起义＝第一枪（建军开端）；三湾改编＝组织确立党领军；1929 古田会议＝思想建党、政治建军！',
  },
  'LS-HUNT-19': {
    prompt: '抗战两大节点防混：“全民族抗战开始”与“抗日民族统一战线正式建立”分别是？',
    rightText: '1937 年 7 月七七事变标志全民族抗战开始；1937 年 9 月国共合作宣言发表标志统一战线正式建立。',
    wrongText: '1936 年西安事变和平解决标志抗日民族统一战线正式建立，淞沪会战是全民族抗战起点。',
    why: '西安事变和平解决＝初步形成；七七事变＝全民族抗战开始；1937 年 9 月公开发表国共合作宣言＝正式建立！',
  },
  'LS-HUNT-20': {
    prompt: '双战场名战精准配对：哪一组对应完全无错字、无串场？',
    rightText: '平型关大捷＝八路军主动对日首胜；台儿庄战役＝李宗仁正面战场最大胜仗；百团大战＝彭德怀敌后破袭。',
    wrongText: '台儿庄战役是敌后战场最大胜仗；平型关大捷打破日本三个月灭亡中国的迷梦并使抗战进入相持。',
    why: '平型关（土字底“型”）属敌后八路军首胜，台儿庄（非“抬”）属正面战场最大胜仗，武汉会战使抗战转入相持！',
  },
  'LS-HUNT-21': {
    prompt: '1945 年中共七大的核心历史功绩是哪一项？',
    rightText: '把毛泽东思想确立为党的指导思想并写入党章，为争取抗战最后胜利准备了条件。',
    wrongText: '在长征途中挽救了党和红军，标志着抗日民族统一战线正式建立。',
    why: '牢记区分：1935 遵义会议＝生死攸关转折点；1945 延安中共七大＝毛泽东思想写入党章；“中流砥柱”是石字旁“砥”！',
  },
  'LS-HUNT-22': {
    prompt: '1 字定胜负：1947 年夏刘邓大军千里跃进大别山揭开了什么序幕？',
    rightText: '揭开了人民解放军“战略进攻”的序幕（1948 年三大战役才是“战略决战”）。',
    wrongText: '揭开了人民解放军“战略决战”的序幕，并直接占领南京宣告国民党反动统治覆灭。',
    why: '一字之差绝不能混：挺进大别山＝战略进攻序幕；三大战役＝战略决战；渡江占南京＝反动统治覆灭！',
  },
  'LS-HUNT-23': {
    prompt: '年代与专名双排雷：清政府废除科举制的准确年份与天津制碱名家分别是？',
    rightText: '1905 年清政府废除存在约 1300 年的科举制；天津永利碱厂科学家侯德榜发明“侯氏制碱法”。',
    wrongText: '1898 年戊戌变法彻底废除了科举制；民族工业“短暂的春天”出现在甲午战后。',
    why: '废除科举制在 1905 年（戊戌只废八股）；民族工业“短暂的春天”在一战期间（1914—1918）；“侯德榜”无竖！',
  },
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const copy = [...items];
  let seed = hashSeed(seedStr) || 1;
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

function extractConfusableChar(targetChar: string, note: string): string {
  const mapped = POEM_CONFUSABLE_MAP[targetChar];
  if (mapped && mapped !== targetChar) return mapped;
  const quoted = note.match(/[“"「]([\u4e00-\u9fa5])[”"」]/g);
  if (quoted) {
    for (const token of quoted) {
      const ch = token.slice(1, -1);
      if (ch && ch !== targetChar) return ch;
    }
  }
  return targetChar === '的' ? '得' : '的';
}

function parseSyllableDisplay(syllables: string, word: string): {
  isIrregular: boolean;
  baseWord?: string;
  chunks: string[];
  ipa?: string;
} {
  const ipaMatch = syllables.match(/\/[^/]+\//);
  const ipa = ipaMatch ? ipaMatch[0] : undefined;
  const clean = syllables.replace(/\/[^/]+\//g, '').trim();
  if (clean.includes('→')) {
    const parts = clean.split('→').map((s) => s.trim());
    const pastPart = parts[1] || word;
    return {
      isIrregular: true,
      baseWord: parts[0] || '',
      chunks: pastPart.split(/[-·]/).filter(Boolean),
      ipa,
    };
  }
  const rawChunks = (clean || word).split(/[-·]/).filter(Boolean);
  return {
    isIrregular: false,
    chunks: rawChunks.length > 0 ? rawChunks : [word],
    ipa,
  };
}

function buildMaskIndices(word: string, seedStr: string): number[] {
  const letters = Array.from(word);
  const len = letters.length;
  if (len <= 1) return [0];
  if (len === 2) return [1];
  const maskCount = len >= 6 ? 3 : 2;
  const candidatePositions = letters
    .map((_, i) => i)
    .filter((i) => i > 0); // keep first letter visible for zero-frustration scaffold
  const shuffled = deterministicShuffle(candidatePositions, seedStr);
  return shuffled.slice(0, Math.min(maskCount, candidatePositions.length)).sort((a, b) => a - b);
}

function buildLetterTileBank(
  word: string,
  maskIndices: number[],
  seedStr: string
): Array<{ id: string; char: string }> {
  const missing = maskIndices.map((idx) => word[idx] ?? 'e');
  const pool = ['a', 'e', 'i', 'o', 'u', 'n', 'r', 's', 't', 'l', 'd', 'c'];
  const distractors: string[] = [];
  const shuffledPool = deterministicShuffle(pool, `${seedStr}-dist`);
  for (const ch of shuffledPool) {
    if (distractors.length >= 3) break;
    if (!missing.some((m) => m.toLowerCase() === ch)) {
      distractors.push(ch);
    }
  }
  const all = [...missing, ...distractors];
  return deterministicShuffle(all, `${seedStr}-tiles`).map((ch, i) => ({
    id: `tile-${i}-${ch}`,
    char: ch,
  }));
}

function buildEnglishMeaningOptions(
  target: EnglishTypeQuestion,
  levelWords: EnglishTypeQuestion[]
): Array<{ label: string; isCorrect: boolean }> {
  const distractors: string[] = [];
  const used = new Set<string>([target.chinese.trim()]);
  const sameLevelOthers = deterministicShuffle(
    levelWords.filter((w) => w.id !== target.id),
    `${target.id}-lv`
  );
  for (const w of sameLevelOthers) {
    if (distractors.length >= 3) break;
    const zh = w.chinese.trim();
    if (!used.has(zh)) {
      used.add(zh);
      distractors.push(zh);
    }
  }
  if (distractors.length < 3) {
    const startIdx = hashSeed(target.id) % ENGLISH_220_WORDS.length;
    for (let offset = 0; offset < ENGLISH_220_WORDS.length && distractors.length < 3; offset++) {
      const cand = ENGLISH_220_WORDS[(startIdx + offset) % ENGLISH_220_WORDS.length];
      if (!cand) continue;
      const zh = cand.chinese.trim();
      if (!used.has(zh)) {
        used.add(zh);
        distractors.push(zh);
      }
    }
  }
  const all = [
    { label: target.chinese, isCorrect: true },
    ...distractors.map((label) => ({ label, isCorrect: false })),
  ];
  return deterministicShuffle(all, `${target.id}-opts`);
}

function getHistoryTrapForQuestion(q: HistoryHuntQuestion): HistoryTrapCheck {
  const preset = HISTORY_TRAP_CHECKS[q.id];
  if (preset) return preset;
  return {
    prompt: `核对《${q.unitLesson}》的核心史实，哪一项正确？`,
    rightText: q.keyFact,
    wrongText: `该事件与 ${q.yearOrPeriod} 无关，且不涉及 ${q.tag}。`,
    why: q.trapNote || q.keyFact,
  };
}

type KpPlayStep =
  | { kind: 'diagram'; diagramId: string; occlusion: OcclusionQuestion; svgMarkup: string }
  | { kind: 'phet'; task: PhysicsObservationTask }
  | { kind: 'bug'; statement: string; isTrap: boolean; rightText: string; why: string }
  | { kind: 'typo'; correct: string; wrongExample: string; tip: string };

type EnglishPlayStep =
  | {
      kind: 'listen_mc';
      word: EnglishTypeQuestion;
      options: Array<{ label: string; isCorrect: boolean }>;
    }
  | {
      kind: 'letter_fill';
      word: EnglishTypeQuestion;
      maskIndices: number[];
      tiles: Array<{ id: string; char: string }>;
    };

type PoetryPlayStep = {
  char: string;
  wrongChar: string;
  note: string;
  options: Array<{ char: string; isCorrect: boolean }>;
};

export const MicroLessonEngine: React.FC<MicroLessonEngineProps> = ({
  level,
  isRevenge = false,
  revengeQuestionIds,
  state,
  dateKey,
  initialSession,
  nextLevel,
  consecutiveClearsToday,
  onCardReviewed,
  onSaveSession,
  onToggleMathHelp,
  onToggleSound,
  onLevelComplete,
  onPhysicsTaskDone,
  onStartNextLevel,
  onGoToStarHouse,
  onExitToMap,
}) => {
  const soundEnabled = state.settings.soundEnabled;
  const speechRate = state.settings.speechRate || 0.85;
  const isDirectChallenge = Boolean(isRevenge || level.kind === 'boss');
  const physicsTask: PhysicsObservationTask | undefined = useMemo(
    () =>
      level.physicsTaskId
        ? PHYSICS8A_PHET_TASKS.find((t) => t.id === level.physicsTaskId)
        : undefined,
    [level.physicsTaskId]
  );

  const questions: DrillQuestion[] = useMemo(() => {
    const ids =
      isRevenge && revengeQuestionIds && revengeQuestionIds.length > 0
        ? revengeQuestionIds
        : level.questionIds;
    return ids
      .map((id) => QUESTION_BY_ID[id])
      .filter((q): q is DrillQuestion => Boolean(q));
  }, [isRevenge, revengeQuestionIds, level.questionIds]);

  const levelKp: KnowledgePoint | undefined = useMemo(
    () => (level.kpId ? KNOWLEDGE_BY_ID[level.kpId] : undefined),
    [level.kpId]
  );

  const isKnowledgeSubject =
    level.subject === 'bio' ||
    level.subject === 'geo' ||
    level.subject === 'history' ||
    level.subject === 'physics';
  const isStandalonePhysicsTask = Boolean(physicsTask && questions.length === 0);

  const mathTips: MathFormulaTip[] = useMemo(
    () => (level.subject === 'math' ? getMathTipForQuestions(questions).slice(0, 2) : []),
    [level.subject, questions]
  );

  const chineseGuide = useMemo(
    () => (level.subject === 'chinese' ? getChineseGuideForLevel(level.id) : undefined),
    [level.subject, level.id]
  );

  const isPoetryLesson = useMemo(
    () =>
      !isDirectChallenge &&
      level.subject === 'chinese' &&
      questions.length > 0 &&
      questions[0]?.kind === 'poetry_self_check',
    [isDirectChallenge, level.subject, questions]
  );

  // Build deterministic Knowledge Play steps (Diagram explore -> Optional PhET lab -> 1s Red/Green Bug -> Typo Picker)
  const kpPlaySteps: KpPlayStep[] = useMemo(() => {
    if (isDirectChallenge || !isKnowledgeSubject) return [];
    const steps: KpPlayStep[] = [];
    for (const diagId of level.diagramIds ?? []) {
      const occ = OCCLUSION_BY_DIAGRAM_ID[diagId];
      const svg = OCCLUSION_SVGS[diagId];
      if (occ && svg) {
        steps.push({ kind: 'diagram', diagramId: diagId, occlusion: occ, svgMarkup: svg });
      }
    }
    if (level.subject === 'physics' && physicsTask && questions.length > 0) {
      steps.push({ kind: 'phet', task: physicsTask });
    }
    if (levelKp) {
      const pairs = levelKp.redGreenPairs.slice(0, 2);
      const seed = hashSeed(level.id);
      pairs.forEach((pair, idx) => {
        const showTrap = (seed + idx) % 2 === 0;
        steps.push({
          kind: 'bug',
          statement: showTrap ? pair.wrong : pair.right,
          isTrap: showTrap,
          rightText: pair.right,
          why: pair.why,
        });
      });
      const typos = levelKp.typoRedlines?.slice(0, 2) ?? [];
      for (const tr of typos) {
        steps.push({
          kind: 'typo',
          correct: tr.correct,
          wrongExample: tr.wrongExample,
          tip: tr.tip,
        });
      }
    }
    return steps;
  }, [
    isDirectChallenge,
    isKnowledgeSubject,
    level.subject,
    level.diagramIds,
    level.id,
    physicsTask,
    questions.length,
    levelKp,
  ]);

  // Build deterministic English Play steps (Listening 4-choice -> Missing letter tiles)
  const englishPlaySteps: EnglishPlayStep[] = useMemo(() => {
    if (isDirectChallenge || level.subject !== 'english') return [];
    const engQs = questions.filter((q): q is EnglishTypeQuestion => q.kind === 'english_type');
    if (engQs.length === 0) return [];
    const steps: EnglishPlayStep[] = [];
    for (const w of engQs.slice(0, 5)) {
      steps.push({
        kind: 'listen_mc',
        word: w,
        options: buildEnglishMeaningOptions(w, engQs),
      });
    }
    const coreWords = [...engQs]
      .sort((a, b) => b.word.length - a.word.length)
      .slice(0, Math.min(3, engQs.length));
    for (const w of coreWords) {
      const maskIndices = buildMaskIndices(w.word, `${level.id}-${w.id}`);
      const tiles = buildLetterTileBank(w.word, maskIndices, `${level.id}-${w.id}`);
      steps.push({
        kind: 'letter_fill',
        word: w,
        maskIndices,
        tiles,
      });
    }
    return steps;
  }, [isDirectChallenge, level.subject, level.id, questions]);

  // Build deterministic Poetry Play steps (2-choice confusable character blanks)
  const poetryPlaySteps: PoetryPlayStep[] = useMemo(() => {
    if (!isPoetryLesson) return [];
    const pq = questions[0] as PoetrySelfCheckQuestion | undefined;
    if (!pq) return [];
    return pq.radicalAlerts.slice(0, 3).map((alert, idx) => {
      const wrongChar = extractConfusableChar(alert.char, alert.note);
      const opts = deterministicShuffle(
        [
          { char: alert.char, isCorrect: true },
          { char: wrongChar, isCorrect: false },
        ],
        `${pq.id}-${alert.char}-${idx}`
      );
      return {
        char: alert.char,
        wrongChar,
        note: alert.note,
        options: opts,
      };
    });
  }, [isPoetryLesson, questions]);

  const initialMatchingSession =
    !isRevenge && initialSession && initialSession.levelId === level.id ? initialSession : null;

  const [phase, setPhase] = useState<'learn' | 'play' | 'challenge'>(
    initialMatchingSession ? initialMatchingSession.phase : isDirectChallenge ? 'challenge' : 'learn'
  );
  const [stepIndex, setStepIndex] = useState<number>(initialMatchingSession?.stepIndex ?? 0);
  const [answersSoFar, setAnswersSoFar] = useState<Record<string, boolean>>(
    initialMatchingSession?.answersSoFar ?? {}
  );
  const [wrongIds, setWrongIds] = useState<string[]>(initialMatchingSession?.wrongIds ?? []);
  const [startedAt, setStartedAt] = useState<string>(
    initialMatchingSession?.startedAt ?? new Date().toISOString()
  );
  const sessionStartMsRef = useRef<number>(Date.now());

  // Completion & celebration
  const [completed, setCompleted] = useState(false);
  const [completionOutcome, setCompletionOutcome] = useState<LevelCompletionOutcome | null>(null);
  const completeCalledRef = useRef(false);
  const lastSavedSigRef = useRef<string>('');

  // Telemetry for star calculation (synchronous refs prevent stale closures on last-question actions)
  const [streak, setStreak] = useState(0);

  // Gentle retry round (max 1 time!)
  const [isRetryRound, setIsRetryRound] = useState(false);
  const [retryQueue, setRetryQueue] = useState<DrillQuestion[]>([]);
  const [retryIndex, setRetryIndex] = useState(0);
  const letterResetTimerRef = useRef<number | null>(null);

  const answersSoFarRef = useRef<Record<string, boolean>>(
    initialMatchingSession?.answersSoFar ?? {}
  );
  const wrongIdsRef = useRef<string[]>(initialMatchingSession?.wrongIds ?? []);
  const usedHintsCountRef = useRef<number>(0);
  const skippedCountRef = useRef<number>(0);
  const pendingRetryIdsRef = useRef<string[]>([]);

  const recordAnswerSync = useCallback((qId: string, passed: boolean) => {
    const next = { ...answersSoFarRef.current, [qId]: passed };
    answersSoFarRef.current = next;
    setAnswersSoFar(next);
  }, []);

  const addWrongIdSync = useCallback((qId: string) => {
    if (!wrongIdsRef.current.includes(qId)) {
      const next = [...wrongIdsRef.current, qId];
      wrongIdsRef.current = next;
      setWrongIds(next);
    }
  }, []);

  const addPendingRetryIdSync = useCallback((qId: string) => {
    if (!pendingRetryIdsRef.current.includes(qId)) {
      pendingRetryIdsRef.current = [...pendingRetryIdsRef.current, qId];
    }
  }, []);

  const removePendingRetryIdSync = useCallback((qId: string) => {
    if (pendingRetryIdsRef.current.includes(qId)) {
      pendingRetryIdsRef.current = pendingRetryIdsRef.current.filter((id) => id !== qId);
    }
  }, []);

  const incrementUsedHintsSync = useCallback(() => {
    usedHintsCountRef.current += 1;
  }, []);

  const incrementSkippedSync = useCallback(() => {
    skippedCountRef.current += 1;
  }, []);

  // Learn transient states
  const [learnGuessChoice, setLearnGuessChoice] = useState<number | null>(null);
  const [unlockedPointCount, setUnlockedPointCount] = useState(1);
  const [physicsCheckedSteps, setPhysicsCheckedSteps] = useState<number[]>([]);

  // Play transient states
  const [exploreAllDone, setExploreAllDone] = useState(false);
  const [playPickedIdx, setPlayPickedIdx] = useState<number | null>(null);
  const [playAnswerOk, setPlayAnswerOk] = useState<boolean | null>(null);
  const [engPlayPeekWord, setEngPlayPeekWord] = useState(false);
  const [letterFillSlots, setLetterFillSlots] = useState<Record<number, string>>({});
  const [letterFillUsedTiles, setLetterFillUsedTiles] = useState<Record<number, string>>({});
  const [letterFillErrorSlots, setLetterFillErrorSlots] = useState<number[]>([]);
  const [letterFillSolved, setLetterFillSolved] = useState(false);
  // History positive stopwatch states
  const [histRunning, setHistRunning] = useState(false);
  const [histElapsedSec, setHistElapsedSec] = useState(0);
  const [histFound, setHistFound] = useState(false);

  // Physics observation challenge states
  const [physRevealed, setPhysRevealed] = useState<Record<number, boolean>>({});
  const [physDoneQs, setPhysDoneQs] = useState<Record<number, boolean>>({});

  // Challenge transient states
  const [challengeSubmitted, setChallengeSubmitted] = useState(false);
  const [challengePassed, setChallengePassed] = useState(false);
  const [challengeGuidedSkip, setChallengeGuidedSkip] = useState(false);
  const [selectedOpts, setSelectedOpts] = useState<string[]>([]);
  const [textVal, setTextVal] = useState('');
  const [hintTier, setHintTier] = useState<0 | 1 | 2 | 3>(0);
  const [mathHintOpen, setMathHintOpen] = useState(false);
  const [mathWrongRetrying, setMathWrongRetrying] = useState(false);
  const [engFirstLetterHint, setEngFirstLetterHint] = useState(false);

  // Occlusion challenge states (bubble bank + single-hotspot independent correction)
  const isFirstPassLevel =
    (state.levelProgress?.[level.id]?.completedCount ?? 0) === 0 &&
    !isRevenge &&
    level.kind !== 'boss';
  const [occMode, setOccMode] = useState<'bubble' | 'typing'>(
    isFirstPassLevel ? 'bubble' : 'typing'
  );
  const [occActiveIdx, setOccActiveIdx] = useState(0);
  const [occStatus, setOccStatus] = useState<Record<number, 'pending' | 'solved' | 'retry'>>({});
  const [occInput, setOccInput] = useState('');
  const [occMissCount, setOccMissCount] = useState<Record<number, number>>({});
  const [occRevealedSingle, setOccRevealedSingle] = useState<Record<number, boolean>>({});
  const [occFeedback, setOccFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [occHadMistake, setOccHadMistake] = useState(false);

  // Poetry challenge states
  const [poetryFlipped, setPoetryFlipped] = useState(false);
  const [poetryWrongChars, setPoetryWrongChars] = useState<string[]>([]);

  // History challenge states
  const [histCheckPicked, setHistCheckPicked] = useState<number | null>(null);

  // Speech synthesis availability notice
  const [speechNotice, setSpeechNotice] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const resetChallengeItem = useCallback(() => {
    setChallengeSubmitted(false);
    setChallengePassed(false);
    setChallengeGuidedSkip(false);
    setSelectedOpts([]);
    setTextVal('');
    setHintTier(0);
    setMathHintOpen(false);
    setMathWrongRetrying(false);
    setEngFirstLetterHint(false);
    setOccMode(isFirstPassLevel ? 'bubble' : 'typing');
    setOccActiveIdx(0);
    setOccStatus({});
    setOccInput('');
    setOccMissCount({});
    setOccRevealedSingle({});
    setOccFeedback(null);
    setOccHadMistake(false);
    setPoetryFlipped(false);
    setPoetryWrongChars([]);
    setHistCheckPicked(null);
    setHistRunning(false);
    setHistElapsedSec(0);
    setHistFound(false);
  }, [isFirstPassLevel]);

  const resetPlayItem = useCallback(() => {
    if (letterResetTimerRef.current !== null) {
      window.clearTimeout(letterResetTimerRef.current);
      letterResetTimerRef.current = null;
    }
    setExploreAllDone(false);
    setPlayPickedIdx(null);
    setPlayAnswerOk(null);
    setEngPlayPeekWord(false);
    setLetterFillSlots({});
    setLetterFillUsedTiles({});
    setLetterFillErrorSlots([]);
    setLetterFillSolved(false);
    setHistRunning(false);
    setHistElapsedSec(0);
    setHistFound(false);
  }, []);

  useEffect(() => {
    return () => {
      if (letterResetTimerRef.current !== null) {
        window.clearTimeout(letterResetTimerRef.current);
      }
    };
  }, []);

  // Re-initialize cleanly when switching levels (e.g. clicking "Next Level" on Celebrate screen)
  const levelKey = `${level.id}|${isRevenge ? 'rev' : 'std'}|${revengeQuestionIds?.join(',') ?? ''}`;
  const prevLevelKeyRef = useRef<string>(levelKey);
  useEffect(() => {
    if (prevLevelKeyRef.current === levelKey) return;
    prevLevelKeyRef.current = levelKey;
    const match =
      !isRevenge && initialSession && initialSession.levelId === level.id ? initialSession : null;
    const nextAnswers = match?.answersSoFar ?? {};
    const nextWrong = match?.wrongIds ?? [];
    answersSoFarRef.current = nextAnswers;
    wrongIdsRef.current = nextWrong;
    usedHintsCountRef.current = 0;
    skippedCountRef.current = 0;
    pendingRetryIdsRef.current = [];
    setPhase(match ? match.phase : isDirectChallenge ? 'challenge' : 'learn');
    setStepIndex(match?.stepIndex ?? 0);
    setAnswersSoFar(nextAnswers);
    setWrongIds(nextWrong);
    setStartedAt(match?.startedAt ?? new Date().toISOString());
    sessionStartMsRef.current = Date.now();
    setCompleted(false);
    setCompletionOutcome(null);
    completeCalledRef.current = false;
    lastSavedSigRef.current = '';
    setStreak(0);
    setIsRetryRound(false);
    setRetryQueue([]);
    setRetryIndex(0);
    setLearnGuessChoice(null);
    setUnlockedPointCount(1);
    setPhysicsCheckedSteps([]);
    setPhysRevealed({});
    setPhysDoneQs({});
    resetPlayItem();
    resetChallengeItem();
  }, [levelKey, isRevenge, initialSession, level.id, isDirectChallenge, resetPlayItem, resetChallengeItem]);

  // Active challenge question
  const activeChallengeList = isRetryRound ? retryQueue : questions;
  const activeChallengeIdx = isRetryRound ? retryIndex : stepIndex;
  const currentChallengeQ: DrillQuestion | undefined =
    phase === 'challenge' ? activeChallengeList[activeChallengeIdx] : undefined;

  // Reset transient challenge UI when question index changes
  useEffect(() => {
    if (phase === 'challenge') {
      resetChallengeItem();
    }
  }, [phase, activeChallengeIdx, isRetryRound, resetChallengeItem]);

  // Reset transient play UI when play step index changes
  useEffect(() => {
    if (phase === 'play') {
      resetPlayItem();
    }
  }, [phase, stepIndex, resetPlayItem]);

  // Auto-focus text inputs cleanly
  useEffect(() => {
    if (phase !== 'challenge' || challengeSubmitted || completed) return;
    if (
      currentChallengeQ &&
      (currentChallengeQ.kind === 'fill' ||
        currentChallengeQ.kind === 'math_fill' ||
        currentChallengeQ.kind === 'english_type' ||
        (currentChallengeQ.kind === 'occlusion' && occMode === 'typing'))
    ) {
      inputRef.current?.focus();
    }
  }, [phase, currentChallengeQ, challengeSubmitted, completed, occMode, occActiveIdx]);

  // Positive stopwatch timer for History Step 2
  useEffect(() => {
    if (!histRunning || histFound) return;
    const id = window.setInterval(() => {
      setHistElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [histRunning, histFound]);

  // Speech synthesis helper with graceful fallback on muted/unsupported browsers
  const speakEnglish = useCallback(
    (word: string, rateOverride?: number) => {
      if (!soundEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setSpeechNotice(true);
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(word);
        utt.lang = 'en-US';
        utt.rate = rateOverride ?? speechRate;
        utt.onerror = () => setSpeechNotice(true);
        window.speechSynthesis.speak(utt);
      } catch {
        setSpeechNotice(true);
      }
    },
    [soundEnabled, speechRate]
  );

  // Auto-speak English word on card enter
  useEffect(() => {
    if (completed) return;
    if (phase === 'learn' && level.subject === 'english') {
      const w = questions[stepIndex];
      if (w?.kind === 'english_type') {
        speakEnglish(w.word, Math.min(0.72, speechRate));
      }
    } else if (phase === 'play' && level.subject === 'english') {
      const step = englishPlaySteps[stepIndex];
      if (step) {
        speakEnglish(step.word.word);
      }
    } else if (phase === 'challenge' && currentChallengeQ?.kind === 'english_type') {
      speakEnglish(currentChallengeQ.word);
    }
  }, [
    completed,
    phase,
    stepIndex,
    level.subject,
    questions,
    englishPlaySteps,
    currentChallengeQ,
    speakEnglish,
    speechRate,
  ]);

  // Persist checkpoint on every phase/step/answer change (for valid non-revenge levels)
  const canPersistCheckpoint = !isRevenge && Boolean(LEVEL_BY_ID[level.id]);
  const buildCurrentSession = useCallback((): SavedQuestSession => {
    const safeStepIndex =
      phase === 'challenge'
        ? Math.min(stepIndex, Math.max(0, questions.length - 1))
        : stepIndex;
    return {
      levelId: level.id,
      phase,
      stepIndex: safeStepIndex,
      answersSoFar,
      wrongIds,
      startedAt,
      savedAt: new Date().toISOString(),
    };
  }, [level.id, phase, stepIndex, questions.length, answersSoFar, wrongIds, startedAt]);

  useEffect(() => {
    if (completed || !canPersistCheckpoint) return;
    const sig = JSON.stringify({
      levelId: level.id,
      phase,
      stepIndex,
      answersSoFar,
      wrongIds,
    });
    if (sig === lastSavedSigRef.current) return;
    lastSavedSigRef.current = sig;
    onSaveSession(buildCurrentSession());
  }, [
    completed,
    canPersistCheckpoint,
    level.id,
    phase,
    stepIndex,
    answersSoFar,
    wrongIds,
    buildCurrentSession,
    onSaveSession,
  ]);

  const handlePauseAndExit = useCallback(() => {
    playTap(soundEnabled);
    if (!completed && canPersistCheckpoint) {
      onSaveSession(buildCurrentSession());
    }
    onExitToMap();
  }, [soundEnabled, completed, canPersistCheckpoint, onSaveSession, buildCurrentSession, onExitToMap]);

  // Complete level & enter Celebrate screen
  const finishLevel = useCallback(
    (overrideStats?: {
      totalQuestions: number;
      firstTryCorrectCount: number;
      firstTryWrongIds: string[];
      usedHintsCount: number;
      skippedCount: number;
    }) => {
      if (completeCalledRef.current) return;
      completeCalledRef.current = true;
      // Only clear saved checkpoint when completing the matching non-revenge level (never wipe a paused standard level after Revenge!)
      if (
        canPersistCheckpoint &&
        (!state.savedSession || state.savedSession.levelId === level.id)
      ) {
        onSaveSession(null);
      }

      const latestAnswers = answersSoFarRef.current;
      const finalTotal = overrideStats?.totalQuestions ?? questions.length;
      const finalCorrect =
        overrideStats?.firstTryCorrectCount ??
        questions.filter((q) => latestAnswers[q.id] === true).length;
      const finalWrongIds =
        overrideStats?.firstTryWrongIds ??
        Array.from(
          new Set([
            ...wrongIdsRef.current,
            ...questions.filter((q) => latestAnswers[q.id] === false).map((q) => q.id),
          ])
        );

      const payload: LevelCompletionPayload = {
        levelId: level.id,
        subject: level.subject,
        blockId: getBlockIdForSubject(level.subject),
        dateKey,
        startedAt,
        completedAt: new Date().toISOString(),
        durationSec: Math.max(5, Math.round((Date.now() - sessionStartMsRef.current) / 1000)),
        totalQuestions: finalTotal,
        firstTryCorrectCount: finalCorrect,
        firstTryWrongIds: finalWrongIds,
        usedHintsCount: overrideStats?.usedHintsCount ?? usedHintsCountRef.current,
        skippedCount: overrideStats?.skippedCount ?? skippedCountRef.current,
        isRevenge: Boolean(isRevenge),
        isBoss: level.kind === 'boss',
      };

      const outcome = onLevelComplete(payload);
      setCompletionOutcome(outcome);
      setCompleted(true);
      playLevelClear(soundEnabled, outcome.starsEarned);
    },
    [
      canPersistCheckpoint,
      state.savedSession,
      onSaveSession,
      questions,
      level.id,
      level.subject,
      level.kind,
      dateKey,
      startedAt,
      isRevenge,
      onLevelComplete,
      soundEnabled,
    ]
  );

  // Record a challenge question result truthfully (only first attempt updates answersSoFar & FSRS)
  const recordChallengeOutcome = useCallback(
    (
      q: DrillQuestion,
      passed: boolean,
      options?: { wrongChars?: string[]; guidedSkip?: boolean }
    ) => {
      setChallengeSubmitted(true);
      setChallengePassed(passed);
      if (options?.guidedSkip) {
        setChallengeGuidedSkip(true);
        incrementSkippedSync();
      }

      if (passed) {
        setStreak((s) => {
          const next = s + 1;
          playCorrect(soundEnabled, next);
          return next;
        });
      } else {
        setStreak(0);
        playGentleWrong(soundEnabled);
      }

      if (!isRetryRound && answersSoFarRef.current[q.id] === undefined) {
        recordAnswerSync(q.id, passed);
        if (!passed) {
          addWrongIdSync(q.id);
          if (!options?.guidedSkip) {
            addPendingRetryIdSync(q.id);
          }
        }
        onCardReviewed(q.id, q.subject, passed, options?.wrongChars);
      } else if (!isRetryRound && passed) {
        // Resolved right on the spot (e.g. Math immediate second attempt) -> no need to repeat at end
        removePendingRetryIdSync(q.id);
      }
    },
    [
      soundEnabled,
      isRetryRound,
      incrementSkippedSync,
      recordAnswerSync,
      addWrongIdSync,
      addPendingRetryIdSync,
      removePendingRetryIdSync,
      onCardReviewed,
    ]
  );

  // Advance from current challenge item -> next question -> optional 1-time retry -> Celebrate
  const handleAdvanceChallenge = useCallback(
    (excludeFromRetryId?: string) => {
      playTap(soundEnabled);
      if (isRetryRound) {
        if (retryIndex + 1 < retryQueue.length) {
          setRetryIndex((i) => i + 1);
          return;
        }
        // Cap retry at 1 round — ALWAYS allow completion!
        finishLevel();
        return;
      }

      if (stepIndex + 1 < questions.length) {
        setStepIndex((i) => i + 1);
        return;
      }

      // End of main round: check for gentle 1-time retry (exclude math red-pinned items!)
      const pinnedSet = new Set(state.mathHelpIds ?? []);
      if (excludeFromRetryId) pinnedSet.add(excludeFromRetryId);
      const pendingRetry = questions.filter(
        (q) =>
          pendingRetryIdsRef.current.includes(q.id) &&
          q.id !== excludeFromRetryId &&
          !(q.subject === 'math' && pinnedSet.has(q.id))
      );
      if (pendingRetry.length > 0) {
        setIsRetryRound(true);
        setRetryQueue(pendingRetry);
        setRetryIndex(0);
        return;
      }

      finishLevel();
    },
    [
      soundEnabled,
      isRetryRound,
      retryIndex,
      retryQueue.length,
      stepIndex,
      questions,
      state.mathHelpIds,
      finishLevel,
    ]
  );

  // === Phase Navigation Helpers ===
  const enterPlayPhase = useCallback(() => {
    playTap(soundEnabled);
    const hasPlay =
      (isKnowledgeSubject && kpPlaySteps.length > 0) ||
      (level.subject === 'english' && englishPlaySteps.length > 0) ||
      (isPoetryLesson && poetryPlaySteps.length > 0) ||
      (level.subject === 'chinese' && !isPoetryLesson && Boolean(CHINESE_OBJ_WARMUPS[level.id]));

    if (hasPlay) {
      setPhase('play');
      setStepIndex(0);
    } else {
      setPhase('challenge');
      setStepIndex(0);
    }
  }, [
    soundEnabled,
    isKnowledgeSubject,
    level.subject,
    level.id,
    kpPlaySteps.length,
    englishPlaySteps.length,
    isPoetryLesson,
    poetryPlaySteps.length,
  ]);

  const enterChallengePhase = useCallback(() => {
    playTap(soundEnabled);
    setPhase('challenge');
    setStepIndex(0);
  }, [soundEnabled]);

  // === Bio/Geo Learn Guess Option Ordering ===
  const bioGeoGuessOptions = useMemo(() => {
    const pair = levelKp?.redGreenPairs[0];
    if (!pair) return null;
    const items = [
      { text: pair.right, isRight: true },
      { text: pair.wrong, isRight: false },
    ];
    return {
      pair,
      options: deterministicShuffle(items, `${level.id}-guess`),
    };
  }, [levelKp, level.id]);

  // === Occlusion Bubble Bank (deterministic shuffled answers) ===
  const currentOccBubbles = useMemo(() => {
    if (phase !== 'challenge' || currentChallengeQ?.kind !== 'occlusion') return [];
    const items = currentChallengeQ.hotspots.map((hs) => ({
      num: hs.num,
      label: hs.displayAnswer,
    }));
    return deterministicShuffle(items, `${currentChallengeQ.id}-bubbles`);
  }, [phase, currentChallengeQ]);

  // === Occlusion Single-Hotspot Submission (bubble OR typing) ===
  const submitOcclusionAnswer = useCallback(
    (q: OcclusionQuestion, rawAnswer: string) => {
      const hs = q.hotspots[occActiveIdx];
      if (!hs || !rawAnswer.trim() || challengeSubmitted) return;
      const circled = CIRCLED_NUMS[hs.num - 1] ?? `${hs.num}.`;
      const isOk = gradeOcclusionHotspot(hs, rawAnswer);

      if (isOk) {
        const nextStatus: Record<number, 'pending' | 'solved' | 'retry'> = {
          ...occStatus,
          [hs.num]: 'solved',
        };
        setOccStatus(nextStatus);
        setOccInput('');
        setOccFeedback({ ok: true, msg: `${circled} ${hs.displayAnswer} 填对啦！` });

        const nextPendingIdx = q.hotspots.findIndex((h) => nextStatus[h.num] !== 'solved');
        if (nextPendingIdx >= 0) {
          playCorrect(soundEnabled, streak + 1);
          setOccActiveIdx(nextPendingIdx);
        } else {
          // All hotspots solved!
          recordChallengeOutcome(q, !occHadMistake);
        }
      } else {
        playGentleWrong(soundEnabled);
        setOccHadMistake(true);
        setOccStatus((prev) => ({
          ...prev,
          [hs.num]: 'retry',
        }));
        setOccMissCount((prev) => ({
          ...prev,
          [hs.num]: (prev[hs.num] ?? 0) + 1,
        }));
        setOccInput('');
        setOccFeedback({
          ok: false,
          msg: `差一点！只需重看 ${circled}（已填对的位置稳稳保留）：${hs.hint ?? '试试其他词条'}`,
        });
      }
    },
    [
      occActiveIdx,
      occStatus,
      occHadMistake,
      challengeSubmitted,
      soundEnabled,
      streak,
      recordChallengeOutcome,
    ]
  );

  // === Challenge Submit Handler (MC / Fill / English / Math) ===
  const handleSubmitChallenge = useCallback(() => {
    if (!currentChallengeQ || challengeSubmitted) return;
    if (
      currentChallengeQ.kind === 'mc' ||
      currentChallengeQ.kind === 'multi_mc' ||
      currentChallengeQ.kind === 'math_mc'
    ) {
      if (selectedOpts.length === 0) return;
      const ok = gradeChoice(currentChallengeQ, selectedOpts);
      if (currentChallengeQ.subject === 'math' && !ok) {
        // Math zero-answer-leak gentle nudge: record first-try truthfully, let them retry or pin red label
        if (!isRetryRound && answersSoFarRef.current[currentChallengeQ.id] === undefined) {
          recordAnswerSync(currentChallengeQ.id, false);
          addWrongIdSync(currentChallengeQ.id);
          onCardReviewed(currentChallengeQ.id, 'math', false);
        }
        setStreak(0);
        playGentleWrong(soundEnabled);
        setMathWrongRetrying(true);
        return;
      }
      setMathWrongRetrying(false);
      recordChallengeOutcome(currentChallengeQ, ok);
      return;
    }

    if (currentChallengeQ.kind === 'fill' || currentChallengeQ.kind === 'math_fill') {
      if (!textVal.trim()) return;
      const ok = gradeFill(currentChallengeQ, textVal);
      if (currentChallengeQ.subject === 'math' && !ok) {
        if (!isRetryRound && answersSoFarRef.current[currentChallengeQ.id] === undefined) {
          recordAnswerSync(currentChallengeQ.id, false);
          addWrongIdSync(currentChallengeQ.id);
          onCardReviewed(currentChallengeQ.id, 'math', false);
        }
        setStreak(0);
        playGentleWrong(soundEnabled);
        setMathWrongRetrying(true);
        return;
      }
      setMathWrongRetrying(false);
      recordChallengeOutcome(currentChallengeQ, ok);
      return;
    }

    if (currentChallengeQ.kind === 'english_type') {
      if (!textVal.trim()) return;
      const diff = diffEnglishWord(currentChallengeQ.word, textVal);
      recordChallengeOutcome(currentChallengeQ, diff.isExact);
      return;
    }

    if (currentChallengeQ.kind === 'occlusion' && occMode === 'typing') {
      submitOcclusionAnswer(currentChallengeQ, occInput);
    }
  }, [
    currentChallengeQ,
    challengeSubmitted,
    selectedOpts,
    textVal,
    isRetryRound,
    recordAnswerSync,
    addWrongIdSync,
    onCardReviewed,
    soundEnabled,
    recordChallengeOutcome,
    occMode,
    occInput,
    submitOcclusionAnswer,
  ]);

  // === Open / Advance Hint Kit (`H` key) ===
  const handleTriggerHint = useCallback(() => {
    if (phase !== 'challenge' || completed || !currentChallengeQ) return;
    if (currentChallengeQ.subject === 'math') {
      playTap(soundEnabled);
      if (!mathHintOpen) {
        incrementUsedHintsSync();
      }
      setMathHintOpen((prev) => !prev);
      return;
    }
    if (currentChallengeQ.kind === 'english_type') {
      playTap(soundEnabled);
      if (!engFirstLetterHint) {
        incrementUsedHintsSync();
      }
      setEngFirstLetterHint(true);
      return;
    }
    if (
      currentChallengeQ.kind === 'mc' ||
      currentChallengeQ.kind === 'multi_mc' ||
      currentChallengeQ.kind === 'fill' ||
      currentChallengeQ.kind === 'occlusion'
    ) {
      playTap(soundEnabled);
      if (hintTier === 0) {
        incrementUsedHintsSync();
      }
      setHintTier((prev) => (prev < 3 ? ((prev + 1) as 0 | 1 | 2 | 3) : 3));
    }
  }, [
    phase,
    completed,
    currentChallengeQ,
    soundEnabled,
    mathHintOpen,
    engFirstLetterHint,
    hintTier,
    incrementUsedHintsSync,
  ]);

  // === English Letter Fill Tile Tap ===
  const handleLetterTileClick = useCallback(
    (
      step: Extract<EnglishPlayStep, { kind: 'letter_fill' }>,
      tile: { id: string; char: string }
    ) => {
      if (letterFillSolved) return;
      if (Object.values(letterFillUsedTiles).includes(tile.id)) return;
      const nextEmptyPos = step.maskIndices.find((pos) => !letterFillSlots[pos]);
      if (nextEmptyPos === undefined) return;

      const nextSlots = { ...letterFillSlots, [nextEmptyPos]: tile.char };
      const nextUsed = { ...letterFillUsedTiles, [nextEmptyPos]: tile.id };
      setLetterFillSlots(nextSlots);
      setLetterFillUsedTiles(nextUsed);
      setLetterFillErrorSlots((prev) => prev.filter((p) => p !== nextEmptyPos));
      playTap(soundEnabled);

      const allFilled = step.maskIndices.every((pos) => Boolean(nextSlots[pos]));
      if (allFilled) {
        const wrongPositions = step.maskIndices.filter(
          (pos) =>
            (nextSlots[pos] ?? '').toLowerCase() !== (step.word.word[pos] ?? '').toLowerCase()
        );
        if (wrongPositions.length === 0) {
          setLetterFillSolved(true);
          setLetterFillErrorSlots([]);
          playCorrect(soundEnabled, 2);
        } else {
          playGentleWrong(soundEnabled);
          setLetterFillErrorSlots(wrongPositions);
          // Gently clear ONLY the wrong slots so correct slots stay green!
          const cleanedSlots = { ...nextSlots };
          const cleanedUsed = { ...nextUsed };
          for (const wp of wrongPositions) {
            delete cleanedSlots[wp];
            delete cleanedUsed[wp];
          }
          if (letterResetTimerRef.current !== null) {
            window.clearTimeout(letterResetTimerRef.current);
          }
          letterResetTimerRef.current = window.setTimeout(() => {
            letterResetTimerRef.current = null;
            setLetterFillSlots(cleanedSlots);
            setLetterFillUsedTiles(cleanedUsed);
          }, 380);
        }
      }
    },
    [letterFillSolved, letterFillUsedTiles, letterFillSlots, soundEnabled]
  );

  // === Play Phase Step Advance ===
  const totalPlaySteps = useMemo(() => {
    if (isKnowledgeSubject) return kpPlaySteps.length;
    if (level.subject === 'english') return englishPlaySteps.length;
    if (isPoetryLesson) return poetryPlaySteps.length;
    if (level.subject === 'chinese') return CHINESE_OBJ_WARMUPS[level.id] ? 1 : 0;
    return 0;
  }, [
    isKnowledgeSubject,
    level.subject,
    level.id,
    kpPlaySteps.length,
    englishPlaySteps.length,
    isPoetryLesson,
    poetryPlaySteps.length,
  ]);

  const handleAdvancePlay = useCallback(() => {
    if (stepIndex + 1 < totalPlaySteps) {
      playTap(soundEnabled);
      setStepIndex((i) => i + 1);
    } else {
      enterChallengePhase();
    }
  }, [stepIndex, totalPlaySteps, soundEnabled, enterChallengePhase]);

  // === Derived Current Play/Challenge Data for Keyboard Shortcuts ===
  const currentHistoryTrap = useMemo(() => {
    if (phase !== 'challenge' || currentChallengeQ?.kind !== 'history_hunt') return null;
    const trap = getHistoryTrapForQuestion(currentChallengeQ);
    const options = deterministicShuffle(
      [
        { text: trap.rightText, isCorrect: true },
        { text: trap.wrongText, isCorrect: false },
      ],
      `${currentChallengeQ.id}-htrap`
    );
    return { ...trap, options };
  }, [phase, currentChallengeQ]);

  const currentKpTypoOpts = useMemo(() => {
    if (phase !== 'play' || !isKnowledgeSubject) return null;
    const step = kpPlaySteps[stepIndex];
    if (!step || step.kind !== 'typo') return null;
    return deterministicShuffle(
      [
        { text: step.correct, isCorrect: true },
        { text: step.wrongExample, isCorrect: false },
      ],
      `${level.id}-typo-${stepIndex}`
    );
  }, [phase, isKnowledgeSubject, level.id, kpPlaySteps, stepIndex]);

  // === Global Keyboard Handler ===
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229) return;

      const targetEl = e.target as (EventTarget & { tagName?: string; getAttribute?: (k: string) => string | null }) | null;
      const targetTag = typeof targetEl?.tagName === 'string' ? targetEl.tagName : '';
      const isTyping = targetTag === 'INPUT' || targetTag === 'TEXTAREA';
      const isUtilityControl =
        typeof targetEl?.getAttribute === 'function' &&
        targetEl.getAttribute('data-allow-native-key') === 'true';

      // Esc always pauses & saves (or exits celebrate screen)
      if (e.key === 'Escape') {
        e.preventDefault();
        handlePauseAndExit();
        return;
      }

      // Celebrate screen shortcuts
      if (completed) {
        if (!isTyping && !isUtilityControl && (e.key === 'Enter' || e.code === 'Space')) {
          e.preventDefault();
          if (nextLevel && onStartNextLevel) {
            onStartNextLevel(nextLevel.id);
          } else {
            onExitToMap();
          }
        }
        return;
      }

      // English input keeps Space to replay audio!
      if (
        isTyping &&
        phase === 'challenge' &&
        currentChallengeQ?.kind === 'english_type' &&
        e.code === 'Space' &&
        !challengeSubmitted
      ) {
        e.preventDefault();
        speakEnglish(currentChallengeQ.word);
        return;
      }

      // Enter inside any text input submits or advances
      if (isTyping) {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (challengeSubmitted) {
            handleAdvanceChallenge();
          } else {
            handleSubmitChallenge();
          }
        }
        return;
      }

      // Direct letter typing & Backspace during English Play letter_fill MUST precede R/H shortcuts!
      if (
        phase === 'play' &&
        level.subject === 'english' &&
        englishPlaySteps[stepIndex]?.kind === 'letter_fill' &&
        !letterFillSolved
      ) {
        const step = englishPlaySteps[stepIndex] as Extract<EnglishPlayStep, { kind: 'letter_fill' }>;
        if (e.key === 'Backspace') {
          const filledPositions = step.maskIndices.filter((pos) => Boolean(letterFillSlots[pos]));
          const lastPos = filledPositions[filledPositions.length - 1];
          if (lastPos !== undefined) {
            e.preventDefault();
            playTap(soundEnabled);
            setLetterFillSlots((prev) => {
              const next = { ...prev };
              delete next[lastPos];
              return next;
            });
            setLetterFillUsedTiles((prev) => {
              const next = { ...prev };
              delete next[lastPos];
              return next;
            });
          }
          return;
        }
        if (/^[a-zA-Z]$/.test(e.key)) {
          const matchingTile = step.tiles.find(
            (t) =>
              t.char.toLowerCase() === e.key.toLowerCase() &&
              !Object.values(letterFillUsedTiles).includes(t.id)
          );
          if (matchingTile) {
            e.preventDefault();
            handleLetterTileClick(step, matchingTile);
          }
          return;
        }
      }

      // Global non-typing shortcuts: R = replay English pronunciation
      if ((e.key === 'r' || e.key === 'R') && level.subject === 'english') {
        e.preventDefault();
        if (phase === 'learn') {
          const w = questions[stepIndex];
          if (w?.kind === 'english_type') speakEnglish(w.word, 0.65);
        } else if (phase === 'play') {
          const step = englishPlaySteps[stepIndex];
          if (step) speakEnglish(step.word.word);
        } else if (phase === 'challenge' && currentChallengeQ?.kind === 'english_type') {
          speakEnglish(currentChallengeQ.word);
        }
        return;
      }

      // Global non-typing shortcut: H = toggle/advance hint kit (ONLY when challenge actually has a hint)
      if (
        (e.key === 'h' || e.key === 'H') &&
        phase === 'challenge' &&
        currentChallengeQ &&
        currentChallengeQ.kind !== 'poetry_self_check' &&
        currentChallengeQ.kind !== 'history_hunt'
      ) {
        e.preventDefault();
        handleTriggerHint();
        return;
      }

      // Numeric keys 1-4 for options
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (phase === 'learn' && isKnowledgeSubject && stepIndex === 0) {
          if (learnGuessChoice === null && bioGeoGuessOptions && idx < bioGeoGuessOptions.options.length) {
            e.preventDefault();
            setLearnGuessChoice(idx);
            const picked = bioGeoGuessOptions.options[idx];
            if (picked?.isRight) playCorrect(soundEnabled, 1);
            else playTap(soundEnabled);
          }
          return;
        }

        if (phase === 'play') {
          if (isKnowledgeSubject && playPickedIdx === null) {
            const step = kpPlaySteps[stepIndex];
            if (step?.kind === 'bug' && (idx === 0 || idx === 1)) {
              e.preventDefault();
              const choseTrap = idx === 0;
              const ok = choseTrap === step.isTrap;
              setPlayPickedIdx(idx);
              setPlayAnswerOk(ok);
              if (ok) playCorrect(soundEnabled, 2);
              else playGentleWrong(soundEnabled);
              return;
            }
            if (step?.kind === 'typo' && currentKpTypoOpts && idx < currentKpTypoOpts.length) {
              e.preventDefault();
              const ok = Boolean(currentKpTypoOpts[idx]?.isCorrect);
              setPlayPickedIdx(idx);
              setPlayAnswerOk(ok);
              if (ok) playCorrect(soundEnabled, 2);
              else playGentleWrong(soundEnabled);
              return;
            }
          }
          if (level.subject === 'english' && playPickedIdx === null) {
            const step = englishPlaySteps[stepIndex];
            if (step?.kind === 'listen_mc' && idx < step.options.length) {
              e.preventDefault();
              const ok = Boolean(step.options[idx]?.isCorrect);
              setPlayPickedIdx(idx);
              setPlayAnswerOk(ok);
              if (ok) playCorrect(soundEnabled, 2);
              else playGentleWrong(soundEnabled);
              return;
            }
          }
          if (isPoetryLesson && playPickedIdx === null) {
            const step = poetryPlaySteps[stepIndex];
            if (step && idx < step.options.length) {
              e.preventDefault();
              const ok = Boolean(step.options[idx]?.isCorrect);
              setPlayPickedIdx(idx);
              setPlayAnswerOk(ok);
              if (ok) playCorrect(soundEnabled, 2);
              else playGentleWrong(soundEnabled);
              return;
            }
          }
          if (level.subject === 'chinese' && !isPoetryLesson && playPickedIdx === null) {
            const warmup = CHINESE_OBJ_WARMUPS[level.id];
            if (warmup && (idx === 0 || idx === 1)) {
              e.preventDefault();
              const choseGreen = idx === 1;
              const ok = choseGreen === warmup.isCorrect;
              setPlayPickedIdx(idx);
              setPlayAnswerOk(ok);
              if (ok) playCorrect(soundEnabled, 2);
              else playGentleWrong(soundEnabled);
              return;
            }
          }
          return;
        }

        if (phase === 'challenge' && currentChallengeQ && !challengeSubmitted) {
          if (
            currentChallengeQ.kind === 'mc' ||
            currentChallengeQ.kind === 'multi_mc' ||
            currentChallengeQ.kind === 'math_mc'
          ) {
            if (idx < currentChallengeQ.options.length) {
              const letter = OPTION_LETTERS[idx]!;
              e.preventDefault();
              playTap(soundEnabled);
              setMathWrongRetrying(false);
              if (currentChallengeQ.kind === 'multi_mc') {
                setSelectedOpts((prev) =>
                  prev.includes(letter) ? prev.filter((x) => x !== letter) : [...prev, letter]
                );
              } else {
                setSelectedOpts([letter]);
              }
            }
            return;
          }
          if (currentChallengeQ.kind === 'history_hunt' && currentHistoryTrap && histCheckPicked === null) {
            if (idx < currentHistoryTrap.options.length) {
              e.preventDefault();
              setHistRunning(false);
              const ok = Boolean(currentHistoryTrap.options[idx]?.isCorrect);
              setHistCheckPicked(idx);
              recordChallengeOutcome(currentChallengeQ, ok);
            }
            return;
          }
        }
        return;
      }

      // Space / Enter primary progression (skip when focused on a utility control)
      if ((e.key === 'Enter' || e.code === 'Space') && !isUtilityControl) {
        if (phase === 'learn') {
          e.preventDefault();
          if (isKnowledgeSubject) {
            if (stepIndex === 0) {
              if (!bioGeoGuessOptions || learnGuessChoice !== null) {
                playTap(soundEnabled);
                setStepIndex(1);
                setUnlockedPointCount(1);
              }
            } else {
              const totalPts = levelKp?.corePoints.length ?? 0;
              if (unlockedPointCount < totalPts) {
                playTap(soundEnabled);
                setUnlockedPointCount((c) => c + 1);
              } else {
                enterPlayPhase();
              }
            }
            return;
          }
          if (level.subject === 'english') {
            if (stepIndex + 1 < questions.length) {
              playTap(soundEnabled);
              setStepIndex((i) => i + 1);
            } else {
              enterPlayPhase();
            }
            return;
          }
          if (isPoetryLesson) {
            if (stepIndex === 0) {
              playTap(soundEnabled);
              setStepIndex(1);
            } else {
              enterPlayPhase();
            }
            return;
          }
          if (level.subject === 'chinese' && chineseGuide) {
            if (unlockedPointCount < chineseGuide.bullets.length) {
              playTap(soundEnabled);
              setUnlockedPointCount((c) => c + 1);
            } else {
              enterPlayPhase();
            }
            return;
          }
          if (level.subject === 'math') {
            if (stepIndex + 1 < mathTips.length) {
              playTap(soundEnabled);
              setStepIndex((i) => i + 1);
            } else {
              enterChallengePhase();
            }
            return;
          }
          if (isStandalonePhysicsTask) {
            enterChallengePhase();
            return;
          }
        }

        if (phase === 'play') {
          if (isKnowledgeSubject) {
            const step = kpPlaySteps[stepIndex];
            if (step?.kind === 'diagram' && exploreAllDone) {
              e.preventDefault();
              handleAdvancePlay();
            } else if (step?.kind === 'phet') {
              e.preventDefault();
              onPhysicsTaskDone?.(step.task.id);
              handleAdvancePlay();
            } else if ((step?.kind === 'bug' || step?.kind === 'typo') && playPickedIdx !== null) {
              e.preventDefault();
              handleAdvancePlay();
            }
            return;
          }
          if (level.subject === 'english') {
            const step = englishPlaySteps[stepIndex];
            if (
              (step?.kind === 'listen_mc' && playPickedIdx !== null) ||
              (step?.kind === 'letter_fill' && letterFillSolved)
            ) {
              e.preventDefault();
              handleAdvancePlay();
            }
            return;
          }
          if ((isPoetryLesson || level.subject === 'chinese') && playPickedIdx !== null) {
            e.preventDefault();
            handleAdvancePlay();
            return;
          }
        }

        if (phase === 'challenge' && currentChallengeQ) {
          if (challengeSubmitted) {
            e.preventDefault();
            handleAdvanceChallenge();
            return;
          }
          if (
            (currentChallengeQ.kind === 'mc' ||
              currentChallengeQ.kind === 'multi_mc' ||
              currentChallengeQ.kind === 'math_mc') &&
            selectedOpts.length > 0
          ) {
            e.preventDefault();
            handleSubmitChallenge();
            return;
          }
          if (currentChallengeQ.kind === 'poetry_self_check' && !poetryFlipped) {
            e.preventDefault();
            playTap(soundEnabled);
            setPoetryFlipped(true);
            return;
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    completed,
    phase,
    stepIndex,
    isKnowledgeSubject,
    isStandalonePhysicsTask,
    level.subject,
    level.id,
    questions,
    levelKp,
    chineseGuide,
    mathTips.length,
    isPoetryLesson,
    bioGeoGuessOptions,
    learnGuessChoice,
    unlockedPointCount,
    kpPlaySteps,
    englishPlaySteps,
    poetryPlaySteps,
    currentKpTypoOpts,
    exploreAllDone,
    playPickedIdx,
    letterFillSolved,
    letterFillSlots,
    letterFillUsedTiles,
    currentChallengeQ,
    challengeSubmitted,
    selectedOpts.length,
    poetryFlipped,
    currentHistoryTrap,
    histCheckPicked,
    soundEnabled,
    nextLevel,
    onPhysicsTaskDone,
    onStartNextLevel,
    onExitToMap,
    handlePauseAndExit,
    speakEnglish,
    handleTriggerHint,
    handleLetterTileClick,
    enterPlayPhase,
    enterChallengePhase,
    handleAdvancePlay,
    handleSubmitChallenge,
    handleAdvanceChallenge,
    recordChallengeOutcome,
  ]);

  // === Compute Topbar Segment Progress ===
  const isCelebrateView = completed || completionOutcome !== null;

  const learnPct = useMemo(() => {
    if (isCelebrateView || phase !== 'learn') return 100;
    if (isKnowledgeSubject) return stepIndex === 0 ? 45 : 85;
    if (level.subject === 'english') {
      return Math.round(((stepIndex + 1) / Math.max(1, questions.length)) * 100);
    }
    if (isPoetryLesson) return stepIndex === 0 ? 50 : 95;
    if (level.subject === 'math') {
      return Math.round(((stepIndex + 1) / Math.max(1, mathTips.length)) * 100);
    }
    return 75;
  }, [
    isCelebrateView,
    phase,
    isKnowledgeSubject,
    level.subject,
    stepIndex,
    questions.length,
    isPoetryLesson,
    mathTips.length,
  ]);

  const playPct = useMemo(() => {
    if (isCelebrateView || phase === 'challenge') return 100;
    if (phase === 'learn') return 0;
    return Math.round(((stepIndex + 1) / Math.max(1, totalPlaySteps)) * 100);
  }, [isCelebrateView, phase, stepIndex, totalPlaySteps]);

  const challengePct = useMemo(() => {
    if (isCelebrateView) return 100;
    if (phase !== 'challenge') return 0;
    if (isStandalonePhysicsTask && physicsTask) {
      const done = Object.values(physDoneQs).filter(Boolean).length;
      return Math.round((done / Math.max(1, physicsTask.questions.length)) * 100);
    }
    const denom = Math.max(1, activeChallengeList.length);
    return Math.round(((activeChallengeIdx + (challengeSubmitted ? 1 : 0)) / denom) * 100);
  }, [
    isCelebrateView,
    phase,
    isStandalonePhysicsTask,
    physicsTask,
    physDoneQs,
    activeChallengeList.length,
    activeChallengeIdx,
    challengeSubmitted,
  ]);

  // =========================================================================
  // RENDER HELPERS
  // =========================================================================

  const renderTopbar = () => (
    <header
      className="zen-topbar"
      data-testid="zen-topbar"
      style={{
        height: 44,
        minHeight: 40,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '0 14px',
        background: 'var(--bg-card, #ffffff)',
        borderBottom: '1.5px solid var(--border-soft, #e2ddd2)',
        position: 'sticky',
        top: 0,
        zIndex: 20,
      }}
    >
      <button
        type="button"
        className="zen-topbar-btn"
        data-testid="btn-zen-pause"
        data-allow-native-key="true"
        onClick={handlePauseAndExit}
      >
        <X size={16} />
        <span>{completed ? '返回地图' : '暂停保存'}</span>
      </button>

      <div className="zen-progress-segments">
        {isDirectChallenge ? (
          <div className="zen-seg active">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '12px',
                fontWeight: 800,
                color: isRevenge ? '#d97706' : '#0f766e',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <AppIcon name={isRevenge ? 'lightning' : 'boss-shield'} size={15} />
                <span>{isRevenge ? '顺路复仇冲关' : '守关 Boss 冲关'}</span>
              </span>
              <span>
                {isCelebrateView
                  ? Math.max(1, activeChallengeList.length)
                  : Math.min(activeChallengeIdx + 1, Math.max(1, activeChallengeList.length))}{' '}
                / {Math.max(1, activeChallengeList.length)}
              </span>
            </div>
            <div className="zen-seg-bar">
              <div
                className="zen-seg-fill"
                style={{
                  width: `${isCelebrateView ? 100 : challengePct}%`,
                  background: isRevenge ? '#f59e0b' : '#0f766e',
                  transition: isCelebrateView ? 'none' : undefined,
                }}
              />
            </div>
          </div>
        ) : (
          [
            { key: 'learn', label: '① 先懂', pct: isCelebrateView ? 100 : learnPct, color: '#0ea5e9', active: phase === 'learn' && !isCelebrateView },
            { key: 'play', label: '② 互动玩', pct: isCelebrateView ? 100 : playPct, color: '#f59e0b', active: phase === 'play' && !isCelebrateView },
            { key: 'challenge', label: '③ 小闯关', pct: isCelebrateView ? 100 : challengePct, color: '#10b981', active: phase === 'challenge' && !isCelebrateView },
          ].map((seg) => (
            <div
              key={seg.key}
              className={`zen-seg ${seg.active ? 'active' : ''}`}
            >
              <span
                className="zen-seg-label"
                style={{ color: seg.active ? seg.color : undefined }}
              >
                {seg.label}
              </span>
              <div className="zen-seg-bar">
                <div
                  className="zen-seg-fill"
                  style={{
                    width: `${seg.pct}%`,
                    background: seg.color,
                    transition: isCelebrateView ? 'none' : undefined,
                  }}
                />
              </div>
            </div>
          ))
        )}
      </div>

      <button
        type="button"
        className="zen-topbar-btn"
        data-testid="btn-zen-sound"
        data-allow-native-key="true"
        onClick={onToggleSound}
        aria-label={soundEnabled ? '关闭音效' : '开启音效'}
        style={{ padding: '4px 10px' }}
      >
        {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
      </button>
    </header>
  );

  // =========================================================================
  // CELEBRATE SCREEN
  // =========================================================================
  if (completed && completionOutcome) {
    const totalQ =
      isStandalonePhysicsTask && physicsTask ? physicsTask.questions.length : questions.length;
    const firstOk = isStandalonePhysicsTask
      ? totalQ
      : questions.filter((q) => answersSoFar[q.id] === true).length;
    const accuracyPct = totalQ > 0 ? Math.round((firstOk / totalQ) * 100) : 100;
    const stars = completionOutcome.starsEarned;
    const headline = isRevenge
      ? '复仇成功！昨日卡壳已全部清零！'
      : stars === 3
        ? '3 星满分通关，稳得像教科书！'
        : stars === 2
          ? '太棒了！本关掌握得很扎实！'
          : '顺利拿下本关，又往前迈了一大步！';

    return (
      <div
        className="zen-shell"
        data-testid="micro-lesson-engine"
        style={{ minHeight: '100vh', background: 'var(--bg-paper, #faf8f3)', display: 'flex', flexDirection: 'column' }}
      >
        {renderTopbar()}
        <main
          className="zen-stage"
          style={{
            width: '100%',
            maxWidth: 720,
            margin: '24px auto',
            padding: '0 16px 40px',
          }}
        >
          <div
            className="celebrate-card card"
            data-testid="celebrate-screen"
            style={{
              position: 'relative',
              textAlign: 'center',
              padding: '28px 24px',
              overflow: 'hidden',
            }}
          >
            <img
              src={MASCOT_PATHS.cheer}
              className="celebrate-mascot-hero"
              width={120}
              height={120}
              alt="星团子欢呼"
            />
            <div
              className="celebrate-stars"
              aria-label={`获得 ${stars} 颗星`}
              style={{ position: 'relative' }}
            >
              <div className="sparkle-burst" aria-hidden="true">
                {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                  <span
                    key={deg}
                    className="sparkle-dot"
                    style={{ '--sparkle-angle': `${deg}deg` } as React.CSSProperties}
                  />
                ))}
              </div>
              {[1, 2, 3].map((n) => {
                const lit = n <= stars;
                return (
                  <Star
                    key={n}
                    size={48}
                    fill={lit ? '#f59e0b' : 'none'}
                    color={lit ? '#d97706' : '#cbd5e1'}
                    style={{
                      transform: n === 2 ? 'translateY(-6px) scale(1.12)' : 'none',
                    }}
                  />
                );
              })}
            </div>

            <div style={{ fontSize: '0.88em', fontWeight: 700, color: 'var(--emerald)' }}>
              {level.title}
            </div>
            <h2 style={{ margin: '6px 0 16px', fontSize: '1.4em' }}>{headline}</h2>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 12,
                maxWidth: 440,
                margin: '0 auto 18px',
              }}
            >
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 14,
                  background: '#f0fdfa',
                  border: '1.5px solid #99f6e4',
                }}
              >
                <div style={{ fontSize: '0.8em', color: 'var(--ink-sub)' }}>本关首作率</div>
                <div style={{ fontSize: '1.4em', fontWeight: 800, color: '#0f766e' }}>
                  {accuracyPct}%
                </div>
              </div>
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 14,
                  background: '#fffbeb',
                  border: '1.5px solid #fde68a',
                }}
              >
                <div style={{ fontSize: '0.8em', color: 'var(--ink-sub)' }}>
                  {completionOutcome.isFirstClear ? '首次通关奖励' : '重温巩固状态'}
                </div>
                <div
                  style={{
                    fontSize: completionOutcome.isFirstClear ? '1.35em' : '1.02em',
                    fontWeight: 800,
                    color: '#b45309',
                    marginTop: completionOutcome.isFirstClear ? 0 : 4,
                  }}
                >
                  {completionOutcome.isFirstClear && completionOutcome.coinsAwarded > 0 ? (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      <AppIcon name="coin" size={20} />
                      <span>+{completionOutcome.coinsAwarded} 币</span>
                    </span>
                  ) : (
                    '巩固完成，记忆更稳固！'
                  )}
                </div>
              </div>
            </div>

            {(completionOutcome.gachaTokensAwarded ?? 0) > 0 && (
              <div
                className="celebrate-gacha-pill"
                data-testid="celebrate-gacha-reward"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '8px 16px',
                  marginBottom: 14,
                  borderRadius: 999,
                  background: '#fef3c7',
                  border: '1.5px solid #f59e0b',
                  color: '#92400e',
                  fontWeight: 800,
                  fontSize: '0.95em',
                }}
              >
                <AppIcon name="gacha" size={18} />
                <span>+{completionOutcome.gachaTokensAwarded} 扭蛋币</span>
              </div>
            )}

            {wrongIds.length > 0 && (
              <div
                style={{
                  margin: '0 auto 14px',
                  maxWidth: 520,
                  padding: '10px 14px',
                  borderRadius: 12,
                  background: '#eff6ff',
                  border: '1.5px solid #bfdbfe',
                  color: '#1e3a8a',
                  fontSize: '0.9em',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <AppIcon name="sparkle" size={16} />
                <span>
                  刚才卡壳的 {wrongIds.length} 题已放进明日顺路复仇星点，明天 30 秒拿下！
                </span>
              </div>
            )}

            {consecutiveClearsToday >= 3 && (
              <div
                className="celebrate-rest-banner"
                data-testid="rest-reminder-banner"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                }}
              >
                <img src={MASCOT_PATHS.rest} width={44} height={44} alt="" aria-hidden="true" />
                <AppIcon name="eye-rest" size={18} />
                <span>已连续闯过 3 关，起身远眺窗外 2 分钟让眼睛放松一下吧</span>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 12,
                marginTop: 18,
              }}
            >
              {nextLevel && onStartNextLevel && (
                <button
                  type="button"
                  className="btn btn-primary quest-btn-3d primary"
                  data-testid="btn-celebrate-next"
                  onClick={() => {
                    playTap(soundEnabled);
                    onStartNextLevel(nextLevel.id);
                  }}
                  style={{ minHeight: 52, padding: '12px 24px', fontSize: '1.02em' }}
                >
                  <AppIcon name="play" size={18} />
                  <span>直接开下一关：{nextLevel.title}</span>
                </button>
              )}
              {onGoToStarHouse && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  data-testid="btn-celebrate-star-house"
                  onClick={() => {
                    playTap(soundEnabled);
                    onGoToStarHouse();
                  }}
                  style={{
                    minHeight: 52,
                    padding: '12px 20px',
                    borderColor: '#fcd34d',
                    background: '#fffbeb',
                    color: '#92400e',
                  }}
                >
                  <AppIcon name="cabin" size={18} />
                  <span>去星屋摆家具</span>
                </button>
              )}
              <button
                type="button"
                className="btn btn-ghost"
                data-testid="btn-celebrate-map"
                data-allow-native-key="true"
                onClick={() => {
                  playTap(soundEnabled);
                  onExitToMap();
                }}
                style={{ minHeight: 52, padding: '12px 22px' }}
              >
                <MapIcon size={18} /> 返回探险地图
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // =========================================================================
  // STEP 1 · LEARN PHASE
  // =========================================================================
  const renderLearnPhase = () => {
    // 1A. Knowledge Subjects Learn (Bio / Geo / History / Physics)
    // Slide 0: warm-up guess + intuition (+ History open-book coord card);
    // Slide 1: tap-to-unlock corePoints + mnemonic (+ History open-book coord / Physics formula card)
    if (isKnowledgeSubject) {
      if (!levelKp) {
        return (
          <div className="lesson-slide-card card">
            <h2 style={{ marginTop: 0 }}>{level.title}</h2>
            <p>准备好了吗？直接进入本关互动与闯关吧！</p>
            <button type="button" className="btn btn-primary quest-btn-3d" onClick={enterPlayPhase}>
              开始闯关 <ArrowRight size={18} />
            </button>
          </div>
        );
      }

      const openBookCoordBanner =
        level.subject === 'history' && levelKp.openBookCoord ? (
          <div className="open-book-coord-card" data-testid="open-book-coord-card">
            <div className="open-book-coord-head">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <AppIcon name="open-book" size={16} /> 开卷速查坐标卡
              </span>
              <span className="open-book-coord-tip">开卷考记目录书签、不背整段课文</span>
            </div>
            <div className="open-book-coord-body">{levelKp.openBookCoord}</div>
          </div>
        ) : null;

      if (stepIndex === 0) {
        return (
          <div className="lesson-slide-card card" data-testid="learn-slide-0">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span className="badge badge-main">① 先懂 · 1/2</span>
              <span style={{ fontSize: '0.84em', color: 'var(--ink-muted)' }}>{levelKp.section}</span>
            </div>
            <h2 style={{ margin: '4px 0 14px', fontSize: '1.3em' }}>{levelKp.title}</h2>

            {openBookCoordBanner}

            {bioGeoGuessOptions ? (
              <>
                <div
                  style={{
                    fontWeight: 700,
                    color: 'var(--ink-sub)',
                    marginBottom: 12,
                    fontSize: '0.96em',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <AppIcon name="think" size={18} />
                  <span>先凭直觉快猜一下：下面哪句话说得更靠谱？（猜错 0 惩罚）</span>
                </div>
                <div className="option-list" style={{ marginBottom: 14 }}>
                  {bioGeoGuessOptions.options.map((opt, idx) => {
                    const picked = learnGuessChoice === idx;
                    const cls =
                      learnGuessChoice === null
                        ? ''
                        : opt.isRight
                          ? 'correct'
                          : picked
                            ? 'wrong'
                            : '';
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`option-btn ${cls}`}
                        disabled={learnGuessChoice !== null}
                        onClick={() => {
                          setLearnGuessChoice(idx);
                          if (opt.isRight) playCorrect(soundEnabled, 1);
                          else playTap(soundEnabled);
                        }}
                      >
                        <span className="kbd-cap">{idx + 1}</span>
                        <span>{opt.text}</span>
                      </button>
                    );
                  })}
                </div>

                {learnGuessChoice !== null && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div
                      className={`feedback-banner ${
                        bioGeoGuessOptions.options[learnGuessChoice]?.isRight ? 'ok' : 'info'
                      }`}
                      style={{ marginTop: 0 }}
                    >
                      <strong
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          verticalAlign: 'middle',
                        }}
                      >
                        <AppIcon
                          name={
                            bioGeoGuessOptions.options[learnGuessChoice]?.isRight
                              ? 'sparkle'
                              : 'bulb'
                          }
                          size={16}
                        />
                        <span>
                          {bioGeoGuessOptions.options[learnGuessChoice]?.isRight
                            ? '直觉真准！'
                            : '抓住一个高频易混坑！'}
                        </span>
                      </strong>{' '}
                      {bioGeoGuessOptions.pair.why}
                    </div>
                    <div
                      style={{
                        padding: '14px 16px',
                        borderRadius: 14,
                        background: '#fffbeb',
                        border: '1.5px solid #fde68a',
                        color: '#78350f',
                      }}
                    >
                      <div
                        style={{
                          fontWeight: 800,
                          marginBottom: 4,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <AppIcon name="bulb" size={17} /> 一句话打通直觉
                      </div>
                      <div>{levelKp.intuition}</div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn btn-primary quest-btn-3d primary"
                        data-testid="btn-learn-next-slide"
                        onClick={() => {
                          playTap(soundEnabled);
                          setStepIndex(1);
                          setUnlockedPointCount(1);
                        }}
                      >
                        看核心要点 <ArrowRight size={18} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 14,
                    background: '#fffbeb',
                    border: '1.5px solid #fde68a',
                    color: '#78350f',
                    marginBottom: 16,
                  }}
                >
                  {levelKp.intuition}
                </div>
                <button
                  type="button"
                  className="btn btn-primary quest-btn-3d primary"
                  onClick={() => {
                    playTap(soundEnabled);
                    setStepIndex(1);
                    setUnlockedPointCount(1);
                  }}
                >
                  看核心要点 <ArrowRight size={18} />
                </button>
              </>
            )}
          </div>
        );
      }

      // Slide 1: tap-to-unlock corePoints + mnemonic (+ History openBookCoord / Physics formulaCard)
      const totalPts = levelKp.corePoints.length;
      const allPtsLit = unlockedPointCount >= totalPts;
      return (
        <div className="lesson-slide-card card" data-testid="learn-slide-1">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="badge badge-main">① 先懂 · 2/2 · 逐条点亮要点</span>
            <span style={{ fontSize: '0.82em', color: 'var(--ink-muted)' }}>
              已点亮 {Math.min(unlockedPointCount, totalPts)} / {totalPts}
            </span>
          </div>
          <h2 style={{ margin: '4px 0 12px', fontSize: '1.24em' }}>{levelKp.title}</h2>

          {openBookCoordBanner}

          {level.subject === 'physics' && levelKp.formulaCard && (
            <div className="physics-formula-card" data-testid="physics-formula-card">
              <div className="physics-formula-head">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <AppIcon name="ruler" size={16} /> 公式与零竖式单位阶梯卡
                </span>
                {physicsTask && (
                  <span
                    className="physics-phet-hint"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  >
                    <AppIcon name="flask" size={15} /> 下一步可动手点开 PhET 仿真实验
                  </span>
                )}
              </div>
              <div className="physics-formula-body">{levelKp.formulaCard}</div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
            {levelKp.corePoints.map((pt, idx) => {
              const lit = idx < unlockedPointCount;
              const isNext = idx === unlockedPointCount;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`step-unlock-item ${lit ? 'unlocked' : isNext ? 'next-unlock' : 'locked'}`}
                  onClick={() => {
                    if (!lit) {
                      playTap(soundEnabled);
                      setUnlockedPointCount(Math.max(unlockedPointCount, idx + 1));
                    }
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    minHeight: 50,
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: `1.5px solid ${lit ? '#5eead4' : isNext ? '#f59e0b' : '#e2ddd2'}`,
                    background: lit ? '#f0fdfa' : isNext ? '#fffbeb' : '#f8fafc',
                    color: lit ? 'var(--ink-main)' : 'var(--ink-muted)',
                    cursor: lit ? 'default' : 'pointer',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                  }}
                >
                  <span
                    style={{
                      fontWeight: 800,
                      color: lit ? '#0f766e' : '#d97706',
                      flexShrink: 0,
                    }}
                  >
                    {CIRCLED_NUMS[idx] ?? `${idx + 1}.`}
                  </span>
                  <span>
                    {lit ? pt : `点击或按 Space 点亮第 ${idx + 1} 条核心要点`}
                  </span>
                </button>
              );
            })}
          </div>

          {allPtsLit ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 14,
                  background: 'linear-gradient(135deg, #fef3c7 0%, #fffbeb 100%)',
                  border: '2px solid #fbbf24',
                  color: '#78350f',
                  fontWeight: 800,
                }}
              >
                <Sparkles size={17} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                金句口诀：{levelKp.mnemonic}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-primary quest-btn-3d primary"
                  data-testid="btn-learn-done"
                  onClick={enterPlayPhase}
                >
                  懂了！去互动玩 <ArrowRight size={18} />
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.84em', color: 'var(--ink-muted)' }}>
                按 Space 键可逐条点亮
              </span>
              <button
                type="button"
                className="btn btn-amber"
                onClick={() => {
                  playTap(soundEnabled);
                  setUnlockedPointCount((c) => Math.min(totalPts, c + 1));
                }}
              >
                点亮下一条 [Space]
              </button>
            </div>
          )}
        </div>
      );
    }

    // 1B. English Learn: colored syllable recognition cards (1 word per screen)
    if (level.subject === 'english') {
      const w = questions[stepIndex];
      if (!w || w.kind !== 'english_type') {
        return (
          <div className="lesson-slide-card card">
            <button type="button" className="btn btn-primary quest-btn-3d" onClick={enterPlayPhase}>
              去互动玩 <ArrowRight size={18} />
            </button>
          </div>
        );
      }
      const parsed = parseSyllableDisplay(w.syllables, w.word);
      const isLast = stepIndex + 1 >= questions.length;
      return (
        <div className="lesson-slide-card card" data-testid="english-learn-card" style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span className="badge badge-main">① 音节彩色认词</span>
            <span style={{ fontSize: '0.86em', fontWeight: 700, color: 'var(--ink-sub)' }}>
              {stepIndex + 1} / {questions.length}
            </span>
          </div>

          <div className="syllable-stage" style={{ margin: '6px 0 12px' }}>
            {parsed.isIrregular && parsed.baseWord && (
              <>
                <span
                  className="syllable-chunk"
                  style={{
                    background: '#e2e8f0',
                    color: '#334155',
                    fontSize: '0.95em',
                  }}
                >
                  {parsed.baseWord}
                </span>
                <span style={{ fontSize: '0.9em', fontWeight: 800, color: '#64748b' }}>→</span>
              </>
            )}
            {parsed.chunks.map((chunk, idx) => {
              const pal = SYLLABLE_PALETTE[idx % SYLLABLE_PALETTE.length]!;
              return (
                <span
                  key={idx}
                  className="syllable-chunk"
                  style={{
                    background: pal.bg,
                    color: pal.fg,
                    border: `2px solid ${pal.border}`,
                    fontSize: '1.15em',
                  }}
                >
                  {chunk}
                </span>
              );
            })}
          </div>

          {parsed.ipa && (
            <div style={{ color: 'var(--ink-muted)', fontSize: '1.05em', marginBottom: 8 }}>
              {parsed.ipa}
            </div>
          )}

          <div style={{ fontSize: '1.4em', fontWeight: 800, color: 'var(--ink-main)', marginBottom: 10 }}>
            {w.chinese}
          </div>

          <div
            style={{
              maxWidth: 520,
              margin: '0 auto 16px',
              padding: '10px 14px',
              borderRadius: 12,
              background: '#fffbeb',
              border: '1.5px solid #fde68a',
              color: '#78350f',
              fontSize: '0.92em',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <AppIcon name="bulb" size={16} />
            <span>{w.example}</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
            <button
              type="button"
              className="btn btn-ghost"
              data-allow-native-key="true"
              onClick={() => speakEnglish(w.word, 0.65)}
            >
              <Volume2 size={18} /> 慢速跟读 [R]
            </button>
            <button
              type="button"
              className="btn btn-primary quest-btn-3d primary"
              data-testid="btn-english-learn-next"
              onClick={() => {
                if (isLast) {
                  enterPlayPhase();
                } else {
                  playTap(soundEnabled);
                  setStepIndex((i) => i + 1);
                }
              }}
            >
              {isLast ? '认熟啦！去互动玩' : '认熟了，下一个'} <ArrowRight size={18} />
            </button>
          </div>

          {(speechNotice || !soundEnabled) && (
            <div
              style={{
                marginTop: 12,
                fontSize: '0.82em',
                color: 'var(--ink-muted)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <AppIcon name="speaker" size={15} />
              <span>未听到声音请检查 iPad 侧边静音键，先按彩色音节跟读</span>
            </div>
          )}
        </div>
      );
    }

    // 1C. Chinese Poetry Learn (Slide 0: appreciation; Slide 1: radical microscope)
    if (isPoetryLesson) {
      const pq = questions[0] as PoetrySelfCheckQuestion;
      const alertChars = new Set(pq.radicalAlerts.map((a) => a.char));
      if (stepIndex === 0) {
        return (
          <div className="lesson-slide-card card" data-testid="poetry-learn-slide-0">
            <span className="badge badge-main">① 先懂 · 赏读名句（1/2）</span>
            <h2 style={{ margin: '10px 0 4px' }}>
              《{pq.workTitle}》 · {pq.author}
            </h2>
            <div style={{ color: 'var(--ink-sub)', fontSize: '0.94em', marginBottom: 14 }}>
              {pq.prompt.replace(/^【理解性默写】/, '').replace(/请先在(横线本|纸)上写出/, '重点赏读：')}
            </div>
            <div
              style={{
                padding: '22px 16px',
                borderRadius: 16,
                background: '#fffdf9',
                border: '2px solid #fcd34d',
                textAlign: 'center',
                fontSize: 'var(--font-poetry, 30px)',
                fontWeight: 800,
                letterSpacing: '0.08em',
                lineHeight: 1.6,
                marginBottom: 16,
              }}
            >
              {Array.from(pq.targetSentence).map((ch, i) => (
                <span
                  key={i}
                  style={
                    alertChars.has(ch)
                      ? {
                          color: '#b45309',
                          background: '#fef3c7',
                          borderRadius: 8,
                          padding: '0 4px',
                          margin: '0 1px',
                        }
                      : undefined
                  }
                >
                  {ch}
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.86em', color: 'var(--ink-muted)' }}>
                高亮字为会考高频易错字，下一页用显微镜放大看偏旁！
              </span>
              <button
                type="button"
                className="btn btn-primary quest-btn-3d primary"
                onClick={() => {
                  playTap(soundEnabled);
                  setStepIndex(1);
                }}
              >
                看偏旁显微镜 <ArrowRight size={18} />
              </button>
            </div>
          </div>
        );
      }

      return (
        <div className="lesson-slide-card card" data-testid="poetry-learn-slide-1">
          <span className="badge badge-bonus">① 先懂 · 易错偏旁放大显微镜（2/2）</span>
          <h2 style={{ margin: '10px 0 14px' }}>盯住这 {pq.radicalAlerts.length} 个关键易错字</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
            {pq.radicalAlerts.map((a) => (
              <div
                key={a.char}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: '12px 16px',
                  borderRadius: 14,
                  background: '#fffbeb',
                  border: '1.5px solid #fcd34d',
                }}
              >
                <div
                  style={{
                    minWidth: 64,
                    height: 64,
                    borderRadius: 14,
                    background: '#ffffff',
                    border: '2px solid #f59e0b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '2.2em',
                    fontWeight: 900,
                    color: '#b45309',
                    flexShrink: 0,
                  }}
                >
                  {a.char}
                </div>
                <div style={{ fontSize: '1em', fontWeight: 600, color: 'var(--ink-main)' }}>
                  {a.note}
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-primary quest-btn-3d primary"
              data-testid="btn-learn-done"
              onClick={enterPlayPhase}
            >
              记牢偏旁啦！去玩找对字 <ArrowRight size={18} />
            </button>
          </div>
        </div>
      );
    }

    // 1D. Chinese Objective Guide Card (ch-obj-01..04)
    if (level.subject === 'chinese' && chineseGuide) {
      const totalBullets = chineseGuide.bullets.length;
      const allLit = unlockedPointCount >= totalBullets;
      return (
        <div className="lesson-slide-card card" data-testid="chinese-guide-card">
          <span className="badge badge-main">① 先懂 · 防坑名片</span>
          <h2 style={{ margin: '10px 0 12px' }}>{chineseGuide.title}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
            {chineseGuide.bullets.map((b, idx) => {
              const lit = idx < unlockedPointCount;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`step-unlock-item ${lit ? 'unlocked' : 'locked'}`}
                  onClick={() => {
                    if (!lit) {
                      playTap(soundEnabled);
                      setUnlockedPointCount(Math.max(unlockedPointCount, idx + 1));
                    }
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    minHeight: 50,
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: `1.5px solid ${lit ? '#fcd34d' : '#e2ddd2'}`,
                    background: lit ? '#fffbeb' : '#f8fafc',
                    cursor: lit ? 'default' : 'pointer',
                    display: 'flex',
                    gap: 10,
                  }}
                >
                  <strong style={{ color: '#b45309' }}>{CIRCLED_NUMS[idx] ?? `${idx + 1}.`}</strong>
                  <span>{lit ? b : `点击或按 Space 点亮第 ${idx + 1} 条防坑要领`}</span>
                </button>
              );
            })}
          </div>
          {allLit ? (
            <>
              <div
                style={{
                  padding: '12px 16px',
                  borderRadius: 12,
                  background: '#f0fdfa',
                  border: '1.5px solid #5eead4',
                  fontWeight: 800,
                  color: '#0f766e',
                  marginBottom: 14,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <AppIcon name="sparkle" size={17} />
                <span>秒记口诀：{chineseGuide.mnemonic}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-primary quest-btn-3d primary"
                  data-testid="btn-learn-done"
                  onClick={enterPlayPhase}
                >
                  懂了！热身 1 题 <ArrowRight size={18} />
                </button>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-amber"
                onClick={() => {
                  playTap(soundEnabled);
                  setUnlockedPointCount((c) => Math.min(totalBullets, c + 1));
                }}
              >
                点亮下一条 [Space]
              </button>
            </div>
          )}
        </div>
      );
    }

    // 1E. Math Learn: 1-minute Universal Formula & Toy Example Cards (ZERO V01-V10 original solutions!)
    if (level.subject === 'math') {
      const tip = mathTips[stepIndex] ?? mathTips[0];
      const isLast = stepIndex + 1 >= mathTips.length;
      return (
        <div className="lesson-slide-card card" data-testid="math-learn-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="badge badge-section">① 1 分钟通用公式招式锦囊</span>
            <span style={{ fontSize: '0.84em', color: 'var(--ink-muted)' }}>
              {stepIndex + 1} / {Math.max(1, mathTips.length)}
            </span>
          </div>
          {tip ? (
            <>
              <h2 style={{ margin: '6px 0 12px', fontSize: '1.22em' }}>{tip.title}</h2>
              <div
                style={{
                  padding: '12px 16px',
                  borderRadius: 12,
                  background: '#eff6ff',
                  border: '1.5px solid #93c5fd',
                  marginBottom: 12,
                }}
              >
                <div
                  style={{
                    fontSize: '0.82em',
                    fontWeight: 800,
                    color: '#1d4ed8',
                    marginBottom: 4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <AppIcon name="ruler" size={15} /> 核心通法公式
                </div>
                <div>
                  <MathText text={tip.coreFormula} />
                </div>
              </div>
              <div
                style={{
                  padding: '12px 16px',
                  borderRadius: 12,
                  background: '#f0fdf4',
                  border: '1.5px solid #86efac',
                  marginBottom: 12,
                }}
              >
                <div
                  style={{
                    fontSize: '0.82em',
                    fontWeight: 800,
                    color: '#15803d',
                    marginBottom: 4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <AppIcon name="sparkle" size={15} /> 自编极简小母题
                </div>
                <div>
                  <MathText text={tip.toyExample} />
                </div>
              </div>
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 12,
                  background: '#fffbeb',
                  border: '1.5px solid #fde68a',
                  fontSize: '0.92em',
                  color: '#92400e',
                  marginBottom: 16,
                }}
              >
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginRight: 4 }}>
                  <AppIcon name="bulb" size={15} /> 避坑提醒：
                </strong>
                <MathText text={tip.avoidTrap} />
              </div>
            </>
          ) : (
            <p>准备好草稿纸和笔，我们直接开始演练本关数学题！</p>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span
              style={{
                fontSize: '0.84em',
                color: 'var(--ink-muted)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <AppIcon name="pencil" size={15} /> 备好草稿纸，卡壳可贴红标签留晚上一起看
            </span>
            <button
              type="button"
              className="btn btn-primary quest-btn-3d primary"
              data-testid="btn-math-learn-next"
              onClick={() => {
                if (!isLast) {
                  playTap(soundEnabled);
                  setStepIndex((i) => i + 1);
                } else {
                  enterChallengePhase();
                }
              }}
            >
              {isLast ? '招式收好！开始微闯关' : '下一招'} <ArrowRight size={18} />
            </button>
          </div>
        </div>
      );
    }

    // 1F. Standalone Physics PhET Learn (ONLY when level has no challenge questions)
    if (isStandalonePhysicsTask && physicsTask) {
      return (
        <div className="lesson-slide-card card" data-testid="physics-learn-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <span className="badge badge-main">① 动手仿真实验室 · {physicsTask.chapter}</span>
            <a
              href={physicsTask.simUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
              data-allow-native-key="true"
              style={{ textDecoration: 'none', minHeight: 42, padding: '6px 14px', fontSize: '0.88em' }}
            >
              <FlaskConical size={16} /> 打开 {physicsTask.simName} <ExternalLink size={15} />
            </a>
          </div>
          <h2 style={{ margin: '12px 0 12px', fontSize: '1.22em' }}>{physicsTask.title}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
            {physicsTask.steps.map((s, idx) => {
              const checked = physicsCheckedSteps.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  className={`step-unlock-item ${checked ? 'unlocked' : ''}`}
                  onClick={() => {
                    playTap(soundEnabled);
                    setPhysicsCheckedSteps((prev) =>
                      prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                    );
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '12px 14px',
                    borderRadius: 12,
                    border: `1.5px solid ${checked ? '#86efac' : '#e2ddd2'}`,
                    background: checked ? '#f0fdf4' : '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                  }}
                >
                  <CheckCircle2
                    size={20}
                    color={checked ? '#16a34a' : '#94a3b8'}
                    style={{ flexShrink: 0, marginTop: 2 }}
                  />
                  <span>
                    <strong>步骤 {idx + 1}：</strong>
                    {s}
                  </span>
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-primary quest-btn-3d primary"
              data-testid="btn-physics-to-check"
              onClick={enterChallengePhase}
            >
              拖动完啦！去填观察单 <ArrowRight size={18} />
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="lesson-slide-card card">
        <button type="button" className="btn btn-primary quest-btn-3d" onClick={enterChallengePhase}>
          开始小闯关 <ArrowRight size={18} />
        </button>
      </div>
    );
  };

  // =========================================================================
  // STEP 2 · INTERACTIVE PLAY PHASE
  // =========================================================================
  const renderPlayPhase = () => {
    // 2A. Knowledge Subjects Play (Diagram Explore -> Optional PhET Lab -> 1s Red/Green Bug -> Typo Picker)
    if (isKnowledgeSubject) {
      const step = kpPlaySteps[stepIndex];
      if (!step) {
        return (
          <div className="lesson-slide-card card">
            <button type="button" className="btn btn-primary quest-btn-3d" onClick={enterChallengePhase}>
              进入小闯关 <ArrowRight size={18} />
            </button>
          </div>
        );
      }

      if (step.kind === 'diagram') {
        const hasMorePlay = stepIndex + 1 < kpPlaySteps.length;
        const nextPlayStep = kpPlaySteps[stepIndex + 1];
        const skipLabel =
          nextPlayStep?.kind === 'phet'
            ? '跳过探秘去 PhET 实验 →'
            : hasMorePlay
              ? '跳过探秘直接玩抓虫 →'
              : '跳过探秘直接闯关 →';
        const doneLabel =
          nextPlayStep?.kind === 'phet'
            ? '太棒了！去 PhET 动手实验'
            : hasMorePlay
              ? '太棒了！去玩抓虫'
              : '探秘完毕！进入小闯关';
        return (
          <div className="lesson-slide-card card" data-testid="play-diagram-explore">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span className="badge badge-bonus">② 互动玩 · 点图探秘（{stepIndex + 1}/{kpPlaySteps.length}）</span>
              <button
                type="button"
                className="btn btn-ghost"
                data-testid="btn-skip-explore"
                data-allow-native-key="true"
                onClick={handleAdvancePlay}
                style={{ minHeight: 36, padding: '4px 12px', fontSize: '0.82em' }}
              >
                {skipLabel}
              </button>
            </div>
            <DiagramPreview
              mode="explore"
              svgMarkup={step.svgMarkup}
              occlusion={step.occlusion}
              soundEnabled={soundEnabled}
              onAllExplored={() => setExploreAllDone(true)}
            />
            {exploreAllDone && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
                <button
                  type="button"
                  className="btn btn-primary quest-btn-3d primary"
                  data-testid="btn-play-next"
                  onClick={handleAdvancePlay}
                >
                  {doneLabel} <ArrowRight size={18} />
                </button>
              </div>
            )}
          </div>
        );
      }

      if (step.kind === 'phet') {
        const task = step.task;
        const isLast = stepIndex + 1 >= kpPlaySteps.length;
        return (
          <div className="lesson-slide-card card phet-play-card" data-testid="play-phet-lab">
            <div className="phet-play-head">
              <span className="badge badge-bonus">
                ② 互动玩 · <AppIcon name="flask" size={14} /> PhET 仿真实验（{stepIndex + 1}/
                {kpPlaySteps.length}）
              </span>
              <a
                href={task.simUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                data-allow-native-key="true"
                style={{ textDecoration: 'none', minHeight: 42, padding: '6px 14px', fontSize: '0.86em' }}
              >
                <FlaskConical size={16} /> 打开 {task.simName} <ExternalLink size={15} />
              </a>
            </div>

            <h2 style={{ margin: '10px 0 6px', fontSize: '1.2em' }}>{task.title}</h2>
            <div className="phet-offline-note">
              先动手拖一拖或直接做下面 POE 预测（离线也能展开观察结论，绝不卡关）。
            </div>

            <div className="phet-steps-list">
              {task.steps.map((s, idx) => {
                const checked = physicsCheckedSteps.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`step-unlock-item ${checked ? 'unlocked' : ''}`}
                    data-allow-native-key="true"
                    onClick={() => {
                      playTap(soundEnabled);
                      setPhysicsCheckedSteps((prev) =>
                        prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                      );
                    }}
                  >
                    <CheckCircle2
                      size={20}
                      color={checked ? '#16a34a' : '#94a3b8'}
                      style={{ flexShrink: 0 }}
                    />
                    <span>
                      <strong>步骤 {idx + 1}：</strong>
                      {s}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="phet-poe-list">
              <div
                className="phet-poe-label"
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <AppIcon name="magnifier" size={16} /> POE 现象预测与观察揭示
              </div>
              {task.questions.map((item, idx) => {
                const shown = Boolean(physRevealed[idx]);
                return (
                  <div key={idx} className="phet-poe-item">
                    <div className="phet-poe-q">{item.q}</div>
                    {shown && (
                      <div
                        className="phet-poe-expected"
                        data-testid={`phet-poe-reveal-${idx}`}
                        style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                      >
                        <AppIcon name="sparkle" size={16} />
                        <span>观察结论：{item.expected}</span>
                      </div>
                    )}
                    <button
                      type="button"
                      className="btn btn-ghost"
                      data-allow-native-key="true"
                      onClick={() => {
                        playTap(soundEnabled);
                        setPhysRevealed((p) => ({ ...p, [idx]: !p[idx] }));
                      }}
                      style={{ minHeight: 38, padding: '4px 12px', fontSize: '0.84em' }}
                    >
                      <Eye size={15} /> {shown ? '收起观察结论' : '预测完了，揭开观察结论'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <button
                type="button"
                className="btn btn-primary quest-btn-3d primary"
                data-testid="btn-phet-play-continue"
                onClick={() => {
                  onPhysicsTaskDone?.(task.id);
                  handleAdvancePlay();
                }}
              >
                {isLast ? '我已完成实验观察，进入小闯关' : '我已完成实验观察，继续'}{' '}
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        );
      }

      if (step.kind === 'bug') {
        const isLast = stepIndex + 1 >= kpPlaySteps.length;
        const bugBadgeLabel =
          level.subject === 'history'
            ? '1 秒抓抄书陷阱'
            : level.subject === 'physics'
              ? '1 秒破物理迷思'
              : '1 秒红绿灯抓虫';
        return (
          <div className="lesson-slide-card card" data-testid="play-bug-hunter">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span className="badge badge-bonus">
                ② 互动玩 · <AppIcon name="traffic-light" size={14} /> {bugBadgeLabel}
              </span>
              <span style={{ fontSize: '0.84em', color: 'var(--ink-muted)' }}>
                {stepIndex + 1} / {kpPlaySteps.length}
              </span>
            </div>
            <div
              className="prompt-box"
              style={{
                padding: '18px 18px',
                borderRadius: 14,
                background: '#f8fafc',
                border: '1.5px solid var(--border-soft)',
                marginBottom: 16,
              }}
            >
              “{step.statement}”
            </div>
            <div className="bug-choice-grid">
              <button
                type="button"
                className="btn bug-btn-red quest-btn-3d"
                disabled={playPickedIdx !== null}
                onClick={() => {
                  const ok = step.isTrap;
                  setPlayPickedIdx(0);
                  setPlayAnswerOk(ok);
                  if (ok) playCorrect(soundEnabled, 2);
                  else playGentleWrong(soundEnabled);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  background: playPickedIdx === 0 ? '#dc2626' : '#fef2f2',
                  borderColor: '#ef4444',
                  color: playPickedIdx === 0 ? '#ffffff' : '#991b1b',
                  fontSize: '1.05em',
                }}
              >
                <span className="kbd-cap">1</span> <AppIcon name="traffic-light" size={17} /> 红灯！有坑
              </button>
              <button
                type="button"
                className="btn bug-btn-green quest-btn-3d"
                disabled={playPickedIdx !== null}
                onClick={() => {
                  const ok = !step.isTrap;
                  setPlayPickedIdx(1);
                  setPlayAnswerOk(ok);
                  if (ok) playCorrect(soundEnabled, 2);
                  else playGentleWrong(soundEnabled);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  background: playPickedIdx === 1 ? '#16a34a' : '#f0fdf4',
                  borderColor: '#22c55e',
                  color: playPickedIdx === 1 ? '#ffffff' : '#166534',
                  fontSize: '1.05em',
                }}
              >
                <span className="kbd-cap">2</span> <AppIcon name="check" size={17} /> 绿灯！说得对
              </button>
            </div>

            {playPickedIdx !== null && (
              <>
                <div className={`feedback-banner ${playAnswerOk ? 'ok' : 'info'}`}>
                  <strong
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      marginRight: 4,
                    }}
                  >
                    <AppIcon name={playAnswerOk ? 'sparkle' : 'bulb'} size={16} />
                    <span>{playAnswerOk ? '抓虫成功！' : '差一点！记好因果：'}</span>
                  </strong>
                  {step.why}
                  {step.isTrap && (
                    <div
                      style={{
                        marginTop: 6,
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <AppIcon name="check" size={15} />
                      <span>正确说法：{step.rightText}</span>
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
                  <button
                    type="button"
                    className="btn btn-primary quest-btn-3d primary"
                    data-testid={isLast ? 'btn-enter-challenge' : 'btn-play-next'}
                    onClick={handleAdvancePlay}
                  >
                    {isLast ? '热身完毕！进入小闯关' : '下一关互动'} <ArrowRight size={18} />
                  </button>
                </div>
              </>
            )}
          </div>
        );
      }

      // Typo picker
      const isLast = stepIndex + 1 >= kpPlaySteps.length;
      const opts = currentKpTypoOpts ?? [
        { text: step.correct, isCorrect: true },
        { text: step.wrongExample, isCorrect: false },
      ];
      return (
        <div className="lesson-slide-card card" data-testid="play-typo-picker">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span className="badge badge-bonus">
              ② 互动玩 · <AppIcon name="magnifier" size={14} /> 火眼金睛选对字
            </span>
            <span style={{ fontSize: '0.84em', color: 'var(--ink-muted)' }}>
              {stepIndex + 1} / {kpPlaySteps.length}
            </span>
          </div>
          <div className="prompt-box">下面哪一个才是考试规范专名？（防错别字）</div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 12,
            }}
          >
            {opts.map((opt, idx) => {
              const cls =
                playPickedIdx === null
                  ? ''
                  : opt.isCorrect
                    ? 'correct'
                    : playPickedIdx === idx
                      ? 'wrong'
                      : '';
              return (
                <button
                  key={idx}
                  type="button"
                  className={`option-btn ${cls}`}
                  disabled={playPickedIdx !== null}
                  onClick={() => {
                    setPlayPickedIdx(idx);
                    setPlayAnswerOk(opt.isCorrect);
                    if (opt.isCorrect) playCorrect(soundEnabled, 2);
                    else playGentleWrong(soundEnabled);
                  }}
                  style={{ justifyContent: 'center', fontSize: '1.15em', minHeight: 64 }}
                >
                  <span className="kbd-cap">{idx + 1}</span>
                  <span>{opt.text}</span>
                </button>
              );
            })}
          </div>
          {playPickedIdx !== null && (
            <>
              <div className={`feedback-banner ${playAnswerOk ? 'ok' : 'info'}`}>
                <strong
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    marginRight: 4,
                  }}
                >
                  <AppIcon name={playAnswerOk ? 'sparkle' : 'bulb'} size={16} />
                  <span>{playAnswerOk ? '火眼金睛！' : '记住偏旁拆解：'}</span>
                </strong>
                {step.tip}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
                <button
                  type="button"
                  className="btn btn-primary quest-btn-3d primary"
                  data-testid={isLast ? 'btn-enter-challenge' : 'btn-play-next'}
                  onClick={handleAdvancePlay}
                >
                  {isLast ? '热身完毕！进入小闯关' : '继续'} <ArrowRight size={18} />
                </button>
              </div>
            </>
          )}
        </div>
      );
    }

    // 2B. English Play: Listen 4-choice + Missing Letter Tile Fill
    if (level.subject === 'english') {
      const step = englishPlaySteps[stepIndex];
      if (!step) {
        return (
          <div className="lesson-slide-card card">
            <button type="button" className="btn btn-primary quest-btn-3d" onClick={enterChallengePhase}>
              进入盲打小闯关 <ArrowRight size={18} />
            </button>
          </div>
        );
      }
      const isLast = stepIndex + 1 >= englishPlaySteps.length;

      if (step.kind === 'listen_mc') {
        return (
          <div className="lesson-slide-card card" data-testid="play-english-listen">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span className="badge badge-bonus">② 互动玩 · 听音选义闪电战</span>
              <span style={{ fontSize: '0.84em', color: 'var(--ink-muted)' }}>
                {stepIndex + 1} / {englishPlaySteps.length}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <button
                type="button"
                className="btn btn-primary"
                data-allow-native-key="true"
                onClick={() => speakEnglish(step.word.word)}
              >
                <Volume2 size={18} /> 听读音 [R]
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                data-allow-native-key="true"
                onClick={() => speakEnglish(step.word.word, 0.6)}
              >
                慢速 0.6×
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                data-allow-native-key="true"
                onClick={() => setEngPlayPeekWord((v) => !v)}
                style={{ fontSize: '0.86em' }}
              >
                <Eye size={16} /> {engPlayPeekWord ? step.word.word : '静音看词'}
              </button>
            </div>

            <div className="option-list">
              {step.options.map((opt, idx) => {
                const cls =
                  playPickedIdx === null
                    ? ''
                    : opt.isCorrect
                      ? 'correct'
                      : playPickedIdx === idx
                        ? 'wrong'
                        : '';
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`option-btn ${cls}`}
                    disabled={playPickedIdx !== null}
                    onClick={() => {
                      setPlayPickedIdx(idx);
                      setPlayAnswerOk(opt.isCorrect);
                      if (opt.isCorrect) playCorrect(soundEnabled, 2);
                      else playGentleWrong(soundEnabled);
                    }}
                  >
                    <span className="kbd-cap">{idx + 1}</span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {playPickedIdx !== null && (
              <>
                <div className={`feedback-banner ${playAnswerOk ? 'ok' : 'info'}`}>
                  <strong>{step.word.word}</strong>（{step.word.syllables}）＝ {step.word.chinese}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
                  <button
                    type="button"
                    className="btn btn-primary quest-btn-3d primary"
                    data-testid={isLast ? 'btn-enter-challenge' : 'btn-play-next'}
                    onClick={handleAdvancePlay}
                  >
                    {isLast ? '进入蓝牙盲打小闯关' : '下一个'} <ArrowRight size={18} />
                  </button>
                </div>
              </>
            )}
          </div>
        );
      }

      // Missing-letter tile completion
      const maskSet = new Set(step.maskIndices);
      const usedTileIds = new Set(Object.values(letterFillUsedTiles));
      return (
        <div className="lesson-slide-card card" data-testid="play-english-tiles" style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span className="badge badge-bonus">② 互动玩 · 缺字母拼块补全</span>
            <span style={{ fontSize: '0.84em', color: 'var(--ink-muted)' }}>
              {stepIndex + 1} / {englishPlaySteps.length}
            </span>
          </div>

          <div style={{ fontSize: '1.3em', fontWeight: 800, marginBottom: 10 }}>
            {step.word.chinese}
          </div>

          <div style={{ marginBottom: 12 }}>
            <button
              type="button"
              className="btn btn-ghost"
              data-allow-native-key="true"
              onClick={() => speakEnglish(step.word.word, 0.7)}
            >
              <Volume2 size={18} /> 重听读音 [R]
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: 8,
              margin: '12px 0 18px',
            }}
          >
            {Array.from(step.word.word).map((ch, pos) => {
              if (!maskSet.has(pos)) {
                return (
                  <span
                    key={pos}
                    style={{
                      minWidth: 42,
                      height: 52,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 12,
                      background: '#f1f5f9',
                      fontSize: '1.5em',
                      fontWeight: 800,
                      color: 'var(--ink-main)',
                    }}
                  >
                    {ch}
                  </span>
                );
              }
              const filled = letterFillSlots[pos];
              const isErr = letterFillErrorSlots.includes(pos);
              return (
                <button
                  key={pos}
                  type="button"
                  disabled={letterFillSolved || !filled}
                  onClick={() => {
                    if (!filled) return;
                    playTap(soundEnabled);
                    const nextS = { ...letterFillSlots };
                    const nextU = { ...letterFillUsedTiles };
                    delete nextS[pos];
                    delete nextU[pos];
                    setLetterFillSlots(nextS);
                    setLetterFillUsedTiles(nextU);
                  }}
                  style={{
                    minWidth: 46,
                    height: 52,
                    borderRadius: 12,
                    border: `2.5px ${filled ? 'solid' : 'dashed'} ${
                      letterFillSolved ? '#16a34a' : isErr ? '#dc2626' : '#0f766e'
                    }`,
                    background: letterFillSolved ? '#dcfce7' : isErr ? '#fee2e2' : '#f0fdfa',
                    fontSize: '1.5em',
                    fontWeight: 900,
                    color: letterFillSolved ? '#14532d' : isErr ? '#991b1b' : '#0f766e',
                    cursor: filled && !letterFillSolved ? 'pointer' : 'default',
                  }}
                >
                  {filled ?? '_'}
                </button>
              );
            })}
          </div>

          {!letterFillSolved ? (
            <div
              className="bubble-bank"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 10,
                marginBottom: 10,
              }}
            >
              {step.tiles.map((tile) => {
                const used = usedTileIds.has(tile.id);
                return (
                  <button
                    key={tile.id}
                    type="button"
                    className={`bubble-chip btn ${used ? 'used' : ''}`}
                    disabled={used}
                    onClick={() => handleLetterTileClick(step, tile)}
                    style={{
                      minWidth: 52,
                      minHeight: 50,
                      fontSize: '1.3em',
                      fontWeight: 800,
                      opacity: used ? 0.35 : 1,
                    }}
                  >
                    {tile.char}
                  </button>
                );
              })}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
              <div
                className="feedback-banner ok"
                style={{
                  width: '100%',
                  marginTop: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <AppIcon name="sparkle" size={17} />
                <span>
                  拼对啦！<strong>{step.word.word}</strong>（{step.word.syllables}）
                </span>
              </div>
              <button
                type="button"
                className="btn btn-primary quest-btn-3d primary"
                data-testid={isLast ? 'btn-enter-challenge' : 'btn-play-next'}
                onClick={handleAdvancePlay}
              >
                {isLast ? '拼感拉满！进入盲打小闯关' : '下一个词'} <ArrowRight size={18} />
              </button>
            </div>
          )}
        </div>
      );
    }

    // 2C. Chinese Poetry Play: 2-choice blank-fill character hunter
    if (isPoetryLesson) {
      const pq = questions[0] as PoetrySelfCheckQuestion;
      const step = poetryPlaySteps[stepIndex];
      if (!step) {
        return (
          <div className="lesson-slide-card card">
            <button type="button" className="btn btn-primary quest-btn-3d" onClick={enterChallengePhase}>
              进入手写自查 <ArrowRight size={18} />
            </button>
          </div>
        );
      }
      const isLast = stepIndex + 1 >= poetryPlaySteps.length;
      const maskedLine = pq.targetSentence.split(step.char).join('【 ？ 】');
      return (
        <div className="lesson-slide-card card" data-testid="play-poetry-blank" style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span className="badge badge-bonus">② 互动玩 · 诗句挖空找对字</span>
            <span style={{ fontSize: '0.84em', color: 'var(--ink-muted)' }}>
              {stepIndex + 1} / {poetryPlaySteps.length}
            </span>
          </div>
          <div
            style={{
              fontSize: '1.5em',
              fontWeight: 800,
              padding: '18px 14px',
              borderRadius: 14,
              background: '#fffdf9',
              border: '1.5px solid #fcd34d',
              marginBottom: 16,
            }}
          >
            {maskedLine}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 14,
              maxWidth: 380,
              margin: '0 auto',
            }}
          >
            {step.options.map((opt, idx) => {
              const cls =
                playPickedIdx === null
                  ? ''
                  : opt.isCorrect
                    ? 'correct'
                    : playPickedIdx === idx
                      ? 'wrong'
                      : '';
              return (
                <button
                  key={idx}
                  type="button"
                  className={`option-btn ${cls}`}
                  disabled={playPickedIdx !== null}
                  onClick={() => {
                    setPlayPickedIdx(idx);
                    setPlayAnswerOk(opt.isCorrect);
                    if (opt.isCorrect) playCorrect(soundEnabled, 2);
                    else playGentleWrong(soundEnabled);
                  }}
                  style={{ justifyContent: 'center', fontSize: '2em', minHeight: 74 }}
                >
                  <span className="kbd-cap" style={{ fontSize: '0.45em' }}>{idx + 1}</span>
                  <span>{opt.char}</span>
                </button>
              );
            })}
          </div>
          {playPickedIdx !== null && (
            <>
              <div className={`feedback-banner ${playAnswerOk ? 'ok' : 'info'}`} style={{ textAlign: 'left' }}>
                <strong
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    marginRight: 4,
                  }}
                >
                  <AppIcon name={playAnswerOk ? 'sparkle' : 'bulb'} size={16} />
                  <span>{playAnswerOk ? '选对啦！' : `正确字是「${step.char}」：`}</span>
                </strong>
                {step.note}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
                <button
                  type="button"
                  className="btn btn-primary quest-btn-3d primary"
                  data-testid={isLast ? 'btn-enter-challenge' : 'btn-play-next'}
                  onClick={handleAdvancePlay}
                >
                  {isLast ? '拿出横线本，去纸笔默写' : '下一空'} <ArrowRight size={18} />
                </button>
              </div>
            </>
          )}
        </div>
      );
    }

    // 2D. Chinese Objective Warm-up (1 quick red/green check)
    if (level.subject === 'chinese' && !isPoetryLesson) {
      const warmup = CHINESE_OBJ_WARMUPS[level.id];
      if (!warmup) {
        return (
          <div className="lesson-slide-card card">
            <button type="button" className="btn btn-primary quest-btn-3d" onClick={enterChallengePhase}>
              进入 5 题小闯关 <ArrowRight size={18} />
            </button>
          </div>
        );
      }
      return (
        <div className="lesson-slide-card card" data-testid="play-chinese-warmup">
          <span className="badge badge-bonus">② 互动玩 · 1 句快判断热身</span>
          <div
            className="prompt-box"
            style={{
              padding: '16px',
              borderRadius: 14,
              background: '#f8fafc',
              border: '1.5px solid var(--border-soft)',
              marginTop: 10,
            }}
          >
            “{warmup.statement}”
          </div>
          <div className="bug-choice-grid">
            <button
              type="button"
              className="btn bug-btn-red quest-btn-3d"
              disabled={playPickedIdx !== null}
              onClick={() => {
                const ok = !warmup.isCorrect;
                setPlayPickedIdx(0);
                setPlayAnswerOk(ok);
                if (ok) playCorrect(soundEnabled, 2);
                else playGentleWrong(soundEnabled);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                background: playPickedIdx === 0 ? '#dc2626' : '#fef2f2',
                borderColor: '#ef4444',
                color: playPickedIdx === 0 ? '#ffffff' : '#991b1b',
              }}
            >
              <span className="kbd-cap">1</span> <AppIcon name="traffic-light" size={17} /> 有坑（错）
            </button>
            <button
              type="button"
              className="btn bug-btn-green quest-btn-3d"
              disabled={playPickedIdx !== null}
              onClick={() => {
                const ok = warmup.isCorrect;
                setPlayPickedIdx(1);
                setPlayAnswerOk(ok);
                if (ok) playCorrect(soundEnabled, 2);
                else playGentleWrong(soundEnabled);
              }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                background: playPickedIdx === 1 ? '#16a34a' : '#f0fdf4',
                borderColor: '#22c55e',
                color: playPickedIdx === 1 ? '#ffffff' : '#166534',
              }}
            >
              <span className="kbd-cap">2</span> <AppIcon name="check" size={17} /> 没坑（对）
            </button>
          </div>
          {playPickedIdx !== null && (
            <>
              <div className={`feedback-banner ${playAnswerOk ? 'ok' : 'info'}`}>
                <strong
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    marginRight: 4,
                  }}
                >
                  <AppIcon name={playAnswerOk ? 'sparkle' : 'bulb'} size={16} />
                  <span>{playAnswerOk ? '判断精准！' : '记住这点：'}</span>
                </strong>
                {warmup.why}
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
                <button
                  type="button"
                  className="btn btn-primary quest-btn-3d primary"
                  data-testid="btn-enter-challenge"
                  onClick={enterChallengePhase}
                >
                  热身完成！进入 5 题小闯关 <ArrowRight size={18} />
                </button>
              </div>
            </>
          )}
        </div>
      );
    }

    return (
      <div className="lesson-slide-card card">
        <button type="button" className="btn btn-primary quest-btn-3d" onClick={enterChallengePhase}>
          进入小闯关 <ArrowRight size={18} />
        </button>
      </div>
    );
  };

  // =========================================================================
  // STEP 3 · CHALLENGE PHASE
  // =========================================================================
  const renderHintKit = (q: DrillQuestion) => {
    if (q.subject === 'math') return null; // Math has its own zero-spoiler first-step hint
    if (q.kind === 'poetry_self_check' || q.kind === 'history_hunt' || q.kind === 'english_type') {
      return null;
    }

    const qKp = q.kpId ? KNOWLEDGE_BY_ID[q.kpId] : levelKp;
    const tier1Text =
      qKp?.mnemonic ??
      chineseGuide?.mnemonic ??
      (q.kind === 'occlusion' ? q.hotspots[occActiveIdx]?.hint : undefined) ??
      `抓住关键词：${q.tag}`;
    const tier2Text =
      qKp?.corePoints[0] ??
      chineseGuide?.bullets[0] ??
      (q.kind === 'occlusion'
        ? `当前标号提示：${q.hotspots[occActiveIdx]?.hint ?? q.diagramTitle}`
        : `围绕「${q.chapter} · ${q.tag}」排查干扰项`);
    const answerText =
      q.kind === 'mc' || q.kind === 'multi_mc'
        ? `参考答案：${q.answer}`
        : q.kind === 'fill'
          ? `规范专名：${q.displayAnswer}`
          : q.kind === 'occlusion'
            ? `标注清单：${q.hotspots.map((h) => `${CIRCLED_NUMS[h.num - 1] ?? h.num}${h.displayAnswer}`).join(' · ')}`
            : '';

    return (
      <div style={{ marginTop: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="btn btn-ghost"
            data-testid="btn-hint-kit"
            data-allow-native-key="true"
            onClick={handleTriggerHint}
            style={{ minHeight: 40, padding: '6px 14px', fontSize: '0.88em' }}
          >
            <Lightbulb size={16} color="#d97706" />
            {hintTier === 0
              ? '看线索 [H]'
              : hintTier < 3
                ? `再看一层线索 (${hintTier}/3) [H]`
                : '已展开全部 3 阶线索'}
          </button>
        </div>

        {hintTier > 0 && (
          <div
            className="hint-kit-box"
            data-testid="hint-kit-box"
            style={{
              marginTop: 10,
              padding: '12px 14px',
              borderRadius: 12,
              background: '#fffbeb',
              border: '1.5px solid #fcd34d',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              fontSize: '0.92em',
            }}
          >
            <div>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginRight: 4 }}>
                <AppIcon name="bulb" size={15} /> 1 阶口诀：
              </strong>
              {tier1Text}
            </div>
            {hintTier >= 2 && (
              <div>
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginRight: 4 }}>
                  <AppIcon name="magnifier" size={15} /> 2 阶要点：
                </strong>
                {tier2Text}
              </div>
            )}
            {hintTier >= 3 && (
              <div
                style={{
                  paddingTop: 8,
                  borderTop: '1px dashed #fbbf24',
                }}
              >
                <div>
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginRight: 4 }}>
                    <AppIcon name="open-book" size={15} /> 3 阶解析：
                  </strong>
                  {answerText}
                  {q.explanation ? ` —— ${q.explanation}` : ''}
                </div>
                {!challengeSubmitted && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    data-testid="btn-hint-pass"
                    onClick={() => {
                      recordChallengeOutcome(q, false, { guidedSkip: true });
                    }}
                    style={{ marginTop: 10, minHeight: 42, padding: '6px 14px', fontSize: '0.88em' }}
                  >
                    我看懂了，放行下一题 <ArrowRight size={16} />
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderPhysicsChallenge = (task: PhysicsObservationTask) => {
    const doneCount = Object.values(physDoneQs).filter(Boolean).length;
    const allChecked = doneCount >= task.questions.length;
    return (
      <div className="lesson-slide-card card" data-testid="physics-challenge-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span className="badge badge-main">③ 物理实验观察单</span>
          <span style={{ fontSize: '0.86em', fontWeight: 700, color: 'var(--emerald)' }}>
            已记录 {doneCount} / {task.questions.length}
          </span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
          {task.questions.map((item, idx) => {
            const shown = Boolean(physRevealed[idx]);
            const checked = Boolean(physDoneQs[idx]);
            return (
              <div
                key={idx}
                style={{
                  padding: '14px 16px',
                  borderRadius: 14,
                  background: checked ? '#f0fdf4' : '#f8fafc',
                  border: `1.5px solid ${checked ? '#86efac' : '#e2ddd2'}`,
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: 8 }}>{item.q}</div>
                {shown && (
                  <div
                    style={{
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: '#f0fdfa',
                      color: '#0f766e',
                      fontWeight: 700,
                      marginBottom: 10,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <AppIcon name="sparkle" size={15} />
                    <span>参考现象结论：{item.expected}</span>
                  </div>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    data-allow-native-key="true"
                    onClick={() => {
                      playTap(soundEnabled);
                      setPhysRevealed((p) => ({ ...p, [idx]: !p[idx] }));
                    }}
                    style={{ minHeight: 40, padding: '6px 12px', fontSize: '0.86em' }}
                  >
                    {shown ? '收起结论' : '核对参考现象结论'}
                  </button>
                  <button
                    type="button"
                    className={`btn ${checked ? 'btn-primary' : 'btn-amber'}`}
                    onClick={() => {
                      if (!checked) playCorrect(soundEnabled, doneCount + 1);
                      else playTap(soundEnabled);
                      setPhysDoneQs((p) => ({ ...p, [idx]: !p[idx] }));
                    }}
                    style={{ minHeight: 40, padding: '6px 14px', fontSize: '0.86em' }}
                  >
                    {checked ? (
                      <>
                        <AppIcon name="check" size={15} />
                        <span>已观察并记录</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={16} />
                        <span>我观察到这个现象了</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-primary quest-btn-3d primary"
            data-testid="btn-physics-complete"
            disabled={!allChecked}
            onClick={() => {
              onPhysicsTaskDone?.(task.id);
              finishLevel({
                totalQuestions: task.questions.length,
                firstTryCorrectCount: task.questions.length,
                firstTryWrongIds: [],
                usedHintsCount: 0,
                skippedCount: 0,
              });
            }}
          >
            {allChecked ? (
              <>
                <AppIcon name="check" size={17} />
                <span>完成实验观察，点亮星星！</span>
              </>
            ) : (
              `请先勾选上面 ${task.questions.length} 条观察记录`
            )}
          </button>
        </div>
      </div>
    );
  };

  const renderChallengePhase = () => {
    if (isStandalonePhysicsTask && physicsTask) return renderPhysicsChallenge(physicsTask);
    const q = currentChallengeQ;
    if (!q) {
      return (
        <div className="lesson-slide-card card">
          <p>本关题目已全部完成！</p>
          <button type="button" className="btn btn-primary quest-btn-3d" onClick={() => finishLevel()}>
            查看通关星星
          </button>
        </div>
      );
    }

    const qKp = q.kpId ? KNOWLEDGE_BY_ID[q.kpId] : levelKp;
    const mathTipForQ = q.subject === 'math' ? getMathTipForQuestions([q])[0] : undefined;
    const isMathPinned = q.subject === 'math' && (state.mathHelpIds ?? []).includes(q.id);
    const englishDiff =
      q.kind === 'english_type' && challengeSubmitted ? diffEnglishWord(q.word, textVal) : null;

    return (
      <div className="lesson-slide-card card" data-testid="challenge-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <span className={`badge ${isRetryRound ? 'badge-bonus' : 'badge-main'}`}>
            {isRetryRound ? (
              <>
                <AppIcon name="sparkle" size={14} /> 温和复盘（{retryIndex + 1}/{retryQueue.length}）
              </>
            ) : (
              `③ 小闯关 · 第 ${stepIndex + 1} / ${questions.length} 题`
            )}
          </span>
          {q.level && (
            <span className={`badge badge-level-${q.level.toLowerCase()}`}>{q.level}</span>
          )}
          <span style={{ fontSize: '0.82em', color: 'var(--ink-muted)', marginLeft: 'auto' }}>
            {q.tag}
          </span>
        </div>

        {/* Gentle auto-scaffold during the 1-time retry round */}
        {isRetryRound && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 12,
              background: '#f0fdfa',
              border: '1.5px solid #99f6e4',
              color: '#0f766e',
              fontSize: '0.9em',
              marginBottom: 12,
            }}
          >
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginRight: 4 }}>
              <AppIcon name="bulb" size={15} /> 降阶口诀助攻：
            </strong>
            {q.subject === 'math' ? (
              <MathText text={mathTipForQ?.firstStepHint ?? '先标已知条件，逐步列式检验符号！'} />
            ) : q.kind === 'english_type' ? (
              <span>
                首字母 <strong>{q.word[0]}</strong>，共 {q.word.length} 个字母（{q.example}）
              </span>
            ) : (
              qKp?.mnemonic ?? chineseGuide?.mnemonic ?? '稳稳读清题干关键词，这次一定能拿下！'
            )}
          </div>
        )}

        {/* === 1. OCCLUSION CHALLENGE (Bubble Bank + Single-Hotspot Independent Correction) === */}
        {q.kind === 'occlusion' && (() => {
          const svgMarkup = OCCLUSION_SVGS[q.diagramId] ?? '';
          const activeHs = q.hotspots[occActiveIdx];
          const activeCircled = activeHs ? CIRCLED_NUMS[activeHs.num - 1] ?? `${activeHs.num}.` : '';
          const activeMisses = activeHs ? occMissCount[activeHs.num] ?? 0 : 0;
          const solvedNums = new Set(
            Object.entries(occStatus)
              .filter(([, st]) => st === 'solved')
              .map(([k]) => Number(k))
          );

          return (
            <div data-testid="challenge-occlusion">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                <div className="prompt-box" style={{ margin: 0, fontSize: '1.08em' }}>
                  {q.prompt}
                </div>
                {!challengeSubmitted && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    data-testid="btn-toggle-occ-mode"
                    data-allow-native-key="true"
                    onClick={() => {
                      playTap(soundEnabled);
                      setOccMode((m) => (m === 'bubble' ? 'typing' : 'bubble'));
                    }}
                    style={{ minHeight: 38, padding: '4px 12px', fontSize: '0.84em' }}
                  >
                    {occMode === 'bubble' ? (
                      <>
                        <Keyboard size={15} /> 切换打字
                      </>
                    ) : (
                      <>
                        <MousePointerClick size={15} /> 切换词库气泡
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="occlusion-wrap">
                <div dangerouslySetInnerHTML={{ __html: svgMarkup }} />
                {q.hotspots.map((hs, i) => {
                  const st = occStatus[hs.num] ?? 'pending';
                  const isSolved = st === 'solved';
                  const isRetry = st === 'retry';
                  const isActive = i === occActiveIdx && !challengeSubmitted && !isSolved;
                  const circled = CIRCLED_NUMS[hs.num - 1] ?? `#${hs.num}`;
                  return (
                    <button
                      key={hs.num}
                      type="button"
                      className={`hotspot-pill ${
                        isSolved ? 'solved' : isRetry ? 'missed' : isActive ? 'active' : ''
                      }`}
                      style={{ left: `${hs.xPct}%`, top: `${hs.yPct}%` }}
                      onClick={() => {
                        if (!challengeSubmitted && !isSolved) {
                          playTap(soundEnabled);
                          setOccActiveIdx(i);
                        }
                      }}
                      aria-label={`标号 ${hs.num}`}
                    >
                      {isSolved ? `${circled} ${hs.displayAnswer}` : circled}
                    </button>
                  );
                })}
              </div>

              {occFeedback && !challengeSubmitted && (
                <div
                  className={`feedback-banner ${occFeedback.ok ? 'ok' : 'info'}`}
                  data-testid="occ-hotspot-feedback"
                  style={{ marginTop: 0, marginBottom: 12 }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {occFeedback.ok && <AppIcon name="sparkle" size={16} />}
                    <span>{occFeedback.msg}</span>
                  </span>
                  {activeHs && activeMisses >= 2 && !occRevealedSingle[activeHs.num] && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      data-allow-native-key="true"
                      onClick={() => {
                        incrementUsedHintsSync();
                        setOccRevealedSingle((p) => ({ ...p, [activeHs.num]: true }));
                      }}
                      style={{ marginLeft: 10, minHeight: 34, padding: '2px 10px', fontSize: '0.84em' }}
                    >
                      <AppIcon name="bulb" size={15} />
                      <span>揭开 {activeCircled} 的名称</span>
                    </button>
                  )}
                  {activeHs && occRevealedSingle[activeHs.num] && (
                    <span style={{ marginLeft: 8, fontWeight: 800, color: '#0f766e' }}>
                      （答案：{activeHs.displayAnswer}，点选或输入即可继续！）
                    </span>
                  )}
                </div>
              )}

              {!challengeSubmitted && activeHs && (
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--emerald)', marginBottom: 10 }}>
                    当前填写 <strong>{activeCircled}</strong>
                    {activeHs.hint ? `（提示：${activeHs.hint}）` : ''}
                  </div>

                  {occMode === 'bubble' ? (
                    <div
                      className="bubble-bank"
                      data-testid="occ-bubble-bank"
                      style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}
                    >
                      {currentOccBubbles.map((item) => {
                        const used = solvedNums.has(item.num);
                        return (
                          <button
                            key={item.num}
                            type="button"
                            className={`bubble-chip btn ${used ? 'used' : ''}`}
                            disabled={used}
                            onClick={() => submitOcclusionAnswer(q, item.label)}
                            style={{
                              minHeight: 48,
                              padding: '8px 16px',
                              borderRadius: 999,
                              background: used ? '#dcfce7' : '#ffffff',
                              borderColor: used ? '#86efac' : '#0f766e',
                              color: used ? '#166534' : '#0f766e',
                              opacity: used ? 0.55 : 1,
                            }}
                          >
                            {used ? (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                <AppIcon name="check" size={14} /> {item.label}
                              </span>
                            ) : (
                              item.label
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: 10 }}>
                      <input
                        ref={inputRef}
                        type="text"
                        className="text-input"
                        value={occInput}
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        placeholder={`输入 ${activeCircled} 的规范专名后按 Enter`}
                        onChange={(e) => setOccInput(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={!occInput.trim()}
                        onClick={() => submitOcclusionAnswer(q, occInput)}
                      >
                        确认
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* === 2. CHOICE QUESTIONS (Bio / Geo / Chinese / Math MC & Multi-MC) === */}
        {(q.kind === 'mc' || q.kind === 'multi_mc' || q.kind === 'math_mc') && (() => {
          const cq = q as ChoiceQuestion;
          const correctSet = cq.answer.toUpperCase().split('');
          const revealAnswerColors = challengeSubmitted && cq.subject !== 'math';
          return (
            <div>
              <div className="prompt-box">
                <MathText text={cq.prompt} />
              </div>
              {cq.figUrl && <img src={cq.figUrl} alt="题图" className="math-fig-img" />}
              <div className="option-list">
                {cq.options.map((opt, idx) => {
                  const letter = OPTION_LETTERS[idx]!;
                  const isSelected = selectedOpts.includes(letter);
                  let stateCls = isSelected ? 'selected' : '';
                  if (revealAnswerColors) {
                    if (correctSet.includes(letter)) stateCls = 'correct';
                    else if (isSelected) stateCls = 'wrong';
                  } else if (challengeSubmitted && cq.subject === 'math' && challengePassed && isSelected) {
                    stateCls = 'correct';
                  }
                  return (
                    <button
                      key={letter}
                      type="button"
                      className={`option-btn ${stateCls}`}
                      disabled={challengeSubmitted}
                      onClick={() => {
                        playTap(soundEnabled);
                        setMathWrongRetrying(false);
                        if (cq.kind === 'multi_mc') {
                          setSelectedOpts((prev) =>
                            prev.includes(letter)
                              ? prev.filter((x) => x !== letter)
                              : [...prev, letter]
                          );
                        } else {
                          setSelectedOpts([letter]);
                        }
                      }}
                    >
                      <span className="kbd-cap">{idx + 1}</span>
                      <span>
                        <strong>{letter}．</strong>
                        <MathText text={opt} />
                      </span>
                    </button>
                  );
                })}
              </div>

              {!challengeSubmitted && (
                <div style={{ marginTop: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                  <span style={{ fontSize: '0.84em', color: 'var(--ink-muted)' }}>
                    {cq.kind === 'multi_mc'
                      ? '多选题：按 1–4 复选，Enter 提交'
                      : '按 1–4 秒选，Enter / Space 提交'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary quest-btn-3d primary"
                    data-testid="btn-submit-answer"
                    disabled={selectedOpts.length === 0}
                    onClick={handleSubmitChallenge}
                  >
                    确认提交 [Enter]
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {/* === 3. FILL QUESTIONS (Bio / Geo / Math Fill) === */}
        {(q.kind === 'fill' || q.kind === 'math_fill') && (() => {
          const fq = q as FillQuestion;
          return (
            <div>
              <div className="prompt-box">
                <MathText text={fq.prompt} />
              </div>
              {fq.figUrl && <img src={fq.figUrl} alt="题图" className="math-fig-img" />}
              <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                <input
                  ref={inputRef}
                  type="text"
                  className="text-input"
                  value={textVal}
                  disabled={challengeSubmitted}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  placeholder={fq.placeholder ?? '输入答案后按 Enter 提交'}
                  onChange={(e) => {
                    setTextVal(e.target.value);
                    setMathWrongRetrying(false);
                  }}
                />
                {!challengeSubmitted && (
                  <button
                    type="button"
                    className="btn btn-primary quest-btn-3d primary"
                    data-testid="btn-submit-answer"
                    disabled={!textVal.trim()}
                    onClick={handleSubmitChallenge}
                  >
                    提交
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* === MATH ZERO-SPOILER TOOLBAR (First-step hint + Red Pin for Evening Walkthrough) === */}
        {q.subject === 'math' && (
          <div style={{ marginTop: 14 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button
                type="button"
                className="btn btn-ghost"
                data-testid="btn-math-hint"
                data-allow-native-key="true"
                onClick={handleTriggerHint}
                style={{ minHeight: 42, padding: '6px 14px', fontSize: '0.88em' }}
              >
                <Lightbulb size={16} color="#1d4ed8" /> 第一步思路 [H]
              </button>
              <button
                type="button"
                className={`btn ${isMathPinned ? 'btn-amber' : 'btn-ghost'}`}
                data-testid="btn-math-help"
                data-allow-native-key="true"
                onClick={() => {
                  playTap(soundEnabled);
                  onToggleMathHelp(q.id);
                }}
                style={{ minHeight: 42, padding: '6px 14px', fontSize: '0.88em' }}
              >
                <AppIcon name="pin" size={16} />
                {isMathPinned ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    已贴红标签 · 留晚上一起看 <AppIcon name="check" size={14} />
                  </span>
                ) : (
                  '贴红标签留晚上一起看'
                )}
              </button>
            </div>

            {mathHintOpen && mathTipForQ && (
              <div
                className="hint-kit-box"
                data-testid="math-hint-box"
                style={{
                  marginTop: 10,
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: '#eff6ff',
                  border: '1.5px solid #93c5fd',
                  fontSize: '0.92em',
                }}
              >
                <div>
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginRight: 4 }}>
                    <AppIcon name="bulb" size={15} /> 第一步思路（通法指引）：
                  </strong>
                  <MathText text={mathTipForQ.firstStepHint} />
                </div>
                <div style={{ marginTop: 6, color: '#1e40af' }}>
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginRight: 4 }}>
                    <AppIcon name="magnifier" size={15} /> 常见避坑：
                  </strong>
                  <MathText text={mathTipForQ.avoidTrap} />
                </div>
              </div>
            )}

            {mathWrongRetrying && !challengeSubmitted && (
              <div
                className="feedback-banner info"
                data-testid="math-gentle-retry-banner"
                style={{ marginTop: 12 }}
              >
                <div>
                  差一点点！先回看草稿纸上的符号与步骤再试一次，或点下方贴红标签留给晚上 7 分钟一起拆解。
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
                  <button
                    type="button"
                    className="btn btn-amber"
                    data-testid="btn-math-pin-continue"
                    onClick={() => {
                      if (!isMathPinned) onToggleMathHelp(q.id);
                      if (!isRetryRound && answersSoFarRef.current[q.id] === undefined) {
                        recordAnswerSync(q.id, false);
                        addWrongIdSync(q.id);
                        onCardReviewed(q.id, 'math', false);
                      } else if (!isRetryRound) {
                        addWrongIdSync(q.id);
                      }
                      incrementSkippedSync();
                      handleAdvanceChallenge(q.id);
                    }}
                    style={{ minHeight: 42, padding: '6px 14px', fontSize: '0.88em' }}
                  >
                    <AppIcon name="pin" size={16} /> 贴红标签并继续下一题 <ArrowRight size={16} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      setMathWrongRetrying(false);
                      setSelectedOpts([]);
                      setTextVal('');
                    }}
                    style={{ minHeight: 42, padding: '6px 14px', fontSize: '0.88em' }}
                  >
                    <RotateCcw size={15} /> 我再算一遍
                  </button>
                </div>
              </div>
            )}

            {isMathPinned && !mathWrongRetrying && !challengeSubmitted && (
              <div style={{ marginTop: 10, display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  data-testid="btn-math-skip-pinned"
                  onClick={() => {
                    if (!isRetryRound && answersSoFarRef.current[q.id] === undefined) {
                      recordAnswerSync(q.id, false);
                      addWrongIdSync(q.id);
                      onCardReviewed(q.id, 'math', false);
                    } else if (!isRetryRound) {
                      addWrongIdSync(q.id);
                    }
                    incrementSkippedSync();
                    handleAdvanceChallenge(q.id);
                  }}
                  style={{ minHeight: 40, padding: '6px 14px', fontSize: '0.88em' }}
                >
                  已贴红标签，先继续下一题 <ArrowRight size={16} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* === 4. ENGLISH BLUETOOTH KEYBOARD BLIND-TYPING BOSS === */}
        {q.kind === 'english_type' && (() => {
          const eq = q as EnglishTypeQuestion;
          return (
            <div data-testid="challenge-english">
              <div className="prompt-box">{eq.chinese}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-allow-native-key="true"
                  onClick={() => speakEnglish(eq.word)}
                >
                  <Volume2 size={18} /> 播报读音 [Space]
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  data-allow-native-key="true"
                  onClick={() => speakEnglish(eq.word, 0.6)}
                >
                  慢速 0.6×
                </button>
                {!challengeSubmitted && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    data-testid="btn-english-first-letter"
                    data-allow-native-key="true"
                    onClick={handleTriggerHint}
                  >
                    <Lightbulb size={16} color="#d97706" /> 偷看首字母 [H]
                  </button>
                )}
              </div>

              {engFirstLetterHint && !challengeSubmitted && (
                <div className="hint-kit-box" style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 12, background: '#fffbeb', border: '1.5px solid #fcd34d' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <AppIcon name="bulb" size={16} /> 首字母提示：
                  </span>
                  <strong style={{ fontSize: '1.2em', letterSpacing: '0.14em', color: '#0f766e', marginLeft: 6 }}>
                    {eq.word[0]}
                    {eq.word.length > 1 ? ` ${'_ '.repeat(eq.word.length - 1).trim()}` : ''}
                  </strong>
                  <span style={{ color: 'var(--ink-muted)', marginLeft: 8 }}>
                    （共 {eq.word.length} 个字母）
                  </span>
                </div>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <input
                  ref={inputRef}
                  type="text"
                  className="text-input"
                  value={textVal}
                  disabled={challengeSubmitted}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  inputMode="text"
                  placeholder="盲打英文单词后按 Enter（按 Space 重听发音）"
                  onChange={(e) => setTextVal(e.target.value)}
                />
                {!challengeSubmitted && (
                  <button
                    type="button"
                    className="btn btn-primary quest-btn-3d primary"
                    data-testid="btn-submit-answer"
                    disabled={!textVal.trim()}
                    onClick={handleSubmitChallenge}
                  >
                    确认
                  </button>
                )}
              </div>

              {challengeSubmitted && englishDiff && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ fontWeight: 700, marginBottom: 6 }}>
                    正确拼写：<span style={{ color: '#0f766e', fontSize: '1.25em' }}>{eq.word}</span>
                    （{eq.syllables}）
                  </div>
                  <div className="letter-diff" aria-label="逐字母拼写对比">
                    {englishDiff.items.map((it, idx) => (
                      <span key={idx} className={`letter-chip ${it.status}`}>
                        {it.status === 'missing'
                          ? `漏:${it.expected}`
                          : it.status === 'wrong' && it.expected
                            ? `${it.char}→${it.expected}`
                            : it.char}
                      </span>
                    ))}
                  </div>
                  <div
                    style={{
                      fontSize: '0.9em',
                      color: 'var(--ink-sub)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <AppIcon name="bulb" size={15} />
                    <span>{eq.example}</span>
                  </div>
                </div>
              )}

              {(speechNotice || !soundEnabled) && (
                <div
                  style={{
                    marginTop: 10,
                    fontSize: '0.82em',
                    color: 'var(--ink-muted)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <AppIcon name="speaker" size={15} />
                  <span>未听到声音请检查 iPad 侧边静音键</span>
                </div>
              )}
            </div>
          );
        })()}

        {/* === 5. CHINESE POETRY HANDWRITING SELF-CHECK (CHINESEKEY01B) === */}
        {q.kind === 'poetry_self_check' && (() => {
          const pq = q as PoetrySelfCheckQuestion;
          const alertMap = new Map(pq.radicalAlerts.map((a) => [a.char, a.note]));
          return (
            <div data-testid="challenge-poetry">
              <div style={{ fontSize: '0.92em', fontWeight: 700, color: 'var(--ink-sub)' }}>
                《{pq.workTitle}》 · {pq.author}
              </div>
              <div className="prompt-box">{pq.prompt}</div>

              {!poetryFlipped ? (
                <div className="feedback-banner info" style={{ marginTop: 0 }}>
                  <div style={{ marginBottom: 12, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                    <AppIcon name="pencil" size={18} />
                    <span>
                      请在<strong>语文横线本</strong>
                      上完整手写默写一遍（不靠输入法提示），写完后点下方按钮大字核对偏旁！
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary quest-btn-3d primary"
                    data-testid="btn-poetry-flip"
                    onClick={() => {
                      playTap(soundEnabled);
                      setPoetryFlipped(true);
                    }}
                  >
                    写完啦，翻面放大核对偏旁
                  </button>
                </div>
              ) : (
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--ink-sub)', marginBottom: 8 }}>
                    逐字对照纸面：有写错偏旁或漏写的字，点击它标红；全对直接点绿色按钮！
                  </div>
                  <div className="poetry-chars">
                    {Array.from(pq.targetSentence).map((ch, i) => {
                      const isPunct = /[，。！？、；：“”（）]/.test(ch);
                      if (isPunct) {
                        return (
                          <span
                            key={i}
                            style={{ fontSize: 'var(--font-poetry)', alignSelf: 'center', color: '#64748b' }}
                          >
                            {ch}
                          </span>
                        );
                      }
                      const isAlert = alertMap.has(ch);
                      const isWrong = poetryWrongChars.includes(ch);
                      return (
                        <button
                          key={`${ch}-${i}`}
                          type="button"
                          disabled={challengeSubmitted}
                          className={`poetry-char-btn ${isWrong ? 'marked-wrong' : isAlert ? 'alert' : ''}`}
                          onClick={() => {
                            playTap(soundEnabled);
                            setPoetryWrongChars((prev) =>
                              prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]
                            );
                          }}
                        >
                          {ch}
                        </button>
                      );
                    })}
                  </div>

                  <div
                    style={{
                      background: '#fffbeb',
                      border: '1.5px solid #fcd34d',
                      borderRadius: 12,
                      padding: '10px 14px',
                      marginBottom: 14,
                    }}
                  >
                    <strong>偏旁盯防：</strong>
                    {pq.radicalAlerts.map((a) => (
                      <div key={a.char} style={{ marginTop: 4 }}>
                        • <strong style={{ color: '#b45309', fontSize: '1.12em' }}>{a.char}</strong>：{a.note}
                      </div>
                    ))}
                  </div>

                  {!challengeSubmitted && (
                    <button
                      type="button"
                      className={`btn quest-btn-3d ${poetryWrongChars.length === 0 ? 'btn-primary' : 'btn-amber'}`}
                      data-testid="btn-poetry-confirm"
                      onClick={() => {
                        const res = evaluatePoetrySelfCheck(poetryWrongChars);
                        recordChallengeOutcome(pq, res.passed, { wrongChars: res.wrongChars });
                      }}
                    >
                      {poetryWrongChars.length === 0 ? (
                        <>
                          <AppIcon name="sparkle" size={16} />
                          <span>确认：纸上全字无误！</span>
                        </>
                      ) : (
                        `登记 ${poetryWrongChars.length} 个错字（${poetryWrongChars.join('、')}）并顺手再练一次`
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* === 6. HISTORY OPEN-BOOK STOPWATCH + ANTI-TRAP 2-CHOICE VERIFICATION === */}
        {q.kind === 'history_hunt' && currentHistoryTrap && (() => {
          const hq = q as HistoryHuntQuestion;
          const beatTarget = histElapsedSec <= hq.targetSeconds;
          return (
            <div data-testid="challenge-history-trap">
              <div className="hist-challenge-timer" data-testid="hist-challenge-timer">
                <div className="hist-timer-top">
                  <div className="hist-timer-clock">
                    {histFound && beatTarget ? (
                      <Trophy size={20} color="#d97706" />
                    ) : (
                      <Timer size={20} color="#9a3412" />
                    )}
                    <span>
                      开卷翻书计时：<strong>{histElapsedSec} 秒</strong>（目标 ≤ {hq.targetSeconds} 秒）
                    </span>
                  </div>

                  {!challengeSubmitted && (
                    <div className="hist-timer-actions">
                      {!histRunning && !histFound && (
                        <button
                          type="button"
                          className="btn btn-amber"
                          data-testid="btn-hist-start"
                          data-allow-native-key="true"
                          style={{ minHeight: 40, padding: '4px 14px', fontSize: '0.86em' }}
                          onClick={() => {
                            playTap(soundEnabled);
                            setHistRunning(true);
                          }}
                        >
                          <Compass size={16} /> 开始翻书计时
                        </button>
                      )}
                      {histRunning && !histFound && (
                        <button
                          type="button"
                          className="btn btn-primary"
                          data-testid="btn-hist-found"
                          data-allow-native-key="true"
                          style={{ minHeight: 40, padding: '4px 14px', fontSize: '0.86em' }}
                          onClick={() => {
                            setHistRunning(false);
                            setHistFound(true);
                            playCorrect(soundEnabled, beatTarget ? 3 : 1);
                          }}
                        >
                          <AppIcon name="celebrate" size={16} />
                          <span>我找到了！</span>
                        </button>
                      )}
                      {histFound && (
                        <span
                          className="hist-timer-badge"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                        >
                          <AppIcon name={beatTarget ? 'trophy' : 'check'} size={15} />
                          <span>
                            {beatTarget
                              ? `${hq.targetSeconds} 秒内翻到！`
                              : '稳稳翻到课本定位！'}
                          </span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div className="hist-timer-clue">{hq.prompt}</div>
              </div>

              <div className="prompt-box">{currentHistoryTrap.prompt}</div>
              <div className="option-list">
                {currentHistoryTrap.options.map((opt, idx) => {
                  const cls =
                    histCheckPicked === null
                      ? ''
                      : opt.isCorrect
                        ? 'correct'
                        : histCheckPicked === idx
                          ? 'wrong'
                          : '';
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`option-btn ${cls}`}
                      disabled={challengeSubmitted}
                      onClick={() => {
                        setHistRunning(false);
                        setHistCheckPicked(idx);
                        recordChallengeOutcome(hq, opt.isCorrect);
                      }}
                    >
                      <span className="kbd-cap">{idx + 1}</span>
                      <span>{opt.text}</span>
                    </button>
                  );
                })}
              </div>
              {challengeSubmitted && (
                <div className="open-book-reveal-card" data-testid="hist-hunt-reveal">
                  <div>
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginRight: 4 }}>
                      <AppIcon name="open-book" size={15} /> 课本标准定位：
                    </strong>
                    {hq.unitLesson}（{hq.yearOrPeriod}）
                  </div>
                  <div style={{ marginTop: 6 }}>
                    <strong>核心史实：</strong>
                    {hq.keyFact}
                  </div>
                  <div style={{ marginTop: 6, color: '#92400e' }}>
                    <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5, marginRight: 4 }}>
                      <AppIcon name="bulb" size={15} /> 开卷防坑提示：
                    </strong>
                    {hq.trapNote}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* === 3-TIER HINT KIT (Non-Math, Non-Poetry, Non-English) === */}
        {renderHintKit(q)}

        {/* === FEEDBACK BANNER & ADVANCE BUTTON === */}
        {challengeSubmitted && (
          <>
            <div
              className={`feedback-banner ${challengePassed ? 'ok' : 'info'}`}
              data-testid="challenge-feedback"
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={20} />
                <strong>
                  {challengePassed ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <AppIcon name="sparkle" size={16} />
                      <span>答对啦！记忆又牢固了一层！</span>
                    </span>
                  ) : isRetryRound ? (
                    '已放进明日顺路复仇星点，明天 30 秒拿下！'
                  ) : challengeGuidedSkip ? (
                    '没关系，看懂思路就好，已记入明日顺路复仇！'
                  ) : (
                    '先记住这一步，本关末尾顺手稳固 1 次！'
                  )}
                </strong>
              </div>

              {q.subject !== 'math' && !challengePassed && (
                <>
                  {(q.kind === 'mc' || q.kind === 'multi_mc') && (
                    <div style={{ marginTop: 6 }}>
                      正确答案：<strong>{q.answer}</strong>
                    </div>
                  )}
                  {q.kind === 'fill' && (
                    <div style={{ marginTop: 6 }}>
                      规范专名：<strong>{q.displayAnswer}</strong>
                    </div>
                  )}
                </>
              )}

              {q.kind === 'history_hunt' && currentHistoryTrap && (
                <div style={{ marginTop: 6 }}>{currentHistoryTrap.why}</div>
              )}

              {q.explanation && q.subject !== 'math' && (
                <div style={{ marginTop: 6, fontWeight: 500 }}>解析：{q.explanation}</div>
              )}
            </div>

            <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-primary quest-btn-3d primary"
                data-testid="btn-next-question"
                onClick={() => handleAdvanceChallenge()}
              >
                {isRetryRound
                  ? retryIndex + 1 < retryQueue.length
                    ? '下一题 [Enter]'
                    : '完成本关，点亮星星！'
                  : stepIndex + 1 < questions.length
                    ? '下一题 [Enter]'
                    : '完成本关冲刺 [Enter]'}
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  // =========================================================================
  // MAIN ZEN SHELL RENDER
  // =========================================================================
  return (
    <div
      className="zen-shell"
      data-testid="micro-lesson-engine"
      style={{
        minHeight: '100vh',
        background: 'var(--bg-paper, #faf8f3)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {renderTopbar()}
      <main
        className="zen-stage"
        style={{
          width: '100%',
          maxWidth: 760,
          margin: '18px auto 0',
          padding: '0 16px 48px',
          flex: 1,
        }}
      >
        {phase === 'learn' && renderLearnPhase()}
        {phase === 'play' && renderPlayPhase()}
        {phase === 'challenge' && renderChallengePhase()}
      </main>
    </div>
  );
};
