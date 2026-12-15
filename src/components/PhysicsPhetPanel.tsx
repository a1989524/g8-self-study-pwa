import React, { useRef, useState } from 'react';
import { ArrowLeft, Award, CheckCircle2, ExternalLink, FlaskConical } from 'lucide-react';
import type { BlockSessionResult } from '../core/types';
import { PHYSICS8A_PHET_TASKS } from '../data/histPhys8a';
import { AppIcon } from './AppIcon';

interface PhysicsPhetPanelProps {
  dateKey: string;
  checkedIds: string[];
  alreadyCleared: boolean;
  onToggleChecked: (taskId: string) => void;
  onComplete: (result: BlockSessionResult) => void;
  onExit: () => void;
}

export const PhysicsPhetPanel: React.FC<PhysicsPhetPanelProps> = ({
  dateKey,
  checkedIds,
  alreadyCleared,
  onToggleChecked,
  onComplete,
  onExit,
}) => {
  const [openAnswers, setOpenAnswers] = useState<Record<string, boolean>>({});
  const sessionStartRef = useRef<number>(Date.now());
  const canSettle = checkedIds.length >= 1;

  const handleSettle = () => {
    if (!canSettle) return;
    const durationSec = Math.max(60, Math.round((Date.now() - sessionStartRef.current) / 1000));
    const result: BlockSessionResult = {
      blockId: 'block5_rotate',
      dateKey,
      startedAt: new Date(sessionStartRef.current).toISOString(),
      completedAt: new Date().toISOString(),
      durationSec,
      totalQuestions: checkedIds.length,
      firstTryCorrectCount: checkedIds.length,
      firstTryWrongIds: [],
      isT1ReviewBonus: false,
      blindGuessTriggered: false,
      cleared: true,
      coinsAwarded: checkedIds.length >= 2 ? 15 : 10,
    };
    onComplete(result);
  };

  return (
    <div data-testid="physics-phet-panel">
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <button className="btn btn-ghost" onClick={onExit}>
          <ArrowLeft size={18} /> 返回 6 小时板
        </button>
        <div>
          <strong>物理 PhET 中文仿真动手观察表</strong>（已勾选 {checkedIds.length} / {PHYSICS8A_PHET_TASKS.length} 项）
        </div>
        <button
          type="button"
          className="btn btn-primary"
          data-testid="btn-physics-settle"
          disabled={!canSettle}
          onClick={handleSettle}
        >
          <Award size={18} />
          {alreadyCleared
            ? '更新今日物理实验记录'
            : canSettle
              ? `完成本块并结算 +${checkedIds.length >= 2 ? 15 : 10} 币`
              : '至少勾选 1 项实验后可结算'}
        </button>
      </div>

      {PHYSICS8A_PHET_TASKS.map((task) => {
        const done = checkedIds.includes(task.id);
        const showAns = Boolean(openAnswers[task.id]);
        return (
          <div key={task.id} className={`card ${done ? 'cleared' : ''}`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <span className="badge badge-main">{task.chapter}</span>
                <h3 style={{ margin: '6px 0 4px' }}>
                  <FlaskConical size={18} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  {task.title}
                </h3>
              </div>
              <a
                href={task.simUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{ textDecoration: 'none' }}
              >
                打开 {task.simName} <ExternalLink size={16} />
              </a>
            </div>

            <ol style={{ paddingLeft: 22, marginTop: 10 }}>
              {task.steps.map((s, idx) => (
                <li key={idx} style={{ marginBottom: 4 }}>{s}</li>
              ))}
            </ol>

            <div style={{ background: 'var(--bg-soft)', borderRadius: 12, padding: '12px 16px', marginTop: 10 }}>
              <strong>观察 3 问（先在草稿本写出答案，再点核对）：</strong>
              {task.questions.map((item, idx) => (
                <div key={idx} style={{ marginTop: 8 }}>
                  <div>{item.q}</div>
                  {showAns && (
                    <div style={{ color: '#0f766e', fontWeight: 700, marginTop: 2 }}>
                      参考现象结论：{item.expected}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 14 }}>
              <button
                className="btn btn-ghost"
                onClick={() => setOpenAnswers((p) => ({ ...p, [task.id]: !p[task.id] }))}
              >
                {showAns ? '隐藏结论' : '写完啦，核对现象结论'}
              </button>
              <button
                className={`btn ${done ? 'btn-primary' : 'btn-amber'}`}
                onClick={() => onToggleChecked(task.id)}
              >
                {done ? (
                  <>
                    <AppIcon name="check" size={16} />
                    <span>已完成本实验观察</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={18} />
                    <span>标记本实验观察已完成</span>
                  </>
                )}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
