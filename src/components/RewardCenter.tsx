import React, { useState } from 'react';
import { Award, Coins, Shield, Gift, Plus, Trash2 } from 'lucide-react';
import type { AppStateV1, SubjectKey, WishRewardItem } from '../core/types';
import { countMasteredCards } from '../core/fsrsEngine';
import { AppIcon } from './AppIcon';

interface RewardCenterProps {
  state: AppStateV1;
  dateKey: string;
  onUseShield: () => void;
  onRedeem: (wishId: string) => void;
  onAddWish: (item: WishRewardItem) => void;
  onDeleteWish: (wishId: string) => void;
  notice?: string | null;
}

const SUBJECT_LABELS: Array<{ key: SubjectKey; label: string }> = [
  { key: 'bio', label: '八上生物会考' },
  { key: 'geo', label: '八上地理会考' },
  { key: 'chinese', label: '八上语文基础' },
  { key: 'english', label: '零基础英语' },
  { key: 'math', label: '数学选填巩固' },
  { key: 'history', label: '历史开卷寻宝' },
];

export const RewardCenter: React.FC<RewardCenterProps> = ({
  state,
  dateKey,
  onUseShield,
  onRedeem,
  onAddWish,
  onDeleteWish,
  notice,
}) => {
  const [newTitle, setNewTitle] = useState('');
  const [newStars, setNewStars] = useState(2);
  const [newCoins, setNewCoins] = useState(0);
  const [newNote, setNewNote] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddWish({
      id: `wish-${Date.now()}`,
      title: newTitle.trim(),
      costStars: Math.max(0, newStars),
      costCoins: Math.max(0, newCoins),
      note: newNote.trim() || '家长自定义心愿奖励',
    });
    setNewTitle('');
    setNewNote('');
  };

  return (
    <div data-testid="reward-center">
      {notice && (
        <div className="feedback-banner info" style={{ marginTop: 0, marginBottom: 14 }}>
          {notice}
        </div>
      )}

      {/* Wallet + Weekly Shield */}
      <div className="grid-2">
        <div className="card" style={{ background: '#fffbeb', borderColor: '#fcd34d' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#92400e', fontWeight: 800 }}>
            <Coins size={22} /> 我的能量钱包（当前可用）
          </div>
          <div
            style={{
              fontSize: '1.8em',
              fontWeight: 900,
              margin: '8px 0',
              color: '#b45309',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <AppIcon name="coin" size={24} /> {state.wallet.coins} 能量币
            </span>
            <span aria-hidden="true">｜</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <AppIcon name="star" size={24} /> {state.wallet.goldStars} 金星
            </span>
          </div>
          <div style={{ fontSize: '0.85em', color: '#78350f' }}>
            历史累计：共赚 {state.wallet.lifetimeCoins} 币 · {state.wallet.lifetimeStars} 颗真懂金星
          </div>
        </div>

        <div className="card" style={{ background: '#f0fdfa', borderColor: '#99f6e4' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0f766e', fontWeight: 800 }}>
            <Shield size={22} /> 本周容错盾牌（{state.weeklyShield.weekKey}）
          </div>
          <div style={{ margin: '8px 0', fontWeight: 700 }}>
            剩余盾牌：{state.weeklyShield.remaining} / 1 面（每周一自动补满）
          </div>
          <div style={{ fontSize: '0.84em', color: 'var(--ink-sub)', marginBottom: 10 }}>
            如果某天状态不好差一点满星，可用盾牌补点亮 1 颗今日金星，不让整周努力前功尽弃。
          </div>
          <button
            className="btn btn-primary"
            disabled={
              state.weeklyShield.remaining <= 0 ||
              Boolean(state.dailyRecords[dateKey]?.goldStarAwarded)
            }
            onClick={onUseShield}
          >
            启用本周容错盾牌
          </button>
        </div>
      </div>

      {/* Mastery Knowledge Map */}
      <div className="card">
        <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Award size={20} color="#0f766e" /> 各科已攻克知识点图谱（FSRS 稳定掌握数）
        </h3>
        <div className="grid-2">
          {SUBJECT_LABELS.map((s) => {
            const mastered = countMasteredCards(state.fsrsCards, s.key);
            const touched = Object.values(state.fsrsCards).filter((c) => c.subject === s.key).length;
            return (
              <div key={s.key} style={{ padding: '10px 14px', borderRadius: 12, background: 'var(--bg-soft)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                  <span>{s.label}</span>
                  <span style={{ color: '#0f766e' }}>已点亮 {mastered} / 已练 {touched}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Wishlist */}
      <div className="card">
        <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Gift size={20} color="#d97706" /> 自定义心愿兑换单（晚间家长核验后点击兑换）
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {state.wishlist.map((w) => {
            const canAfford =
              state.wallet.goldStars >= w.costStars && state.wallet.coins >= w.costCoins;
            return (
              <div
                key={w.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  padding: '12px 14px',
                  borderRadius: 12,
                  border: '1.5px solid var(--border-soft)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 800 }}>{w.title}</div>
                  <div
                    style={{
                      fontSize: '0.84em',
                      color: 'var(--ink-sub)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span>需要：</span>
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
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="btn btn-amber"
                    disabled={!canAfford}
                    onClick={() => onRedeem(w.id)}
                  >
                    兑换核销
                  </button>
                  <button
                    className="btn btn-ghost"
                    aria-label={`删除 ${w.title}`}
                    onClick={() => onDeleteWish(w.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <form onSubmit={handleCreate} style={{ marginTop: 18, paddingTop: 14, borderTop: '1.5px dashed var(--border-soft)' }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>新增家长自定义心愿：</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <input
              type="text"
              className="text-input"
              style={{ flex: '2 1 220px', minHeight: 44 }}
              placeholder="心愿名称（如：周末打排球＋喝奶茶）"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              金星：
              <input
                type="number"
                min={0}
                max={20}
                value={newStars}
                onChange={(e) => setNewStars(Number(e.target.value))}
                style={{ width: 64, minHeight: 44, padding: '4px 8px', borderRadius: 10, border: '1.5px solid #cbd5e1' }}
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
                style={{ width: 76, minHeight: 44, padding: '4px 8px', borderRadius: 10, border: '1.5px solid #cbd5e1' }}
              />
            </label>
            <button type="submit" className="btn btn-primary" disabled={!newTitle.trim()}>
              <Plus size={16} /> 添加心愿
            </button>
          </div>
        </form>
      </div>

      {/* Redemption History */}
      {state.redemptions.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>已兑现记录</h3>
          {state.redemptions.map((r) => (
            <div
              key={r.id}
              style={{
                padding: '6px 0',
                borderBottom: '1px solid var(--border-soft)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                flexWrap: 'wrap',
              }}
            >
              <span>
                {r.dateKey} · <strong>{r.rewardTitle}</strong>（消耗
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <AppIcon name="star" size={14} /> {r.costStars}
              </span>
              <span>/</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                <AppIcon name="coin" size={14} /> {r.costCoins}
              </span>
              <span>）</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
