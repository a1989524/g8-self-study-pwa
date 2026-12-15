import type { QuestSubjectTab } from '../../core/types';
import type { AppIconName } from '../../data/iconManifest';

export interface BiomePanorama {
  imagePath: string;
  zoneTitle: string;
  zoneSubtitle: string;
}

export interface FairytaleMapTheme {
  subject: QuestSubjectTab;
  shortLabel: string;
  icon: AppIconName;
  realmName: string;
  realmTagline: string;
  accent: string;
  accentDeep: string;
  accentSoft: string;
  accentBorder: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  skyGradient: string;
  farHillColor: string;
  midHillColor: string;
  nearHillColor: string;
  riverColor: string;
  riverHighlight: string;
  pathBaseStroke: string;
  pathBaseEdge: string;
  pathLitStart: string;
  pathLitEnd: string;
  pathGlow: string;
  nodeActiveGlow: string;
  landmarkPrimary: string;
  landmarkSecondary: string;
  landmarkAccent: string;
  chapterTints: readonly string[];
  bannerBg: string;
  bannerBorder: string;
  bannerInk: string;
  biomePanoramas: readonly BiomePanorama[];
  landmarkImage: string;
  bossCastleImage: string;
  shrineImage: string;
}

export const FAIRYTALE_MAP_THEMES: Record<QuestSubjectTab, FairytaleMapTheme> = {
  bio: {
    subject: 'bio',
    shortLabel: '生物',
    icon: 'subj-bio',
    realmName: '翡翠生命森林',
    realmTagline: '林间树冠、蘑菇小屋与潺潺生命溪流',
    accent: '#0F766E',
    accentDeep: '#115E59',
    accentSoft: '#ECFEFF',
    accentBorder: '#99F6E4',
    skyTop: '#E6FAF5',
    skyMid: '#F1FDF8',
    skyBottom: '#DCF5E7',
    skyGradient: 'linear-gradient(180deg, #E2F8F3 0%, #F2FCF7 52%, #D7F2E2 100%)',
    farHillColor: '#BBEAD8',
    midHillColor: '#99DFC4',
    nearHillColor: '#7BD3B2',
    riverColor: '#5EEAD4',
    riverHighlight: '#CCFBF1',
    pathBaseStroke: '#C6DFD4',
    pathBaseEdge: '#A3C8B9',
    pathLitStart: '#10B981',
    pathLitEnd: '#0D9488',
    pathGlow: 'rgba(16, 185, 129, 0.34)',
    nodeActiveGlow: 'rgba(15, 118, 110, 0.28)',
    landmarkPrimary: '#4FA98B',
    landmarkSecondary: '#34896E',
    landmarkAccent: '#F59E0B',
    chapterTints: [
      'rgba(16, 185, 129, 0.14)',
      'rgba(20, 184, 166, 0.14)',
      'rgba(52, 211, 153, 0.15)',
      'rgba(132, 204, 22, 0.12)',
      'rgba(5, 150, 105, 0.14)',
    ],
    bannerBg: 'rgba(240, 253, 250, 0.92)',
    bannerBorder: '#5EEAD4',
    bannerInk: '#115E59',
    biomePanoramas: [
      {
        imagePath: './art/maps/bio-1.webp',
        zoneTitle: '翡翠蘑菇生命森林',
        zoneSubtitle: '古木树冠、蘑菇秘屋与森林微生态',
      },
      {
        imagePath: './art/maps/bio-2.webp',
        zoneTitle: '萤火水镜珊瑚花园',
        zoneSubtitle: '镜湖萤火、碧水珊瑚与灵动生命湾',
      },
    ],
    landmarkImage: './art/maps/landmark-bio.webp',
    bossCastleImage: './art/maps/landmark-boss.webp',
    shrineImage: './art/maps/landmark-shrine.webp',
  },
  geo: {
    subject: 'geo',
    shortLabel: '地理',
    icon: 'subj-geo',
    realmName: '云端山河航路',
    realmTagline: '雪峰灯塔与浮云轻舟交织的万里山河',
    accent: '#0284C7',
    accentDeep: '#0369A1',
    accentSoft: '#F0F9FF',
    accentBorder: '#BAE6FD',
    skyTop: '#DFF2FE',
    skyMid: '#EEF8FF',
    skyBottom: '#D6ECFD',
    skyGradient: 'linear-gradient(180deg, #D9F0FF 0%, #EEF8FF 52%, #CDE8FC 100%)',
    farHillColor: '#B7DCF8',
    midHillColor: '#91C8F3',
    nearHillColor: '#75B8EC',
    riverColor: '#38BDF8',
    riverHighlight: '#E0F2FE',
    pathBaseStroke: '#BFD8EC',
    pathBaseEdge: '#97BDD9',
    pathLitStart: '#0EA5E9',
    pathLitEnd: '#2563EB',
    pathGlow: 'rgba(14, 165, 233, 0.34)',
    nodeActiveGlow: 'rgba(2, 132, 199, 0.28)',
    landmarkPrimary: '#4B8CC4',
    landmarkSecondary: '#2E6DA4',
    landmarkAccent: '#FBBF24',
    chapterTints: [
      'rgba(14, 165, 233, 0.14)',
      'rgba(56, 189, 248, 0.15)',
      'rgba(37, 99, 235, 0.11)',
      'rgba(6, 182, 212, 0.14)',
      'rgba(2, 132, 199, 0.13)',
      'rgba(15, 118, 110, 0.12)',
    ],
    bannerBg: 'rgba(240, 249, 255, 0.92)',
    bannerBorder: '#7DD3FC',
    bannerInk: '#075985',
    biomePanoramas: [
      {
        imagePath: './art/maps/geo-1.webp',
        zoneTitle: '雪山梯田海滨灯塔',
        zoneSubtitle: '雪峰云海、层叠梯田与海岸引航灯',
      },
      {
        imagePath: './art/maps/geo-2.webp',
        zoneTitle: '极光冰川热带珊瑚岛',
        zoneSubtitle: '寒带极光、冰川奇景与碧海珊瑚岛',
      },
    ],
    landmarkImage: './art/maps/landmark-geo.webp',
    bossCastleImage: './art/maps/landmark-boss.webp',
    shrineImage: './art/maps/landmark-shrine.webp',
  },
  history: {
    subject: 'history',
    shortLabel: '历史',
    icon: 'subj-history',
    realmName: '时光古卷长城',
    realmTagline: '城楼烽火、青史古卷与绵延时光驿道',
    accent: '#9A3412',
    accentDeep: '#7C2D12',
    accentSoft: '#FFF7ED',
    accentBorder: '#FED7AA',
    skyTop: '#FDF1E1',
    skyMid: '#FFF8EE',
    skyBottom: '#F6E2C6',
    skyGradient: 'linear-gradient(180deg, #FCECD7 0%, #FFF7EB 52%, #F3DCBC 100%)',
    farHillColor: '#EBD0AE',
    midHillColor: '#DFBA8E',
    nearHillColor: '#CFA272',
    riverColor: '#F59E0B',
    riverHighlight: '#FEF3C7',
    pathBaseStroke: '#DFC7AB',
    pathBaseEdge: '#C2A382',
    pathLitStart: '#EA580C',
    pathLitEnd: '#B45309',
    pathGlow: 'rgba(234, 88, 12, 0.32)',
    nodeActiveGlow: 'rgba(154, 52, 18, 0.28)',
    landmarkPrimary: '#A87049',
    landmarkSecondary: '#865232',
    landmarkAccent: '#DC2626',
    chapterTints: [
      'rgba(234, 88, 12, 0.12)',
      'rgba(217, 119, 6, 0.13)',
      'rgba(180, 83, 9, 0.12)',
      'rgba(190, 18, 60, 0.10)',
      'rgba(245, 158, 11, 0.14)',
      'rgba(154, 52, 18, 0.11)',
      'rgba(161, 98, 7, 0.12)',
      'rgba(185, 28, 28, 0.10)',
    ],
    bannerBg: 'rgba(255, 247, 237, 0.93)',
    bannerBorder: '#FDBA74',
    bannerInk: '#7C2D12',
    biomePanoramas: [
      {
        imagePath: './art/maps/history-1.webp',
        zoneTitle: '虎门海港蒸汽钟楼',
        zoneSubtitle: '潮声港湾、蒸汽钟塔与近代启航地',
      },
      {
        imagePath: './art/maps/history-2.webp',
        zoneTitle: '南湖红船雪山灯城',
        zoneSubtitle: '烟雨画舫、雪峰长路与星火灯城',
      },
      {
        imagePath: './art/maps/history-3.webp',
        zoneTitle: '运河古镇灯影画桥',
        zoneSubtitle: '石拱古桥、运河长卷与万家灯影',
      },
    ],
    landmarkImage: './art/maps/landmark-history.webp',
    bossCastleImage: './art/maps/landmark-boss.webp',
    shrineImage: './art/maps/landmark-shrine.webp',
  },
  physics: {
    subject: 'physics',
    shortLabel: '物理',
    icon: 'subj-physics',
    realmName: '蓝星机关工坊',
    realmTagline: '精密齿轮、天文穹顶与璀璨星轨实验场',
    accent: '#1E40AF',
    accentDeep: '#1E3A8A',
    accentSoft: '#EFF6FF',
    accentBorder: '#BFDBFE',
    skyTop: '#E2ECFF',
    skyMid: '#EEF4FF',
    skyBottom: '#D6E4FF',
    skyGradient: 'linear-gradient(180deg, #DDE9FF 0%, #EFF5FF 52%, #CEDFFE 100%)',
    farHillColor: '#BCCFF8',
    midHillColor: '#9AB8F1',
    nearHillColor: '#7C9FE8',
    riverColor: '#3B82F6',
    riverHighlight: '#DBEAFE',
    pathBaseStroke: '#C1D1EE',
    pathBaseEdge: '#9CB2DC',
    pathLitStart: '#2563EB',
    pathLitEnd: '#06B6D4',
    pathGlow: 'rgba(37, 99, 235, 0.34)',
    nodeActiveGlow: 'rgba(30, 64, 175, 0.28)',
    landmarkPrimary: '#4F6DB5',
    landmarkSecondary: '#354F91',
    landmarkAccent: '#0EA5E9',
    chapterTints: [
      'rgba(37, 99, 235, 0.13)',
      'rgba(14, 165, 233, 0.13)',
      'rgba(6, 182, 212, 0.13)',
      'rgba(79, 70, 229, 0.12)',
      'rgba(59, 130, 246, 0.14)',
      'rgba(13, 148, 136, 0.12)',
    ],
    bannerBg: 'rgba(239, 246, 255, 0.93)',
    bannerBorder: '#93C5FD',
    bannerInk: '#1E3A8A',
    biomePanoramas: [
      {
        imagePath: './art/maps/physics-1.webp',
        zoneTitle: '风车音律冰雪温泉',
        zoneSubtitle: '律动风车、声波铃廊与物态温泉谷',
      },
      {
        imagePath: './art/maps/physics-2.webp',
        zoneTitle: '彩虹灯塔星空天文台',
        zoneSubtitle: '折射虹桥、光学灯塔与穹顶星台',
      },
      {
        imagePath: './art/maps/physics-3.webp',
        zoneTitle: '极光浮空星钟工坊',
        zoneSubtitle: '极光天幕、精密齿轮与浮空星钟',
      },
    ],
    landmarkImage: './art/maps/landmark-physics.webp',
    bossCastleImage: './art/maps/landmark-boss.webp',
    shrineImage: './art/maps/landmark-shrine.webp',
  },
  english: {
    subject: 'english',
    shortLabel: '英语',
    icon: 'subj-english',
    realmName: '星语热气球小镇',
    realmTagline: '彩虹天际、尖顶钟楼与乘风起航的热气球',
    accent: '#7C3AED',
    accentDeep: '#5B21B6',
    accentSoft: '#F5F3FF',
    accentBorder: '#DDD6FE',
    skyTop: '#EFE8FF',
    skyMid: '#FAF5FF',
    skyBottom: '#E7DBFE',
    skyGradient: 'linear-gradient(180deg, #ECE4FF 0%, #FBF6FF 52%, #E1D4FD 100%)',
    farHillColor: '#D6C4FA',
    midHillColor: '#C1A7F5',
    nearHillColor: '#AB8AEF',
    riverColor: '#A78BFA',
    riverHighlight: '#EDE9FE',
    pathBaseStroke: '#D2C5EA',
    pathBaseEdge: '#B4A1D7',
    pathLitStart: '#8B5CF6',
    pathLitEnd: '#EC4899',
    pathGlow: 'rgba(139, 92, 246, 0.34)',
    nodeActiveGlow: 'rgba(124, 58, 237, 0.28)',
    landmarkPrimary: '#7E5BC2',
    landmarkSecondary: '#5F3FA1',
    landmarkAccent: '#F472B6',
    chapterTints: [
      'rgba(139, 92, 246, 0.13)',
      'rgba(236, 72, 153, 0.11)',
      'rgba(168, 85, 247, 0.13)',
      'rgba(99, 102, 241, 0.12)',
      'rgba(192, 132, 252, 0.14)',
    ],
    bannerBg: 'rgba(245, 243, 255, 0.93)',
    bannerBorder: '#C4B5FD',
    bannerInk: '#5B21B6',
    biomePanoramas: [
      {
        imagePath: './art/maps/english-1.webp',
        zoneTitle: '英伦童话星语小镇',
        zoneSubtitle: '尖顶钟楼、热气球天际与英伦书街',
      },
      {
        imagePath: './art/maps/english-2.webp',
        zoneTitle: '海滨摩天轮甜品集市',
        zoneSubtitle: '星光摩天轮、海风木栈道与甜品集市',
      },
    ],
    landmarkImage: './art/maps/landmark-english.webp',
    bossCastleImage: './art/maps/landmark-boss.webp',
    shrineImage: './art/maps/landmark-shrine.webp',
  },
  chinese: {
    subject: 'chinese',
    shortLabel: '语文',
    icon: 'subj-chinese',
    realmName: '墨韵丹青诗亭',
    realmTagline: '青绿远山、修竹摇影与飞檐流韵诗亭',
    accent: '#D97706',
    accentDeep: '#92400E',
    accentSoft: '#FFFBEB',
    accentBorder: '#FDE68A',
    skyTop: '#F7F3E3',
    skyMid: '#FCF9EE',
    skyBottom: '#E6EFE4',
    skyGradient: 'linear-gradient(180deg, #F6F0DC 0%, #FBF8ED 50%, #DDEAE0 100%)',
    farHillColor: '#BCD7C6',
    midHillColor: '#9AC3AE',
    nearHillColor: '#7EB09A',
    riverColor: '#34D399',
    riverHighlight: '#ECFDF5',
    pathBaseStroke: '#D5D4C1',
    pathBaseEdge: '#B6B49D',
    pathLitStart: '#D97706',
    pathLitEnd: '#0D9488',
    pathGlow: 'rgba(217, 119, 6, 0.32)',
    nodeActiveGlow: 'rgba(217, 119, 6, 0.28)',
    landmarkPrimary: '#5B8A76',
    landmarkSecondary: '#3E6B58',
    landmarkAccent: '#D97706',
    chapterTints: [
      'rgba(217, 119, 6, 0.12)',
      'rgba(16, 185, 129, 0.12)',
      'rgba(245, 158, 11, 0.13)',
      'rgba(20, 184, 166, 0.12)',
      'rgba(234, 88, 12, 0.11)',
    ],
    bannerBg: 'rgba(255, 251, 235, 0.93)',
    bannerBorder: '#FCD34D',
    bannerInk: '#92400E',
    biomePanoramas: [
      {
        imagePath: './art/maps/chinese-1.webp',
        zoneTitle: '江南烟雨墨亭',
        zoneSubtitle: '青绿画桥、孤舟灯影与水墨诗亭',
      },
      {
        imagePath: './art/maps/chinese-2.webp',
        zoneTitle: '大漠丝路昆虫花园',
        zoneSubtitle: '金沙丝路、萤火草木与田野观察园',
      },
      {
        imagePath: './art/maps/chinese-3.webp',
        zoneTitle: '竹林红灯书院',
        zoneSubtitle: '修竹青径、朱灯飞檐与朗朗书声',
      },
    ],
    landmarkImage: './art/maps/landmark-chinese.webp',
    bossCastleImage: './art/maps/landmark-boss.webp',
    shrineImage: './art/maps/landmark-shrine.webp',
  },
  math: {
    subject: 'math',
    shortLabel: '数学',
    icon: 'subj-math',
    realmName: '几何星海城堡',
    realmTagline: '水晶棱柱、黄金星环与尖塔星海城堡',
    accent: '#1D4ED8',
    accentDeep: '#1E3A8A',
    accentSoft: '#EEF2FF',
    accentBorder: '#C7D2FE',
    skyTop: '#E4EAFF',
    skyMid: '#F1F4FF',
    skyBottom: '#DAE3FE',
    skyGradient: 'linear-gradient(180deg, #DFE7FF 0%, #F2F5FF 52%, #D4DFFE 100%)',
    farHillColor: '#C2CEFA',
    midHillColor: '#A1B4F5',
    nearHillColor: '#849CEB',
    riverColor: '#6366F1',
    riverHighlight: '#E0E7FF',
    pathBaseStroke: '#C5CEEC',
    pathBaseEdge: '#A1AFDB',
    pathLitStart: '#2563EB',
    pathLitEnd: '#7C3AED',
    pathGlow: 'rgba(79, 70, 229, 0.34)',
    nodeActiveGlow: 'rgba(29, 78, 216, 0.28)',
    landmarkPrimary: '#5A6DC4',
    landmarkSecondary: '#3E4EA3',
    landmarkAccent: '#F59E0B',
    chapterTints: [
      'rgba(37, 99, 235, 0.13)',
      'rgba(79, 70, 229, 0.13)',
      'rgba(99, 102, 241, 0.13)',
      'rgba(124, 58, 237, 0.12)',
      'rgba(29, 78, 216, 0.13)',
    ],
    bannerBg: 'rgba(238, 242, 255, 0.93)',
    bannerBorder: '#A5B4FC',
    bannerInk: '#1E3A8A',
    biomePanoramas: [
      {
        imagePath: './art/maps/math-1.webp',
        zoneTitle: '几何浮空水晶岛',
        zoneSubtitle: '浮空虹桥、多面棱晶与几何奇境',
      },
      {
        imagePath: './art/maps/math-2.webp',
        zoneTitle: '星河幂次魔法塔',
        zoneSubtitle: '璀璨星轨、黄金螺旋与幂次高塔',
      },
      {
        imagePath: './art/maps/math-3.webp',
        zoneTitle: '翡翠迷宫折纸云桥',
        zoneSubtitle: '翡翠庭园、对称折纸与云端数桥',
      },
    ],
    landmarkImage: './art/maps/landmark-math.webp',
    bossCastleImage: './art/maps/landmark-boss.webp',
    shrineImage: './art/maps/landmark-shrine.webp',
  },
};

