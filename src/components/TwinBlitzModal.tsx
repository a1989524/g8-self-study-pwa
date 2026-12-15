import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Shuffle,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import type { KnowledgeSubject, TwinContrastDeck } from '../core/types';
import { TWIN_CONTRAST_DECKS } from '../data/microLessonsExtra';
import { playCorrect, playGentleWrong, playLevelClear, playTap } from '../core/soundEngine';
import type { AppIconName } from '../data/iconManifest';
import { AppIcon } from './AppIcon';

export interface TwinBlitzModalProps {
  initialSubject?: KnowledgeSubject;
  soundEnabled: boolean;
  onClose: () => void;
}

const DECK_SUBJECT_META: Record<KnowledgeSubject, { icon: AppIconName; label: string }> = {
  bio: { icon: 'subj-bio', label: '生物' },
  geo: { icon: 'subj-geo', label: '地理' },
  history: { icon: 'subj-history', label: '历史' },
  physics: { icon: 'subj-physics', label: '物理' },
};

type TwinItem = TwinContrastDeck['items'][number];

function shuffleItems<T>(list: readonly T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]!;
    arr[i] = arr[j]!;
    arr[j] = tmp;
  }
  return arr;
}

export const TwinBlitzModal: React.FC<TwinBlitzModalProps> = ({
  initialSubject = 'bio',
  soundEnabled,
  onClose,
}) => {
  const [filterSubj, setFilterSubj] = useState<'all' | KnowledgeSubject>(initialSubject);

  useEffect(() => {
    setFilterSubj(initialSubject);
  }, [initialSubject]);
  const [activeDeck, setActiveDeck] = useState<TwinContrastDeck | null>(null);
  const [cards, setCards] = useState<TwinItem[]>([]);
  const [cardIdx, setCardIdx] = useState(0);
  const [pickedSide, setPickedSide] = useState<'left' | 'right' | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [missedItems, setMissedItems] = useState<TwinItem[]>([]);
  const [finished, setFinished] = useState(false);

  const startDeck = useCallback(
    (deck: TwinContrastDeck) => {
      playTap(soundEnabled);
      setActiveDeck(deck);
      setCards(shuffleItems(deck.items));
      setCardIdx(0);
      setPickedSide(null);
      setCorrectCount(0);
      setStreak(0);
      setMissedItems([]);
      setFinished(false);
    },
    [soundEnabled]
  );

  const startRandomDeck = useCallback(
    (excludeId?: string) => {
      const pool = TWIN_CONTRAST_DECKS.filter((d) =>
        filterSubj === 'all' ? true : d.subject === filterSubj
      );
      const candidates = pool.filter((d) => d.id !== excludeId);
      const list = candidates.length > 0 ? candidates : pool.length > 0 ? pool : TWIN_CONTRAST_DECKS;
      const chosen = list[Math.floor(Math.random() * list.length)] ?? TWIN_CONTRAST_DECKS[0]!;
      startDeck(chosen);
    },
    [filterSubj, startDeck]
  );

  const currentCard = activeDeck && !finished ? cards[cardIdx] : undefined;

  const handlePick = useCallback(
    (side: 'left' | 'right') => {
      if (!currentCard || pickedSide !== null) return;
      setPickedSide(side);
      if (side === currentCard.side) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        setCorrectCount((c) => c + 1);
        playCorrect(soundEnabled, nextStreak);
      } else {
        setStreak(0);
        setMissedItems((prev) => [...prev, currentCard]);
        playGentleWrong(soundEnabled);
      }
    },
    [currentCard, pickedSide, streak, soundEnabled]
  );

  const handleNext = useCallback(() => {
    if (!activeDeck || pickedSide === null) return;
    if (cardIdx + 1 >= cards.length) {
      const pct = cards.length > 0 ? Math.round((correctCount / cards.length) * 100) : 100;
      const stars: 1 | 2 | 3 = pct >= 95 ? 3 : pct >= 75 ? 2 : 1;
      playLevelClear(soundEnabled, stars);
      setFinished(true);
    } else {
      playTap(soundEnabled);
      setCardIdx((idx) => idx + 1);
      setPickedSide(null);
    }
  }, [activeDeck, pickedSide, cardIdx, cards.length, correctCount, soundEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (!activeDeck || finished) return;
      if (pickedSide === null) {
        if (e.key === '1' || e.key === 'ArrowLeft') {
          e.preventDefault();
          handlePick('left');
        } else if (e.key === '2' || e.key === 'ArrowRight') {
          e.preventDefault();
          handlePick('right');
        }
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDeck, finished, pickedSide, handlePick, handleNext, onClose]);

  const visibleDecks = TWIN_CONTRAST_DECKS.filter((d) =>
    filterSubj === 'all' ? true : d.subject === filterSubj
  );

  const accuracyPct =
    cards.length > 0 ? Math.round((correctCount / cards.length) * 100) : 0;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="3 分钟双胞胎闪电战"
      data-testid="twin-blitz-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel twin-modal-panel">
        <div className="modal-header">
          <div className="twin-header-title">
            <Zap size={20} color="#d97706" fill="#f59e0b" />
            <span>3 分钟双胞胎闪电战</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost modal-close-btn"
            aria-label="关闭双胞胎闪电战"
            data-testid="btn-close-twin-blitz"
            onClick={onClose}
          >
            <X size={18} /> 关闭
          </button>
        </div>

        {/* Picker Stage */}
        {!activeDeck && (
          <div className="twin-picker">
            <p className="twin-intro">
              专挑生物、地理、历史、物理最爱考混的“双胞胎概念”，1 张短词卡 + 2 个大色块桶，键盘{' '}
              <span className="kbd-cap">1</span>/<span className="kbd-cap">2</span> 或{' '}
              <span className="kbd-cap">←</span>/<span className="kbd-cap">→</span> 秒速分拣！
            </p>

            <div className="twin-filter-bar">
              <div className="twin-filter-pills">
                {(
                  [
                    ['bio', '生物（5 组）', 'subj-bio'],
                    ['geo', '地理（3 组）', 'subj-geo'],
                    ['history', '历史（4 组）', 'subj-history'],
                    ['physics', '物理（4 组）', 'subj-physics'],
                    ['all', '全部（16 组）', null],
                  ] as ReadonlyArray<readonly ['all' | KnowledgeSubject, string, AppIconName | null]>
                ).map(([key, label, iconName]) => (
                  <button
                    key={key}
                    type="button"
                    className={`btn kh-chip-btn ${filterSubj === key ? 'btn-primary' : 'btn-ghost'}`}
                    data-testid={`twin-filter-${key}`}
                    onClick={() => {
                      playTap(soundEnabled);
                      setFilterSubj(key);
                    }}
                  >
                    {iconName && <AppIcon name={iconName} size={16} />}
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="quest-btn-3d amber sm"
                data-testid="btn-twin-random"
                onClick={() => startRandomDeck()}
              >
                <Shuffle size={16} /> 随机开打
              </button>
            </div>

            <div className="twin-deck-grid">
              {visibleDecks.map((deck) => (
                <button
                  key={deck.id}
                  type="button"
                  className="twin-deck-card"
                  data-testid={`twin-deck-${deck.id}`}
                  onClick={() => startDeck(deck)}
                >
                  <span
                    className="twin-deck-badge"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                  >
                    <AppIcon name={DECK_SUBJECT_META[deck.subject].icon} size={15} />
                    <span>
                      {DECK_SUBJECT_META[deck.subject].label} · {deck.items.length} 卡
                    </span>
                  </span>
                  <div className="twin-deck-title">{deck.title.replace(/^闪电分拣\s*·\s*/, '')}</div>
                  <div className="twin-deck-vs">
                    <span>{deck.leftLabel}</span>
                    <span className="twin-vs-dot">vs</span>
                    <span>{deck.rightLabel}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Active Sorting Stage */}
        {activeDeck && !finished && currentCard && (
          <div className="twin-stage">
            <div className="twin-stage-top">
              <div>
                <div className="twin-stage-title">{activeDeck.title}</div>
                <div className="twin-stage-sub">
                  第 {cardIdx + 1} / {cards.length} 张 · 已答对 {correctCount} 张
                </div>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ minHeight: 48, padding: '6px 14px' }}
                onClick={() => setActiveDeck(null)}
              >
                换一组
              </button>
            </div>

            <div className="progress-track" style={{ height: 8, marginBottom: 18 }}>
              <div
                className="progress-fill"
                style={{ width: `${Math.round(((cardIdx + (pickedSide ? 1 : 0)) / cards.length) * 100)}%` }}
              />
            </div>

            <div className="twin-word-card" data-testid="twin-current-card">
              <div className="twin-word-text">{currentCard.text}</div>
            </div>

            <div className="twin-buckets">
              <button
                type="button"
                data-testid="twin-bucket-left"
                disabled={pickedSide !== null}
                className={`quest-btn-3d twin-bucket left ${
                  pickedSide !== null
                    ? currentCard.side === 'left'
                      ? 'bucket-correct'
                      : pickedSide === 'left'
                        ? 'bucket-wrong'
                        : 'bucket-muted'
                    : ''
                }`}
                onClick={() => handlePick('left')}
              >
                <span className="twin-bucket-kbd">1 / ←</span>
                <span className="twin-bucket-label">{activeDeck.leftLabel}</span>
              </button>

              <button
                type="button"
                data-testid="twin-bucket-right"
                disabled={pickedSide !== null}
                className={`quest-btn-3d twin-bucket right ${
                  pickedSide !== null
                    ? currentCard.side === 'right'
                      ? 'bucket-correct'
                      : pickedSide === 'right'
                        ? 'bucket-wrong'
                        : 'bucket-muted'
                    : ''
                }`}
                onClick={() => handlePick('right')}
              >
                <span className="twin-bucket-kbd">2 / →</span>
                <span className="twin-bucket-label">{activeDeck.rightLabel}</span>
              </button>
            </div>

            {pickedSide !== null && (
              <div
                className={`twin-why-card ${pickedSide === currentCard.side ? 'ok' : 'gentle'}`}
                data-testid="twin-why-feedback"
              >
                <div className="twin-why-head">
                  {pickedSide === currentCard.side ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <AppIcon name="check" size={16} /> 秒分正确！
                    </span>
                  ) : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <AppIcon name="bulb" size={16} /> 这条属于【
                      {currentCard.side === 'left' ? activeDeck.leftLabel : activeDeck.rightLabel}】
                    </span>
                  )}
                </div>
                <div className="twin-why-body">{currentCard.why}</div>
                <div className="twin-why-actions">
                  <button
                    type="button"
                    className="quest-btn-3d primary sm"
                    data-testid="btn-twin-next"
                    onClick={handleNext}
                  >
                    <span>{cardIdx + 1 >= cards.length ? '看本轮战绩' : '下一张'}</span>
                    <ArrowRight size={17} />
                  </button>
                  <span className="twin-key-hint">按 Space / Enter 继续</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Zero-Penalty Summary Stage */}
        {activeDeck && finished && (
          <div className="twin-summary" data-testid="twin-blitz-summary">
            <div className="twin-summary-hero">
              <Sparkles size={28} color="#d97706" />
              <h3>{activeDeck.title} · 分拣完成！</h3>
              <div className="twin-summary-score">
                正确率 <strong>{accuracyPct}%</strong>（{correctCount} / {cards.length} 张）
              </div>
            </div>

            {missedItems.length === 0 ? (
              <div className="feedback-banner ok" style={{ textAlign: 'center' }}>
                <CheckCircle2 size={18} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                全部分拣精准无误，这对双胞胎已经彻底分清啦！
              </div>
            ) : (
              <div className="twin-review-box">
                <div className="twin-review-title">零惩罚复盘卡（记住这 {missedItems.length} 条就稳了）</div>
                {missedItems.map((item) => (
                  <div key={item.id} className="twin-review-item">
                    <div className="twin-review-top">
                      <strong>{item.text}</strong>
                      <span className="twin-review-ans">
                        → {item.side === 'left' ? activeDeck.leftLabel : activeDeck.rightLabel}
                      </span>
                    </div>
                    <div className="twin-review-why">{item.why}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="twin-summary-actions">
              <button
                type="button"
                className="quest-btn-3d primary sm"
                onClick={() => startDeck(activeDeck)}
              >
                <RotateCcw size={16} /> 再打一次本组
              </button>
              <button
                type="button"
                className="quest-btn-3d amber sm"
                onClick={() => startRandomDeck(activeDeck.id)}
              >
                <Shuffle size={16} /> 随机下一组
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setActiveDeck(null)}
              >
                回选组列表
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
