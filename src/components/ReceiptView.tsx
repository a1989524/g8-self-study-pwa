import React, { useState } from 'react';
import { Copy, Check, ShieldCheck } from 'lucide-react';
import type { AppStateV1 } from '../core/types';
import { buildDailyReceipt, verifyReceiptChecksum } from '../core/rewardEngine';
import { BLOCK_DEFINITIONS } from '../data/catalog';
import { AppIcon } from './AppIcon';

interface ReceiptViewProps {
  state: AppStateV1;
  dateKey: string;
}

export const ReceiptView: React.FC<ReceiptViewProps> = ({ state, dateKey }) => {
  const receipt = buildDailyReceipt(state, dateKey);
  const receiptIntegrityOk = verifyReceiptChecksum(receipt);
  const daily = state.dailyRecords[dateKey];
  const [copied, setCopied] = useState(false);
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyResult, setVerifyResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleParentVerify = () => {
    const code = verifyInput.trim().toUpperCase();
    if (!code) return;
    const matched = verifyReceiptChecksum({ ...receipt, checksum: code });
    setVerifyResult({
      ok: matched,
      msg: matched
        ? '核验通过：微信收到的 4 位校验码与本机当日数据完全一致，无篡改。'
        : '核验不通过：该校验码与本机当日回执数据不匹配，请当面核对 iPad 屏幕。',
    });
  };

  const summaryText = [
    `【八上自学舱 · 今日下班回执单】`,
    `日期：${receipt.dateKey}`,
    `通关块数：${receipt.clearedBlockCount}/6（主线 ${receipt.totalMainBlocksCleared}/4）`,
    `首作正确率：${receipt.firstTryAccuracyPct}%｜累计作答：${receipt.activeMinutes} 分钟`,
    `今日能量币：+${receipt.totalCoinsEarned} 币｜真懂金星：${receipt.goldStarAwarded ? '已点亮' : '未点亮'}`,
    `解锁权益：${receipt.unlockedEntertainmentMins > 0 ? `今晚娱乐 ${receipt.unlockedEntertainmentMins} 分钟` : '待达标'}${receipt.unlockedEarlyOff ? ' ＋ 提前下班权' : ''}`,
    `首作错题号（晚间抽检用）：${receipt.firstTryWrongIds.length > 0 ? receipt.firstTryWrongIds.join(', ') : '无（全部一次通过！）'}`,
    `防改校验码：${receipt.checksum}`,
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('Clipboard copy failed:', err);
    }
  };

  return (
    <div data-testid="receipt-view">
      <div className="receipt-box">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0f766e', fontWeight: 800 }}>
              <ShieldCheck size={24} /> 家长晚间 15 分钟质检 · 今日下班回执单
            </div>
            <h2 style={{ margin: '6px 0 0' }}>{receipt.dateKey} 验收汇总</h2>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.78em', color: 'var(--ink-muted)', marginBottom: 4 }}>
              防篡改校验码（{receiptIntegrityOk ? '本机自检通过' : '异常'}）
            </div>
            <span className="checksum-tag" data-testid="receipt-checksum">{receipt.checksum}</span>
          </div>
        </div>

        <div className="grid-2" style={{ marginTop: 16 }}>
          <div className="card" style={{ marginBottom: 0 }}>
            <div>通关进度：<strong>{receipt.clearedBlockCount} / 6 块</strong>（主线 {receipt.totalMainBlocksCleared}/4）</div>
            <div style={{ marginTop: 6 }}>整体首作正确率：<strong>{receipt.firstTryAccuracyPct}%</strong></div>
            <div style={{ marginTop: 6 }}>系统记录有效耗时：<strong>{receipt.activeMinutes} 分钟</strong></div>
          </div>
          <div className="card" style={{ marginBottom: 0 }}>
            <div>今日赚取能量币：<strong>+{receipt.totalCoinsEarned} 币</strong></div>
            <div style={{ marginTop: 6 }}>
              今日真懂金星：
              <strong>
                {receipt.goldStarAwarded ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <AppIcon name="star" size={15} /> 已点亮
                  </span>
                ) : (
                  `未点亮（完成每日 ${Math.max(1, state.settings.dailyLevelTarget ?? 6)} 个微关目标，或传统 6 块全清且 ≥ 65 币即可点亮）`
                )}
              </strong>
            </div>
            <div style={{ marginTop: 6 }}>
              今晚权益：
              <strong>
                {receipt.unlockedEntertainmentMins > 0
                  ? `解锁 ${receipt.unlockedEntertainmentMins} 分钟娱乐`
                  : '未达 40 币或 4 主线保底'}
                {receipt.unlockedEarlyOff ? ' ＋ 提前下班权' : ''}
              </strong>
            </div>
          </div>
        </div>

        {/* Per-block table */}
        <div className="card" style={{ marginTop: 14, marginBottom: 14 }}>
          <h3 style={{ marginTop: 0 }}>各学习块明细</h3>
          {BLOCK_DEFINITIONS.map((b) => {
            const r = daily?.blockResults[b.id];
            return (
              <div
                key={b.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '8px 0',
                  borderBottom: '1px solid var(--border-soft)',
                  flexWrap: 'wrap',
                  gap: 6,
                }}
              >
                <strong>{b.title}</strong>
                <span>
                  {r?.cleared ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <AppIcon name="check" size={15} /> 首作 {r.firstTryCorrectCount}/
                      {r.totalQuestions} · 用时 {Math.max(1, Math.round(r.durationSec / 60))} 分 · +
                      {r.coinsAwarded} 币
                    </span>
                  ) : (
                    '未通关'
                  )}
                </span>
              </div>
            );
          })}
        </div>

        <div className="card" style={{ marginBottom: 14, background: '#fffbeb', borderColor: '#fcd34d' }}>
          <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <AppIcon name="pin" size={16} /> 今日首作错题清单（晚间重点抽查对象）：
          </strong>
          <div style={{ marginTop: 6, wordBreak: 'break-word', fontFamily: 'ui-monospace, Consolas, monospace' }}>
            {receipt.firstTryWrongIds.length > 0
              ? receipt.firstTryWrongIds.join(' 、 ')
              : '今日暂无首作错题（或尚未完成闯关）'}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <button className="btn btn-primary" onClick={handleCopy}>
            {copied ? <Check size={18} /> : <Copy size={18} />}
            {copied ? '已复制，可直接发微信！' : '一键复制文字回执发家长微信'}
          </button>
        </div>

        <details style={{ marginTop: 14 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 700, color: 'var(--ink-sub)' }}>
            家长晚间快速核验：输入微信收到的 4 位校验码比对本机数据
          </summary>
          <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="text-input"
              style={{ maxWidth: 220 }}
              maxLength={4}
              placeholder="输入 4 位校验码"
              value={verifyInput}
              onChange={(e) => {
                setVerifyInput(e.target.value);
                setVerifyResult(null);
              }}
            />
            <button type="button" className="btn btn-ghost" onClick={handleParentVerify}>
              核验防改码
            </button>
          </div>
          {verifyResult && (
            <div
              className={`feedback-banner ${verifyResult.ok ? 'ok' : 'err'}`}
              style={{ marginTop: 10 }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <AppIcon name={verifyResult.ok ? 'check' : 'cross'} size={16} />
                <span>{verifyResult.msg}</span>
              </span>
            </div>
          )}
        </details>
      </div>

      {/* 15-min Evening Parent Audit Script */}
      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0, color: '#0f766e' }}>家长晚间 15 分钟“不吵架、防假懂”质检三步脚本</h3>
        <ol style={{ paddingLeft: 22, margin: 0 }}>
          <li style={{ marginBottom: 8 }}>
            <strong>前 3 分钟（扫回执＋纸笔厚度）</strong>：核对上方通关块数、耗时是否合理、纸笔本是否写满无涂改带。
          </li>
          <li style={{ marginBottom: 8 }}>
            <strong>中间 7 分钟（只抽过程，绝不熬夜全讲！）</strong>：① 数学抽查她做对的 2 道演算过程（防过程错答案撞对）和上方红错题号的首错步；② 语文/地生盖住屏幕口头或纸上抽考 3 个今日错字/专名。
          </li>
          <li>
            <strong>最后 5 分钟（按契约兑奖＋21:30 收手机）</strong>：只要过检，立刻兑现 40 分钟正当娱乐并肯定进步；卡壳的数学解答题 Q18–Q25 贴便利贴留周末面授，21:30 准时手机入客厅充电盒。
          </li>
        </ol>
      </div>
    </div>
  );
};
