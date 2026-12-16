import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, Lock, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { DEFAULT_PARENT_PIN, verifyParentPin } from '../core/storage';
import { playCorrect, playGentleWrong, playTap } from '../core/soundEngine';

export interface ParentGateProps {
  storedPinHash?: string;
  soundEnabled: boolean;
  allowResetPin?: boolean;
  onSuccess: () => void;
  onResetPinToDefault: () => void;
  onClose: () => void;
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLEAR', '0', 'BACK'] as const;

export const ParentGate: React.FC<ParentGateProps> = ({
  storedPinHash,
  soundEnabled,
  allowResetPin = true,
  onSuccess,
  onResetPinToDefault,
  onClose,
}) => {
  const [digits, setDigits] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const [showResetBox, setShowResetBox] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');
  const [resetDoneMsg, setResetDoneMsg] = useState<string | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const isUsingDefaultPin = verifyParentPin(DEFAULT_PARENT_PIN, storedPinHash);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    };
  }, []);

  const submitPin = useCallback(
    (candidate: string) => {
      if (verifyParentPin(candidate, storedPinHash)) {
        playCorrect(soundEnabled, 1);
        setErrorMsg(null);
        onSuccess();
      } else {
        playGentleWrong(soundEnabled);
        setErrorMsg('密码不对，请重新输入 4 位家长密码');
        setShaking(true);
        if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
        shakeTimerRef.current = window.setTimeout(() => {
          setShaking(false);
          setDigits('');
        }, 420);
      }
    },
    [storedPinHash, soundEnabled, onSuccess]
  );

  const appendDigit = useCallback(
    (d: string) => {
      if (shaking || digits.length >= 4) return;
      playTap(soundEnabled);
      setErrorMsg(null);
      setResetDoneMsg(null);
      const next = digits + d;
      setDigits(next);
      if (next.length === 4) {
        submitPin(next);
      }
    },
    [shaking, digits, soundEnabled, submitPin]
  );

  const handleBackspace = useCallback(() => {
    if (shaking || digits.length === 0) return;
    playTap(soundEnabled);
    setDigits((prev) => prev.slice(0, -1));
    setErrorMsg(null);
  }, [shaking, digits.length, soundEnabled]);

  const handleClear = useCallback(() => {
    playTap(soundEnabled);
    setDigits('');
    setErrorMsg(null);
  }, [soundEnabled]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        appendDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appendDigit, handleBackspace, onClose]);

  const canConfirmReset = resetConfirmText.trim() === '重置密码';

  const handleConfirmReset = () => {
    if (!canConfirmReset) return;
    playTap(soundEnabled);
    onResetPinToDefault();
    setDigits('');
    setResetConfirmText('');
    setErrorMsg(null);
    setShowResetBox(false);
    setResetDoneMsg(`家长密码已重置为初始默认码 ${DEFAULT_PARENT_PIN}，所有学习记录完好无损。`);
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="家长密码验证"
      data-testid="parent-gate-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel pin-modal">
        <div className="modal-header">
          <div className="pin-modal-title">
            <Lock size={19} color="#0f766e" />
            <span>家长验收中心 · 请输入 4 位密码</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost modal-close-btn"
            aria-label="关闭密码弹窗"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        {isUsingDefaultPin && !resetDoneMsg && (
          <div className="pin-default-hint">
            初始默认码为 <strong>{DEFAULT_PARENT_PIN}</strong>（可直接用键盘数字键输入，进入后可修改）
          </div>
        )}

        <div className={`pin-dots ${shaking ? 'pin-shake' : ''}`} aria-label={`已输入 ${digits.length} 位`}>
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`pin-dot ${idx < digits.length ? 'filled' : ''}`}
            />
          ))}
        </div>

        {errorMsg && (
          <div className="pin-error-text" role="alert" data-testid="pin-error-msg">
            {errorMsg}
          </div>
        )}

        {resetDoneMsg && (
          <div className="feedback-banner ok" style={{ marginTop: 8, marginBottom: 8 }}>
            <ShieldCheck size={16} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
            {resetDoneMsg}
          </div>
        )}

        <div className="pin-keypad">
          {KEYPAD_KEYS.map((k) => {
            if (k === 'CLEAR') {
              return (
                <button
                  key={k}
                  type="button"
                  className="pin-key pin-key-action"
                  onClick={handleClear}
                >
                  清空
                </button>
              );
            }
            if (k === 'BACK') {
              return (
                <button
                  key={k}
                  type="button"
                  className="pin-key pin-key-action"
                  aria-label="退格删除"
                  onClick={handleBackspace}
                >
                  <Delete size={20} />
                </button>
              );
            }
            return (
              <button
                key={k}
                type="button"
                className="pin-key"
                data-testid={`pin-key-${k}`}
                onClick={() => appendDigit(k)}
              >
                {k}
              </button>
            );
          })}
        </div>

        {allowResetPin && (
        <div className="pin-forgot-wrap">
          <button
            type="button"
            className="pin-forgot-toggle"
            data-testid="btn-forgot-pin"
            onClick={() => {
              setShowResetBox((v) => {
                if (v) setResetConfirmText('');
                return !v;
              });
            }}
          >
            忘记密码？
          </button>

          {showResetBox && (
            <div className="pin-reset-box">
              <p className="pin-reset-desc">
                安全重置指引：确认后<strong>仅将家长密码恢复为初始码 {DEFAULT_PARENT_PIN}</strong>，绝不删除任何闯关进度、能量币、真懂金星或错题记录（进入家长中心后将显示重置提醒）。
              </p>
              <input
                type="text"
                className="text-input pin-reset-input"
                data-testid="input-reset-pin-confirm"
                aria-label="输入重置密码确认"
                placeholder="请输入“重置密码”四字解锁按钮"
                value={resetConfirmText}
                onChange={(e) => setResetConfirmText(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-amber"
                style={{ width: '100%' }}
                data-testid="btn-confirm-reset-pin"
                disabled={!canConfirmReset}
                onClick={handleConfirmReset}
              >
                <RotateCcw size={16} /> 确认仅重置密码为 {DEFAULT_PARENT_PIN}
              </button>
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  );
};
