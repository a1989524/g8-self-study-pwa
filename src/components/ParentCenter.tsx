import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Gift,
  KeyRound,
  Layers,
  Pin,
  Plus,
  Settings,
  Shield,
  SlidersHorizontal,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppStateV1,
  ChoiceQuestion,
  DrillQuestion,
  FillQuestion,
  MathFormulaTip,
  PlayTimeEarnRatio,
  QuestSubjectTab,
  SubjectTier,
  WishRewardItem,
} from '../core/types';
import {
  formatCorrectAnswerText,
  formatStudentWrongChoice,
} from '../core/mistakeBook';
import { DEFAULT_PARENT_PIN, verifyParentPin } from '../core/storage';
import {
  ensureTodayTimeBank,
  formatCountdownMmSs,
  grantBonusPlayMinutes,
  normalizePlayTimeRatio,
} from '../core/timeBank';
import { getSubjectTier, TIER_META } from '../core/tierEngine';
import {
  ALL_EXTENDED_KNOWLEDGE_POINTS,
  ALL_QUESTIONS,
  OCCLUSION_BY_DIAGRAM_ID,
  QUESTION_BY_ID,
} from '../data/catalog';
import { OCCLUSION_SVGS } from '../data/diagrams';
import { ALL_LEVEL_NODES, LEVEL_BY_ID } from '../data/levelMap';
import { MATH_FORMULA_TIPS } from '../data/microLessonsExtra';
import { KnowledgeHub } from './KnowledgeHub';
import { MathText } from './MathText';
import { ReceiptView } from './ReceiptView';
import { SettingsBackup, type BackupMetaSnapshot } from './SettingsBackup';
import { rollbackV6ToV5Snapshot } from '../core/v6HouseMigration';
import { resolveV6HouseEnabled, writeV6HouseEnabled } from './StarHouse';
import { AppIcon } from './AppIcon';

export type ParentSubTab = 'receipt' | 'wishes' | 'knowledge' | 'settings';

export interface ParentCenterProps {
  state: AppStateV1;
  dateKey: string;
  initialSubTab?: ParentSubTab;
  onSubTabChange?: (tab: ParentSubTab) => void;
  onUpdateSettings: (patch: Partial<AppStateV1['settings']>) => void;
  onRestoreState: (next: AppStateV1) => void;
  onApproveWishRequest: (requestId: string) => void;
  onRejectWishRequest: (requestId: string) => void;
  onAddWish: (item: WishRewardItem) => void;
  onDeleteWish: (wishId: string) => void;
  onUseShield: () => void;
  onToggleMathHelp: (questionId: string) => void;
  onResolveMistake?: (questionId: string) => void;
  onRecordBackup?: (meta: BackupMetaSnapshot) => void;
  onOpenMistakeBook?: () => void;
  onChangeSubjectTier?: (subject: QuestSubjectTab, tier: SubjectTier) => void;
  onGrantBonusPlayMinutes?: (mins: number) => void;
  onChangeParentPin: (newPin: string) => void;
  onDismissPinResetAlert?: () => void;
  onStartPractice: (opts: { title: string; paperTip: string; queue: DrillQuestion[] }) => void;
  practiceNotice?: string | null;
  parentNotice?: string | null;
  onExit: () => void;
}

const DAILY_TARGET_OPTIONS = [3, 6, 9] as const;
const CABIN_GATE_OPTIONS: ReadonlyArray<{ value: 0 | 3 | 6; label: string }> = [
  { value: 0, label: '全天可逛（默认）' },
  { value: 3, label: '满 3 关解锁' },
  { value: 6, label: '满 6 关解锁' },
];
const CABIN_SOFT_LIMIT_OPTIONS: ReadonlyArray<{ value: 0 | 10 | 15 | 20; label: string }> = [
  { value: 0, label: '不限' },
  { value: 10, label: '10 分钟' },
  { value: 15, label: '15 分钟' },
  { value: 20, label: '20 分钟' },
];
const PLAY_TIME_RATIO_OPTIONS: ReadonlyArray<{ value: PlayTimeEarnRatio; label: string }> = [
  { value: 3, label: '3 分钟换 1 分钟' },
  { value: 5, label: '5 分钟换 1 分钟（默认推荐）' },
  { value: 8, label: '8 分钟换 1 分钟' },
  { value: 0, label: '不限时' },
];
const MIN_DWELL_OPTIONS: ReadonlyArray<{ value: 0 | 10 | 15 | 20 | 30; label: string }> = [
  { value: 0, label: '关闭（仅陪学/调试）' },
  { value: 10, label: '10 秒' },
  { value: 15, label: '15 秒（默认推荐）' },
  { value: 20, label: '20 秒' },
  { value: 30, label: '30 秒' },
];
const SUBJECT_TIER_ROWS: ReadonlyArray<{
  key: QuestSubjectTab;
  label: string;
  defaultNote: string;
}> = [
  { key: 'physics', label: '八上物理', defaultNote: '零基础默认 L1 护航' },
  { key: 'math', label: '八上数学', defaultNote: '默认 L2 课标巩固' },
  { key: 'english', label: '八上英语', defaultNote: '默认 L2 课标巩固' },
  { key: 'chinese', label: '八上语文', defaultNote: '默认 L2 课标巩固' },
  { key: 'bio', label: '八上生物', defaultNote: '默认 L2 课标巩固' },
  { key: 'geo', label: '八上地理', defaultNote: '默认 L2 课标巩固' },
  { key: 'history', label: '八上历史', defaultNote: '默认 L2 课标巩固' },
];
const TIER_CHOICES: ReadonlyArray<{ value: SubjectTier; label: string }> = [
  { value: 'L1', label: 'L1 零基础' },
  { value: 'L2', label: 'L2 课标巩固' },
  { value: 'L3', label: 'L3 期末提优' },
];
const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function getParentMathWalkthroughTip(q: DrillQuestion): MathFormulaTip {
  const tagLower = q.tag.toLowerCase();
  const exactTagTip = MATH_FORMULA_TIPS.find((tip) =>
    tip.matchTags.some((kw) => tagLower.includes(kw.toLowerCase()))
  );
  if (exactTagTip) return exactTagTip;

  const combinedLower = `${q.chapter} ${q.section ?? ''} ${q.prompt}`.toLowerCase();
  const fuzzyTip = MATH_FORMULA_TIPS.find((tip) =>
    tip.matchTags.some((kw) => combinedLower.includes(kw.toLowerCase()))
  );
  return fuzzyTip ?? MATH_FORMULA_TIPS[0]!;
}

