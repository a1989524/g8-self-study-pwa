import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, Lock, ShieldCheck, X } from 'lucide-react';
import { verifyParentPin } from '../core/storage';
import { playCorrect, playGentleWrong, playTap } from '../core/soundEngine';

export interface ParentGateProps {
  storedPinHash?: string;
  soundEnabled: boolean;
  allowResetPin?: boolean;
  onSuccess: () => void;
  onResetPinToDefault?: () => void;
  onClose: () => void;
}

const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLEAR', '0', 'BACK'] as const;

export const ParentGate: React.FC<ParentGateProps> = ({
  storedPinHash,
  soundEnabled,
  onSuccess,
  onClose,
}) => {
  const [digits, setDigits] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const shakeTimerRef = useRef<number | null>(null);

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

        <div className="pin-forgot-wrap">
          <p
            style={{
              margin: '6px 0 0',
              fontSize: '0.8em',
              color: 'var(--ink-sub)',
              lineHeight: 1.5,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <ShieldCheck size={14} color="#0f766e" />
            <span>仅限家长输入 4 位专属密码（进入家长中心后可随时修改）</span>
          </p>
        </div>
      </div>
    </div>
  );
};