export const ORDERED_SUBJECT_THEMES: readonly FairytaleMapTheme[] = [
  FAIRYTALE_MAP_THEMES.bio,
  FAIRYTALE_MAP_THEMES.geo,
  FAIRYTALE_MAP_THEMES.history,
  FAIRYTALE_MAP_THEMES.physics,
  FAIRYTALE_MAP_THEMES.english,
  FAIRYTALE_MAP_THEMES.chinese,
  FAIRYTALE_MAP_THEMES.math,
];

export function getFairytaleMapTheme(subject: QuestSubjectTab): FairytaleMapTheme {
  return FAIRYTALE_MAP_THEMES[subject];
}

export function getBiomeForChapter(
  theme: FairytaleMapTheme,
  chapterIndex: number,
  totalChapters: number
): { biome: BiomePanorama; biomeIndex: number } {
  const count = theme.biomePanoramas.length;
  if (count <= 1) {
    return { biome: theme.biomePanoramas[0]!, biomeIndex: 0 };
  }
  const safeTotal = Math.max(1, totalChapters);
  const safeIdx = Math.max(0, chapterIndex);
  const biomeIndex = Math.min(count - 1, Math.floor((safeIdx * count) / safeTotal));
  return {
    biome: theme.biomePanoramas[biomeIndex] ?? theme.biomePanoramas[0]!,
    biomeIndex,
  };
}