function getQuestionPaperBadge(q: DrillQuestion): string {
  if (q.kind === 'math_mc' || q.kind === 'math_fill') {
    const mq = q as ChoiceQuestion | FillQuestion;
    if (mq.paperCode && mq.qNo !== undefined) {
      return `${mq.paperCode} · Q${mq.qNo}`;
    }
  }
  return q.id;
}

function formatPinResetTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export const ParentCenter: React.FC<ParentCenterProps> = ({
  state,
  dateKey,
  initialSubTab = 'receipt',
  onSubTabChange,
  onUpdateSettings,
  onRestoreState,
  onApproveWishRequest,
  onRejectWishRequest,
  onAddWish,
  onDeleteWish,
  onUseShield,
  onToggleMathHelp,
  onResolveMistake,
  onRecordBackup,
  onOpenMistakeBook,
  onChangeSubjectTier,
  onGrantBonusPlayMinutes,
  onChangeParentPin,
  onDismissPinResetAlert,
  onStartPractice,
  practiceNotice,
  parentNotice,
  onExit,
}) => {
  const [subTab, setSubTab] = useState<ParentSubTab>(initialSubTab);
  const [v6HouseEnabled, setV6HouseEnabled] = useState<boolean>(() => resolveV6HouseEnabled());

  // New wish form state
  const [newTitle, setNewTitle] = useState('');
  const [newStars, setNewStars] = useState(2);
  const [newCoins, setNewCoins] = useState(0);
  const [newNote, setNewNote] = useState('');

  // Change PIN form state
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinMsg, setPinMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const switchSubTab = (next: ParentSubTab) => {
    setSubTab(next);
    onSubTabChange?.(next);
  };

  const todayClearedIds = state.dailyLevelsCleared?.[dateKey] ?? [];
  const dailyTarget = Math.max(1, state.settings.dailyLevelTarget ?? 6);
  const rawCabinGate = state.settings.cabinUnlockAfterLevels;
  const cabinGate: 0 | 3 | 6 = rawCabinGate === 3 || rawCabinGate === 6 ? rawCabinGate : 0;
  const rawSoftLimit = state.settings.cabinDailySoftLimitMins;
  const cabinSoftLimit: 0 | 10 | 15 | 20 =
    rawSoftLimit === 10 || rawSoftLimit === 15 || rawSoftLimit === 20 ? rawSoftLimit : 0;
  const rawMinDwell = state.settings.minPageDwellSec;
  const minPageDwellSec: 0 | 10 | 15 | 20 | 30 =
    rawMinDwell === 0 ||
    rawMinDwell === 10 ||
    rawMinDwell === 15 ||
    rawMinDwell === 20 ||
    rawMinDwell === 30
      ? rawMinDwell
      : 15;
  const todayCabinMins = Math.max(0, Math.floor(state.dailyCabinMinutes?.[dateKey] ?? 0));
  const playTimeRatio: PlayTimeEarnRatio = normalizePlayTimeRatio(
    state.settings.playTimeEarnRatio
  );
  const todayTimeBank = ensureTodayTimeBank(state.playTimeBank, dateKey);

  const handleGrantBonus5Mins = () => {
    if (onGrantBonusPlayMinutes) {
      onGrantBonusPlayMinutes(5);
      return;
    }
    onRestoreState({
      ...state,
      updatedAt: new Date().toISOString(),
      playTimeBank: grantBonusPlayMinutes(state.playTimeBank, 5, dateKey),
    });
  };

  const handleChangeTier = (subject: QuestSubjectTab, tier: SubjectTier) => {
    if (onChangeSubjectTier) {
      onChangeSubjectTier(subject, tier);
      return;
    }
    onRestoreState({
      ...state,
      updatedAt: new Date().toISOString(),
      subjectTier: {
        ...(state.subjectTier ?? {}),
        [subject]: tier,
      },
    });
  };
  const totalClearedLevels = useMemo(
    () =>
      ALL_LEVEL_NODES.filter(
        (lvl) => (state.levelProgress?.[lvl.id]?.completedCount ?? 0) > 0
      ).length,
    [state.levelProgress]
  );

  const mathHelpItems = useMemo(() => {
    return (state.mathHelpIds ?? []).map((id) => ({
      id,
      question: QUESTION_BY_ID[id],
    }));
  }, [state.mathHelpIds]);

  const pendingRequests = useMemo(
    () => (state.wishRequests ?? []).filter((r) => r.status === 'pending'),
    [state.wishRequests]
  );

  const processedRequests = useMemo(
    () => (state.wishRequests ?? []).filter((r) => r.status !== 'pending').slice(0, 8),
    [state.wishRequests]
  );

  const handleCreateWish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddWish({
      id: `wish-${Date.now()}`,
      title: newTitle.trim(),
      costStars: Math.max(0, Math.floor(newStars)),
      costCoins: Math.max(0, Math.floor(newCoins)),
      note: newNote.trim() || '家长自定义心愿奖励',
    });
    setNewTitle('');
    setNewNote('');
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyParentPin(oldPin, state.parentPinHash)) {
      setPinMsg({
        ok: false,
        text: '当前密码校验未通过，请核对已设置的 4 位家长密码。',
      });
      return;
    }
    if (!/^\d{4}$/.test(newPin)) {
      setPinMsg({ ok: false, text: '新密码必须是 4 位纯数字（0–9）。' });
      return;
    }
    if (newPin !== confirmPin) {
      setPinMsg({ ok: false, text: '两次输入的新密码不一致，请核对后再提交。' });
      return;
    }
    onChangeParentPin(newPin);
    setOldPin('');
    setNewPin('');
    setConfirmPin('');
    setPinMsg({ ok: true, text: '4 位家长密码已更新（仅保存加盐哈希，不存明文）。' });
  };

  return (
    <div className="parent-center" data-testid="parent-center">
      {/* Header */}
      <header className="parent-header">
        <div className="parent-header-left">
          <div className="parent-title-row">
            <Shield size={21} color="#0f766e" />
            <h1 className="parent-title">家长验收与管控中心</h1>
          </div>
          <p className="parent-sub">
            晚间验收回执 · 数学红标签抽查 · 心愿核销 · 自由跳关与本地备份
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          data-testid="btn-exit-parent-center"
          onClick={onExit}
        >
          <ArrowLeft size={18} /> 返回闯关地图
        </button>
      </header>

      {/* Audit Alert Bar when PIN was reset via forgot-PIN flow */}
      {state.parentPinResetAt && (
        <div
          className="parent-pin-reset-alert"
          role="alert"
          data-testid="parent-pin-reset-alert"
        >
          <div
            className="parent-pin-reset-alert-text"
            style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}
          >
            <AppIcon name="warn" size={18} />
            <span>
              提示：家长密码曾于 <strong>{formatPinResetTime(state.parentPinResetAt)}</strong>{' '}
              被重置为默认码，请及时修改为新密码。
            </span>
          </div>
          <div className="parent-pin-reset-alert-actions">
            {subTab !== 'settings' && (
              <button
                type="button"
                className="btn btn-amber"
                onClick={() => switchSubTab('settings')}
              >
                去改密码
              </button>
            )}
            {onDismissPinResetAlert && (
              <button
                type="button"
                className="btn btn-ghost"
                data-testid="btn-dismiss-pin-reset-alert"
                onClick={onDismissPinResetAlert}
              >
                知道了，清除提醒
              </button>
            )}
          </div>
        </div>
      )}

      {/* 4 Clean Sub-Tabs */}
      <nav className="parent-tabs" aria-label="家长中心子页">
        <button
          type="button"
          className={`nav-tab ${subTab === 'receipt' ? 'active' : ''}`}
          data-testid="parent-tab-receipt"
          onClick={() => switchSubTab('receipt')}
        >
          <ClipboardCheck size={18} />
          <span>今日验收回执</span>
          {mathHelpItems.length > 0 && (
            <span className="parent-tab-dot">{mathHelpItems.length}</span>
          )}
        </button>

        <button
          type="button"
          className={`nav-tab ${subTab === 'wishes' ? 'active' : ''}`}
          data-testid="parent-tab-wishes"
          onClick={() => switchSubTab('wishes')}
        >
          <Gift size={18} />
          <span>心愿核销与排班</span>
          {pendingRequests.length > 0 && (
            <span className="parent-tab-dot amber">{pendingRequests.length}</span>
          )}
        </button>

        <button
          type="button"
          className={`nav-tab ${subTab === 'knowledge' ? 'active' : ''}`}
          data-testid="parent-tab-knowledge"
          onClick={() => switchSubTab('knowledge')}
        >
          <BookOpen size={18} />
          <span>全库速查字典</span>
        </button>

        <button
          type="button"
          className={`nav-tab ${subTab === 'settings' ? 'active' : ''}`}
          data-testid="parent-tab-settings"
          onClick={() => switchSubTab('settings')}
        >
          <Settings size={18} />
          <span>备份与 iPad 管控</span>
        </button>
      </nav>

      {/* Tab 1: Daily Receipt + Micro-level summary + Math Red-Flag Checklist */}
      {subTab === 'receipt' && (
        <div className="parent-section-stack">
          {/* Today's Micro-level Summary */}
          <section className="card">
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Star size={20} color="#d97706" fill="#f59e0b" /> 今日微关战报摘要（{dateKey}）
            </h3>
            <div className="parent-stat-strip">
              <div className="parent-stat-tile">
                <div className="parent-stat-lbl">今日通关微关</div>
                <div className="parent-stat-val">
                  {todayClearedIds.length} / {dailyTarget} 关
                </div>
              </div>
              <div className="parent-stat-tile">
                <div className="parent-stat-lbl">全图累计通关</div>
                <div className="parent-stat-val">
                  {totalClearedLevels} / {ALL_LEVEL_NODES.length} 关
                </div>
              </div>
              <div className="parent-stat-tile">
                <div className="parent-stat-lbl">当前能量钱包</div>
                <div
                  className="parent-stat-val"
                  style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <AppIcon name="coin" size={18} /> {state.wallet.coins}
                  </span>
                  <span>·</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <AppIcon name="star" size={18} /> {state.wallet.goldStars}
                  </span>
                </div>
              </div>
            </div>

            {todayClearedIds.length > 0 ? (
              <div className="parent-today-levels">
                {todayClearedIds.map((lvlId) => {
                  const node = LEVEL_BY_ID[lvlId];
                  const prog = state.levelProgress?.[lvlId];
                  const isRevengeChip = !node && lvlId.startsWith('revenge-');
                  const label = node ? node.title : isRevengeChip ? '顺路复仇星点' : lvlId;
                  return (
                    <span
                      key={lvlId}
                      className="parent-level-chip"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                    >
                      {isRevengeChip && <AppIcon name="lightning" size={14} />}
                      <span>{label}</span>
                      {prog && prog.stars > 0 && (
                        <span
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}
                          aria-label={`${prog.stars} 星`}
                        >
                          {Array.from({ length: prog.stars }).map((_, idx) => (
                            <AppIcon key={idx} name="star" size={13} />
                          ))}
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            ) : (
              <p style={{ margin: '10px 0 0', color: 'var(--ink-sub)', fontSize: '0.9em' }}>
                今日暂未完成微关记录。每完成 1 关后，这里和下方回执校验码都会实时汇总。
              </p>
            )}
          </section>

          {/* Math Red-Flag Evening Walkthrough Checklist (PIN-unlocked: full answer + 3-min parent script) */}
          <section
            className="card parent-math-help-card"
            data-testid="parent-math-help-list"
          >
            <div className="star-section-head">
              <h3 className="star-section-title" style={{ color: '#991b1b' }}>
                <Pin size={19} color="#dc2626" /> 数学「<AppIcon name="pin" size={16} /> 红标签晚间抽查」讲题卡（{mathHelpItems.length} 题）
              </h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span className="star-section-meta">已通过家长密码锁：含错选快照、绿标答案与 3 分钟讲题话术</span>
                {onOpenMistakeBook && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    data-testid="btn-parent-open-mistake-book"
                    onClick={onOpenMistakeBook}
                    style={{ minHeight: 38, padding: '4px 12px', fontSize: '0.84em' }}
                  >
                    <BookOpen size={15} /> 打开全科错题本
                  </button>
                )}
              </div>
            </div>

            {mathHelpItems.length === 0 ? (
              <p style={{ margin: '6px 0 0', color: 'var(--ink-sub)', fontSize: '0.92em' }}>
                当前没有贴红标签的数学卡壳题，今晚抽查 2 道已做对题目的草稿过程即可。
              </p>
            ) : (
              <div className="math-help-list">
                {mathHelpItems.map(({ id, question }) => {
                  const mistakeRec = state.mistakeBook?.[id];
                  const studentWrongText =
                    question && mistakeRec?.lastWrong
                      ? formatStudentWrongChoice(question, mistakeRec.lastWrong)
                      : '贴红标签跳过（暂无详细错选快照）';
                  const correctAnsText = question ? formatCorrectAnswerText(question) : '';
                  const tip = question ? getParentMathWalkthroughTip(question) : null;
                  const figUrl =
                    question && (question.kind === 'math_mc' || question.kind === 'math_fill')
                      ? (question as ChoiceQuestion | FillQuestion).figUrl
                      : undefined;
                  const mcOptions =
                    question && question.kind === 'math_mc'
                      ? (question as ChoiceQuestion).options
                      : undefined;

                  return (
                    <div
                      key={id}
                      className="math-help-item"
                      data-testid={`math-help-card-${id}`}
                      style={{
                        flexDirection: 'column',
                        alignItems: 'stretch',
                        gap: 12,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'flex-start',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <div className="math-help-badges">
                          <span className="badge badge-due">
                            {question ? getQuestionPaperBadge(question) : id}
                          </span>
                          {question?.tag && (
                            <span className="badge badge-section">{question.tag}</span>
                          )}
                          {mistakeRec && mistakeRec.wrongCount > 0 && (
                            <span className="badge badge-bonus">
                              累计卡壳 {mistakeRec.wrongCount} 次
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary"
                          data-testid={`btn-resolve-math-help-${id}`}
                          onClick={() => {
                            onToggleMathHelp(id);
                            onResolveMistake?.(id);
                          }}
                        >
                          <Check size={17} /> 已讲完移除
                        </button>
                      </div>

                      <div className="math-help-body">
                        <div className="math-help-prompt">
                          {question ? (
                            <MathText text={question.prompt} />
                          ) : (
                            <span>题号：{id}</span>
                          )}
                        </div>

                        {figUrl && (
                          <img
                            src={figUrl}
                            alt="数学红标签题图"
                            className="math-fig-img"
                            data-testid={`math-help-fig-${id}`}
                            style={{ marginTop: 8, maxHeight: 220 }}
                          />
                        )}

                        {mcOptions && mcOptions.length > 0 && (
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                              gap: 6,
                              marginTop: 8,
                              fontSize: '0.9em',
                            }}
                          >
                            {mcOptions.map((opt, idx) => (
                              <div
                                key={idx}
                                style={{
                                  padding: '6px 10px',
                                  borderRadius: 8,
                                  background: '#f8fafc',
                                  border: '1px solid #e2e8f0',
                                }}
                              >
                                <strong>{OPTION_LETTERS[idx] ?? idx + 1}．</strong>
                                <MathText text={opt} />
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Student's last wrong snapshot + Parent-only green canonical answer */}
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                            gap: 10,
                            marginTop: 10,
                          }}
                        >
                          <div
                            data-testid={`math-help-wrong-${id}`}
                            style={{
                              padding: '10px 12px',
                              borderRadius: 10,
                              background: '#fef2f2',
                              border: '1.5px solid #fecaca',
                              color: '#991b1b',
                              fontSize: '0.9em',
                            }}
                          >
                            <div style={{ fontWeight: 800, marginBottom: 4 }}>
                              孩子上次作答记录
                            </div>
                            <div>{studentWrongText}</div>
                          </div>

                          {correctAnsText && (
                            <div
                              data-testid={`math-help-answer-${id}`}
                              style={{
                                padding: '10px 12px',
                                borderRadius: 10,
                                background: '#ecfdf5',
                                border: '1.5px solid #6ee7b7',
                                color: '#065f46',
                                fontSize: '0.9em',
                              }}
                            >
                              <div
                                style={{
                                  fontWeight: 800,
                                  marginBottom: 4,
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 5,
                                }}
                              >
                                <CheckCircle2 size={15} color="#059669" />
                                <span>绿标正确答案（家长核对）</span>
                              </div>
                              <div style={{ fontWeight: 700 }}>
                                <MathText text={correctAnsText} />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Parent 3-minute walkthrough script card */}
                        {tip && (
                          <div
                            data-testid={`math-help-script-${id}`}
                            style={{
                              marginTop: 10,
                              padding: '12px 14px',
                              borderRadius: 12,
                              background: '#eff6ff',
                              border: '1.5px solid #bfdbfe',
                              color: '#1e3a8a',
                              fontSize: '0.88em',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 6,
                              lineHeight: 1.55,
                            }}
                          >
                            <div
                              style={{
                                fontWeight: 800,
                                color: '#1d4ed8',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                              }}
                            >
                              <AppIcon name="bulb" size={16} />
                              <span>家长 3 分钟讲题话术卡 · {tip.title}</span>
                            </div>
                            <div>
                              <strong>第 1 分钟（问卡点）：</strong>
                              先让孩子指着草稿纸说第一步思路，再给方向：<MathText text={tip.firstStepHint} />
                            </div>
                            <div>
                              <strong>第 2 分钟（公式 + 极简母题类比）：</strong>
                              <MathText text={tip.coreFormula} /> ｜ 例：<MathText text={tip.toyExample} />
                            </div>
                            <div>
                              <strong>第 3 分钟（防再错口诀）：</strong>
                              让孩子口头复述避坑点：<MathText text={tip.avoidTrap} />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Reused tamper-evident Daily Receipt + 15-min Audit Script */}
          <ReceiptView state={state} dateKey={dateKey} />
        </div>
      )}

      {/* Tab 2: Wish Approval + Schedule Settings + Wishlist Management */}
      {subTab === 'wishes' && (
        <div className="parent-section-stack">
          {parentNotice && (
            <div className="feedback-banner info" style={{ marginTop: 0 }}>
              {parentNotice}
            </div>
          )}

          {/* Pending Wish Request Queue */}
          <section className="card" data-testid="parent-wish-requests">
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Gift size={20} color="#d97706" /> 待审批心愿申请队列（{pendingRequests.length}）
            </h3>
            {pendingRequests.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--ink-sub)' }}>
                暂无待审批的心愿申请。孩子在「我的星屋」达标并点击申请后，会立刻出现在这里。
              </p>
            ) : (
              <div className="wish-req-list">
                {pendingRequests.map((req) => (
                  <div key={req.id} className="wish-req-card">
                    <div className="wish-req-info">
                      <div className="wish-req-title">{req.wishTitle}</div>
                      <div
                        className="wish-req-meta"
                        style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}
                      >
                        <span>申请日期：{req.dateKey} · 需扣除</span>
                        {req.costStars > 0 && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <AppIcon name="star" size={14} /> {req.costStars} 金星
                          </span>
                        )}
                        {req.costCoins > 0 && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <AppIcon name="coin" size={14} /> {req.costCoins} 能量币
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="wish-req-actions">
                      <button
                        type="button"
                        className="btn btn-primary"
                        data-testid={`btn-approve-wish-${req.id}`}
                        onClick={() => onApproveWishRequest(req.id)}
                      >
                        <Check size={17} /> 批准核销
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        data-testid={`btn-reject-wish-${req.id}`}
                        onClick={() => onRejectWishRequest(req.id)}
                      >
                        <X size={17} /> 驳回
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Study Schedule & Mode Toggles */}
          <section className="card">
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <SlidersHorizontal size={20} color="#0f766e" /> 探险节奏与复习模式设置
            </h3>

            <div className="setting-toggle-list">
              <div className="setting-toggle-row">
                <div>
                  <div className="setting-toggle-title">自由跳关模式（期中 / 期末复习用）</div>
                  <div className="setting-toggle-desc">
                    开启后，所有 7 科全部探险微关与守关 Boss 均可自由点开查漏；关闭后按主线循序解锁。
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(state.settings.freeJumpUnlocked)}
                  className={`btn ${state.settings.freeJumpUnlocked ? 'btn-primary' : 'btn-ghost'}`}
                  data-testid="toggle-free-jump"
                  onClick={() =>
                    onUpdateSettings({ freeJumpUnlocked: !state.settings.freeJumpUnlocked })
                  }
                >
                  {state.settings.freeJumpUnlocked ? (
                    <>
                      <AppIcon name="check" size={16} />
                      <span>已开启 · 自由跳关</span>
                    </>
                  ) : (
                    '已关闭 · 循序解锁'
                  )}
                </button>
              </div>

              <div className="setting-toggle-row">
                <div>
                  <div className="setting-toggle-title">每日轻目标关数（达标点亮今日真懂金星）</div>
                  <div className="setting-toggle-desc">
                    当前设置：每日完成 <strong>{dailyTarget}</strong> 关即可点亮今日真懂金星（每关约 5 分钟）。
                  </div>
                </div>
                <div className="target-choice-group">
                  {DAILY_TARGET_OPTIONS.map((num) => (
                    <button
                      key={num}
                      type="button"
                      data-testid={`daily-target-${num}`}
                      className={`btn ${dailyTarget === num ? 'btn-primary' : 'btn-ghost'}`}
                      onClick={() => onUpdateSettings({ dailyLevelTarget: num })}
                    >
                      {num} 关
                    </button>
                  ))}
                </div>
              </div>

              <div className="setting-toggle-row">
                <div>
                  <div className="setting-toggle-title">星屋装修防分心门槛</div>
                  <div className="setting-toggle-desc">
                    限制每日先通关指定微关数量后再开放星屋换装、商店购买与扭蛋抽取，防止一进门光逛小屋。
                  </div>
                </div>
                <div
                  className="target-choice-group"
                  role="radiogroup"
                  aria-label="星屋装修防分心门槛"
                >
                  {CABIN_GATE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={cabinGate === opt.value}
                      data-testid={`cabin-gate-${opt.value}`}
                      className={`btn ${cabinGate === opt.value ? 'btn-primary' : 'btn-ghost'}`}
                      onClick={() => onUpdateSettings({ cabinUnlockAfterLevels: opt.value })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="setting-toggle-row" data-testid="parent-play-time-bank-row">
                <div>
                  <div
                    className="setting-toggle-title"
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                  >
                    <Clock size={16} color="#0f766e" />
                    <span>
                      星屋时间银行兑换比例（当前剩余{' '}
                      {playTimeRatio === 0
                        ? '不限时'
                        : formatCountdownMmSs(todayTimeBank.remainingPlaySec)}
                      ）
                    </span>
                  </div>
                  <div className="setting-toggle-desc">
                    专注学习换取星屋 / 换装间 / 20 类商城游玩时长；每日首开赠送 2 分钟体验，归零后硬锁并引导回地图继续学习。今日已学赚{' '}
                    <strong>{Math.floor(todayTimeBank.totalEarnedSecToday / 60)}</strong> 分钟，已游玩{' '}
                    <strong>{Math.floor(todayTimeBank.totalSpentSecToday / 60)}</strong> 分钟。
                  </div>
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 8,
                    justifyContent: 'flex-end',
                  }}
                >
                  <div
                    className="target-choice-group"
                    role="radiogroup"
                    aria-label="星屋时间银行兑换比例"
                    data-testid="play-time-ratio-group"
                  >
                    {PLAY_TIME_RATIO_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={playTimeRatio === opt.value}
                        data-testid={`play-time-ratio-${opt.value}`}
                        className={`btn ${playTimeRatio === opt.value ? 'btn-primary' : 'btn-ghost'}`}
                        onClick={() => onUpdateSettings({ playTimeEarnRatio: opt.value })}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn btn-amber"
                    data-testid="btn-parent-grant-play-5m"
                    onClick={handleGrantBonus5Mins}
                  >
                    <Plus size={16} /> 临时加时 +5 分钟
                  </button>
                </div>
              </div>

              <div className="setting-toggle-row">
                <div>
                  <div className="setting-toggle-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={16} color="#0f766e" />
                    <span>星屋每日温和限时提醒（今日已停留 {todayCabinMins} 分钟）</span>
                  </div>
                  <div className="setting-toggle-desc">
                    达到设定时长后仅在星屋弹出温和引导气泡提醒回地图闯关，不强制锁屏踢出。
                  </div>
                </div>
                <div
                  className="target-choice-group"
                  role="radiogroup"
                  aria-label="星屋每日温和限时提醒"
                >
                  {CABIN_SOFT_LIMIT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={cabinSoftLimit === opt.value}
                      data-testid={`cabin-soft-limit-${opt.value}`}
                      className={`btn ${cabinSoftLimit === opt.value ? 'btn-primary' : 'btn-ghost'}`}
                      onClick={() => onUpdateSettings({ cabinDailySoftLimitMins: opt.value })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="setting-toggle-row" data-testid="parent-v6-house-row">
                <div>
                  <div className="setting-toggle-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>V6 四层 3D 全景星屋（当前默认版，可随时切回旧版 V5 或一键恢复 V5 布局快照）</span>
                  </div>
                  <div className="setting-toggle-desc">
                    默认直接开启 V6 四层 3D 实景全景大平层（C-V6-HOUSE）；如需紧急回退，可随时点击下方开关切回旧版 V5 四层八房（或通过 URL `?v6house=0` 强制回退），也可从不可变 V5 快照一键无损恢复旧版布局（保留所有已购物品与存档）。
                  </div>
                </div>
                <div className="target-choice-group">
                  <button
                    type="button"
                    className={`btn ${v6HouseEnabled ? 'btn-primary' : 'btn-ghost'}`}
                    data-testid="btn-parent-toggle-v6-house"
                    onClick={() => {
                      const next = !v6HouseEnabled;
                      writeV6HouseEnabled(next);
                      setV6HouseEnabled(next);
                      onUpdateSettings({});
                    }}
                  >
                    {v6HouseEnabled
                      ? '当前：V6 默认版（点此切回旧版 V5）'
                      : '当前：已回退旧版 V5（点此恢复 V6 默认版）'}
                  </button>
                  {state.starCabin?.legacyPlacementsV5Backup !== undefined && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      data-testid="btn-parent-rollback-v5-snapshot"
                      onClick={() => {
                        if (!state.starCabin) return;
                        writeV6HouseEnabled(false);
                        setV6HouseEnabled(false);
                        onRestoreState({
                          ...state,
                          updatedAt: new Date().toISOString(),
                          starCabin: rollbackV6ToV5Snapshot(state.starCabin),
                        });
                      }}
                    >
                      恢复 V5 布局快照
                    </button>
                  )}
                </div>
              </div>

              <div className="setting-toggle-row">
                <div>
                  <div className="setting-toggle-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={16} color="#b45309" />
                    <span>知识点与做题页防速点翻页时长（当前 {minPageDwellSec === 0 ? '已关闭' : `${minPageDwellSec} 秒`}）</span>
                  </div>
                  <div className="setting-toggle-desc">
                    默认每页知识点和每道题至少停留 15 秒才解锁“下一页 / 下一题”（同局内回看已读页不重复锁），防止快速乱点跳过。
                  </div>
                </div>
                <div
                  className="target-choice-group"
                  role="radiogroup"
                  aria-label="防速点翻页等待时长"
                >
                  {MIN_DWELL_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={minPageDwellSec === opt.value}
                      data-testid={`min-dwell-${opt.value}`}
                      className={`btn ${minPageDwellSec === opt.value ? 'btn-primary' : 'btn-ghost'}`}
                      onClick={() => onUpdateSettings({ minPageDwellSec: opt.value })}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="setting-toggle-row">
                <div>
                  <div className="setting-toggle-title">
                    本周容错盾牌（{state.weeklyShield.weekKey} · 剩余 {state.weeklyShield.remaining} / 1 面）
                  </div>
                  <div className="setting-toggle-desc">
                    仅由家长评估后启用：某天状态不佳差一点达标时，可补点亮 1 颗今日金星，每周一自动补满。
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-amber"
                  data-testid="btn-parent-use-shield"
                  disabled={
                    state.weeklyShield.remaining <= 0 ||
                    Boolean(state.dailyRecords[dateKey]?.goldStarAwarded)
                  }
                  onClick={onUseShield}
                >
                  <Shield size={17} /> 启用本周容错盾
                </button>
              </div>
            </div>
          </section>

          {/* Per-Subject Difficulty Tier Configuration (7 Subjects: L1 / L2 / L3) */}
          <section className="card" data-testid="parent-subject-tiers">
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={20} color="#0f766e" /> 分科基础分层设定（7 科独立档位）
            </h3>
            <p style={{ marginTop: 0, color: 'var(--ink-sub)', fontSize: '0.9em' }}>
              按各科真实基础独立定档：L1 零基础首通宽容 1 次提示拿 3 星，L2/L3 首作低于 60% 自动触发 0 惩罚 L1 加油站。
            </p>
            <div className="setting-toggle-list">
              {SUBJECT_TIER_ROWS.map((row) => {
                const currentTier = getSubjectTier(state, row.key);
                const meta = TIER_META[currentTier];
                return (
                  <div
                    key={row.key}
                    className="setting-toggle-row"
                    data-testid={`parent-tier-row-${row.key}`}
                  >
                    <div>
                      <div className="setting-toggle-title">
                        {row.label}
                        <span
                          className="badge badge-section"
                          style={{ marginLeft: 8, fontSize: '0.78em' }}
                        >
                          {meta.shortLabel}
                        </span>
                      </div>
                      <div className="setting-toggle-desc">
                        {row.defaultNote} · {meta.targetScore}
                      </div>
                    </div>
                    <div
                      className="target-choice-group"
                      role="radiogroup"
                      aria-label={`${row.label}分层档位`}
                    >
                      {TIER_CHOICES.map((choice) => (
                        <button
                          key={choice.value}
                          type="button"
                          role="radio"
                          aria-checked={currentTier === choice.value}
                          data-testid={`parent-tier-${row.key}-${choice.value}`}
                          className={`btn ${currentTier === choice.value ? 'btn-primary' : 'btn-ghost'}`}
                          onClick={() => handleChangeTier(row.key, choice.value)}
                        >
                          {choice.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Wishlist CRUD (migrated from RewardCenter) */}
          <section className="card">
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Gift size={20} color="#0f766e" /> 心愿单管理（孩子端仅可查看进度与申请）
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {state.wishlist.map((w) => (
                <div key={w.id} className="wish-manage-row">
                  <div>
                    <div style={{ fontWeight: 800 }}>{w.title}</div>
                    <div
                      style={{
                        fontSize: '0.86em',
                        color: 'var(--ink-sub)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        flexWrap: 'wrap',
                      }}
                    >
                      <span>需：</span>
                      {w.costStars > 0 && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <AppIcon name="star" size={14} /> {w.costStars} 金星
                        </span>
                      )}
                      {w.costCoins > 0 && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <AppIcon name="coin" size={14} /> {w.costCoins} 能量币
                        </span>
                      )}
                      <span>· {w.note}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    aria-label={`删除 ${w.title}`}
                    onClick={() => onDeleteWish(w.id)}
                  >
                    <Trash2 size={16} /> 删除
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleCreateWish}
              style={{
                marginTop: 16,
                paddingTop: 14,
                borderTop: '1.5px dashed var(--border-soft)',
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: 8 }}>新增心愿项：</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <input
                  type="text"
                  className="text-input"
                  style={{ flex: '2 1 220px', minHeight: 48 }}
                  placeholder="心愿名称（如：周末打排球＋喝奶茶）"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
                <input
                  type="text"
                  className="text-input"
                  style={{ flex: '2 1 180px', minHeight: 48 }}
                  placeholder="备注约定（选填）"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                />
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  金星：
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={newStars}
                    onChange={(e) => setNewStars(Number(e.target.value))}
                    style={{
                      width: 68,
                      minHeight: 48,
                      padding: '4px 8px',
                      borderRadius: 10,
                      border: '1.5px solid #cbd5e1',
                    }}
                  />
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  能量币：
                  <input
                    type="number"
                    min={0}
                    max={500}
                    step={10}
                    value={newCoins}
                    onChange={(e) => setNewCoins(Number(e.target.value))}
                    style={{
                      width: 82,
                      minHeight: 48,
                      padding: '4px 8px',
                      borderRadius: 10,
                      border: '1.5px solid #cbd5e1',
                    }}
                  />
                </label>
                <button type="submit" className="btn btn-primary" disabled={!newTitle.trim()}>
                  <Plus size={16} /> 添加心愿
                </button>
              </div>
            </form>

            {(state.redemptions.length > 0 || processedRequests.length > 0) && (
              <div className="wish-history-box" style={{ marginTop: 16 }}>
                <div className="wish-history-title">近期核销与审批记录</div>
                {state.redemptions.slice(0, 6).map((r) => (
                  <div key={r.id} className="wish-history-row">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <AppIcon name="check" size={14} />
                      <span>
                        {r.dateKey} · <strong>{r.rewardTitle}</strong>
                      </span>
                    </span>
                    <span
                      className="wish-history-cost"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    >
                      {r.costStars > 0 && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <AppIcon name="star" size={14} /> {r.costStars}
                        </span>
                      )}
                      {r.costCoins > 0 && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <AppIcon name="coin" size={14} /> {r.costCoins}
                        </span>
                      )}
                    </span>
                  </div>
                ))}
                {processedRequests
                  .filter((r) => r.status === 'rejected')
                  .slice(0, 4)
                  .map((r) => (
                    <div key={r.id} className="wish-history-row">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <AppIcon name="cross" size={14} />
                        <span>
                          {r.dateKey} · {r.wishTitle}（已驳回）
                        </span>
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 3: Full 7-Subject Reference Dictionary (reuses KnowledgeHub) */}
      {subTab === 'knowledge' && (
        <KnowledgeHub
          knowledgePoints={ALL_EXTENDED_KNOWLEDGE_POINTS}
          allQuestions={ALL_QUESTIONS}
          occlusionsByDiagram={OCCLUSION_BY_DIAGRAM_ID}
          svgByDiagram={OCCLUSION_SVGS}
          fsrsCards={state.fsrsCards}
          minPageDwellSec={minPageDwellSec}
          practiceNotice={practiceNotice}
          onStartPractice={onStartPractice}
        />
      )}

      {/* Tab 4: Change 4-digit Parent PIN + SettingsBackup (large text, sound, backup, iPad guide) */}
      {subTab === 'settings' && (
        <div className="parent-section-stack">
          <section className="card">
            <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <KeyRound size={20} color="#0f766e" /> 修改 4 位家长密码
            </h3>
            <p style={{ marginTop: 0, color: 'var(--ink-sub)', fontSize: '0.9em' }}>
              密码仅在本地计算不可逆加盐摘要保存，绝不写入明文，也不在界面回显初始码。
            </p>
            {verifyParentPin(DEFAULT_PARENT_PIN, state.parentPinHash) && (
              <div
                className="feedback-banner warn"
                data-testid="parent-default-pin-warning"
                style={{ marginBottom: 12 }}
              >
                安全提醒：当前仍在使用初始默认家长码，建议立即在下方修改为您的个人专属 4 位数字密码。
              </div>
            )}
            <form onSubmit={handlePinSubmit} className="pin-change-form">
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                className="text-input pin-change-input"
                placeholder="当前 4 位密码"
                value={oldPin}
                onChange={(e) => {
                  setOldPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setPinMsg(null);
                }}
              />
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                className="text-input pin-change-input"
                placeholder="新 4 位密码"
                value={newPin}
                onChange={(e) => {
                  setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setPinMsg(null);
                }}
              />
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                className="text-input pin-change-input"
                placeholder="确认新密码"
                value={confirmPin}
                onChange={(e) => {
                  setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setPinMsg(null);
                }}
              />
              <button
                type="submit"
                className="btn btn-primary"
                data-testid="btn-save-parent-pin"
                disabled={oldPin.length !== 4 || newPin.length !== 4 || confirmPin.length !== 4}
              >
                保存新密码
              </button>
            </form>
            {pinMsg && (
              <div
                className={`feedback-banner ${pinMsg.ok ? 'ok' : 'err'}`}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                {pinMsg.ok && <AppIcon name="check" size={16} />}
                <span>{pinMsg.text}</span>
              </div>
            )}
          </section>

          <SettingsBackup
            state={state}
            onUpdateSettings={onUpdateSettings}
            onRestoreState={onRestoreState}
            onRecordBackup={onRecordBackup}
          />
        </div>
      )}
    </div>
  );
};

export default ParentCenter;
