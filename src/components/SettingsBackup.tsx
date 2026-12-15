import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileUp,
  ShieldAlert,
  Smartphone,
  Upload,
  Volume2,
} from 'lucide-react';
import type { AppStateV1 } from '../core/types';
import { exportStateJson, importStateJson } from '../core/storage';
import { AppIcon } from './AppIcon';

type BackupAwareState = AppStateV1 & {
  lastBackupAt?: string;
  lastBackupClearedLevels?: number;
};

export interface BackupMetaSnapshot {
  lastBackupAt: string;
  lastBackupClearedLevels: number;
}

interface SettingsBackupProps {
  state: AppStateV1;
  onUpdateSettings: (patch: Partial<AppStateV1['settings']>) => void;
  onRestoreState: (next: AppStateV1) => void;
  onRecordBackup?: (meta: BackupMetaSnapshot) => void;
}

const BACKUP_STALE_DAYS = 7;
const BACKUP_STALE_LEVEL_DELTA = 15;
const MS_PER_DAY = 86_400_000;

function isStandalonePwaMode(): boolean {
  if (typeof window === 'undefined') return false;
  const displayStandalone =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)').matches
      : false;
  const iosNav =
    typeof navigator !== 'undefined' ? (navigator as { standalone?: boolean }) : undefined;
  return displayStandalone || Boolean(iosNav?.standalone);
}

function formatBackupTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

function getEarliestActivityMs(state: AppStateV1): number | null {
  const dateKeys = new Set<string>([
    ...Object.keys(state.dailyRecords ?? {}),
    ...Object.keys(state.dailyLevelsCleared ?? {}),
  ]);
  let earliest: number | null = null;
  for (const key of dateKeys) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
    const ms = Date.parse(`${key}T00:00:00`);
    if (!Number.isNaN(ms) && (earliest === null || ms < earliest)) {
      earliest = ms;
    }
  }
  return earliest;
}

export const SettingsBackup: React.FC<SettingsBackupProps> = ({
  state,
  onUpdateSettings,
  onRestoreState,
  onRecordBackup,
}) => {
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [sessionBackup, setSessionBackup] = useState<BackupMetaSnapshot | null>(null);

  const isStandalone = useMemo(() => isStandalonePwaMode(), []);

  const currentClearedLevels = useMemo(
    () =>
      Object.values(state.levelProgress ?? {}).filter((rec) => rec.completedCount > 0).length,
    [state.levelProgress]
  );

  const backupHealth = useMemo(() => {
    const backupState: BackupAwareState = state;
    const effectiveLastBackupAt = sessionBackup?.lastBackupAt ?? backupState.lastBackupAt;
    const effectiveLastBackupLevels =
      sessionBackup?.lastBackupClearedLevels ?? backupState.lastBackupClearedLevels ?? 0;
    const levelsSinceBackup = Math.max(0, currentClearedLevels - effectiveLastBackupLevels);
    const nowMs = Date.now();

    if (effectiveLastBackupAt) {
      const parsedMs = Date.parse(effectiveLastBackupAt);
      const hasValidTime = !Number.isNaN(parsedMs);
      const elapsedMs = hasValidTime ? Math.max(0, nowMs - parsedMs) : 0;
      const daysSince = Math.floor(elapsedMs / MS_PER_DAY);
      const overdueByDays = hasValidTime && elapsedMs > BACKUP_STALE_DAYS * MS_PER_DAY;
      const overdueByLevels = levelsSinceBackup >= BACKUP_STALE_LEVEL_DELTA;

      if (overdueByDays || overdueByLevels) {
        const reasons: string[] = [];
        if (overdueByDays) {
          reasons.push(`距上次备份已过 ${daysSince} 天（超过 ${BACKUP_STALE_DAYS} 天）`);
        }
        if (overdueByLevels) {
          reasons.push(`距上次备份已新通关 ${levelsSinceBackup} 关（达到 ${BACKUP_STALE_LEVEL_DELTA} 关）`);
        }
        return {
          needsBackup: true,
          title: '建议立即导出学习进度备份',
          detail: `${reasons.join('，')}。上次备份时间：${formatBackupTime(effectiveLastBackupAt)}。点击下方「下载备份 JSON 文件」留档防误清。`,
        };
      }

      return {
        needsBackup: false,
        title: sessionBackup ? '本次备份已完成并已更新提醒状态' : '本地备份状态良好',
        detail: `最近备份：${formatBackupTime(effectiveLastBackupAt)}（之后新通 ${levelsSinceBackup} 关，累计已通 ${currentClearedLevels} 关）。`,
      };
    }

    const earliestActivityMs = getEarliestActivityMs(state);
    const overdueWithoutBackup =
      earliestActivityMs !== null && nowMs - earliestActivityMs > BACKUP_STALE_DAYS * MS_PER_DAY;
    const overdueByLevels = levelsSinceBackup >= BACKUP_STALE_LEVEL_DELTA;

    if (overdueWithoutBackup || overdueByLevels) {
      const reasons: string[] = [];
      if (overdueWithoutBackup && earliestActivityMs !== null) {
        const usedDays = Math.floor((nowMs - earliestActivityMs) / MS_PER_DAY);
        reasons.push(`已连续使用约 ${usedDays} 天尚未导出过备份`);
      }
      if (overdueByLevels) {
        reasons.push(`已累计通关 ${currentClearedLevels} 关尚未留档`);
      }
      return {
        needsBackup: true,
        title: '尚未导出过本地备份，建议现在存一份',
        detail: `${reasons.join('，')}。建议立刻点击下方「下载备份 JSON 文件」存到 iPad「文件」中。`,
      };
    }

    return {
      needsBackup: false,
      title: '尚未导出过本地备份',
      detail: `当前已累计通关 ${currentClearedLevels} 关。建议每周日晚或每通关 ${BACKUP_STALE_LEVEL_DELTA} 关后导出一份 JSON 文件留档。`,
    };
  }, [state, sessionBackup, currentClearedLevels]);

  const markBackupDone = () => {
    const meta: BackupMetaSnapshot = {
      lastBackupAt: new Date().toISOString(),
      lastBackupClearedLevels: currentClearedLevels,
    };
    setSessionBackup(meta);
    onRecordBackup?.(meta);
  };

  const applyImportedJson = (rawJson: string, sourceLabel?: string) => {
    const res = importStateJson(rawJson);
    if (!res.ok) {
      setStatusMsg(sourceLabel ? `恢复失败（${sourceLabel}）：${res.error}` : `恢复失败：${res.error}`);
      return;
    }
    onRestoreState(res.state);
    setImportText('');
    setSessionBackup(null);
    setStatusMsg(
      sourceLabel
        ? `已从文件「${sourceLabel}」恢复成功！历史 FSRS 记忆卡片、能量币与心愿记录已无损还原。`
        : '恢复成功！历史 FSRS 记忆卡片、能量币与心愿记录已无损还原。'
    );
  };

  const handleDownloadBackup = () => {
    const json = exportStateJson(state);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `g8-study-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    markBackupDone();
    setStatusMsg('已导出学习进度备份文件（JSON）并更新备份状态。建议每周日晚存一份防误清理。');
  };

  const handleCopyBackup = async () => {
    try {
      await navigator.clipboard.writeText(exportStateJson(state));
      markBackupDone();
      setStatusMsg('已复制完整 JSON 备份文本到剪贴板并更新备份状态，可粘贴到备忘录保存。');
    } catch (err) {
      console.warn('Backup copy failed:', err);
      setStatusMsg('剪贴板受限，请直接点击“下载备份 JSON 文件”。');
    }
  };

  const handleImportText = () => {
    applyImportedJson(importText);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (!content.trim()) {
        setStatusMsg(`恢复失败（${file.name}）：所选备份文件内容为空。`);
        inputEl.value = '';
        return;
      }
      applyImportedJson(content, file.name);
      inputEl.value = '';
    };
    reader.onerror = () => {
      console.warn('Backup file read failed:', reader.error);
      setStatusMsg(`读取文件「${file.name}」失败，请重试或改用下方粘贴 JSON 恢复。`);
      inputEl.value = '';
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <div data-testid="settings-backup">
      {statusMsg && (
        <div className="feedback-banner info" style={{ marginTop: 0, marginBottom: 14 }}>
          {statusMsg}
        </div>
      )}

      {!isStandalone && (
        <div
          className="card"
          role="note"
          data-testid="safari-standalone-banner"
          style={{
            background: '#eff6ff',
            borderColor: '#93c5fd',
            color: '#1e3a8a',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <Smartphone size={20} color="#2563eb" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 800, marginBottom: 4 }}>
                iPadOS Safari 7 天清理防护提示：建议「添加到主屏幕」
              </div>
              <p style={{ margin: 0, fontSize: '0.92em', lineHeight: 1.55 }}>
                当前是在普通浏览器标签页中打开的。iPadOS Safari 在连续 7 天未访问同一网页时，系统可能会自动清理本地缓存。建议家长点击 Safari 顶部工具栏的<strong>「分享」</strong>按钮 → 选择<strong>「添加到主屏幕」</strong>，之后从桌面图标进入即可享受系统官方的本地存储永久持久化豁免，且支持全屏断网学习。
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Eye size={20} color="#0f766e" /> 护眼显示与语音设置
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center' }}>
          <button
            className={`btn ${state.settings.largeText ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => onUpdateSettings({ largeText: !state.settings.largeText })}
          >
            {state.settings.largeText ? (
              <>
                <AppIcon name="check" size={16} />
                <span>当前：大字护眼模式（点击切标准）</span>
              </>
            ) : (
              '当前：标准字号（点击切大字护眼）'
            )}
          </button>
          <button
            className={`btn ${state.settings.soundEnabled ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => onUpdateSettings({ soundEnabled: !state.settings.soundEnabled })}
          >
            <Volume2 size={18} />
            {state.settings.soundEnabled ? '英语语音播报：已开启' : '英语语音播报：已静音'}
          </button>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
            朗读语速：
            <select
              value={state.settings.speechRate}
              onChange={(e) => onUpdateSettings({ speechRate: Number(e.target.value) })}
              style={{ minHeight: 40, padding: '4px 10px', borderRadius: 10, border: '1.5px solid #cbd5e1' }}
            >
              <option value={0.65}>0.65× 超慢清晰</option>
              <option value={0.85}>0.85× 推荐学习语速</option>
              <option value={1.0}>1.0× 常速</option>
            </select>
          </label>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>学习进度本地备份与恢复（防 Safari 清理缓存）</h3>
        <p style={{ color: 'var(--ink-sub)', marginTop: 0 }}>
          全部学习数据 100% 仅保存在本台 iPad 本地浏览器，不上传任何服务器。更换设备或防误删前请导出 JSON 备份：
        </p>

        <div
          role={backupHealth.needsBackup ? 'alert' : 'status'}
          data-testid="backup-health-banner"
          data-status={backupHealth.needsBackup ? 'warn' : 'ok'}
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            padding: '12px 14px',
            borderRadius: 12,
            marginBottom: 14,
            background: backupHealth.needsBackup ? '#fffbeb' : '#f0fdfa',
            border: backupHealth.needsBackup ? '1.5px solid #f59e0b' : '1.5px solid #99f6e4',
            color: backupHealth.needsBackup ? '#92400e' : '#115e59',
          }}
        >
          {backupHealth.needsBackup ? (
            <Clock size={19} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
          ) : (
            <CheckCircle2 size={19} color="#0f766e" style={{ flexShrink: 0, marginTop: 2 }} />
          )}
          <div>
            <div style={{ fontWeight: 800, marginBottom: 2 }}>{backupHealth.title}</div>
            <div style={{ fontSize: '0.9em', lineHeight: 1.5 }}>{backupHealth.detail}</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <button className="btn btn-primary" onClick={handleDownloadBackup}>
            <Download size={18} /> 下载备份 JSON 文件
          </button>
          <button className="btn btn-ghost" onClick={handleCopyBackup}>
            复制备份 JSON 文本
          </button>
        </div>

        <div
          style={{
            padding: '12px 14px',
            borderRadius: 12,
            border: '1.5px dashed #94a3b8',
            background: '#f8fafc',
            marginBottom: 14,
          }}
        >
          <label
            htmlFor="backup-file-input"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontWeight: 700,
              marginBottom: 8,
              color: 'var(--ink-main)',
              cursor: 'pointer',
            }}
          >
            <FileUp size={18} color="#0f766e" />
            <span>一键选择 JSON 备份文件恢复（推荐 iPad 家长直接选文件，无需手动复制粘贴）</span>
          </label>
          <input
            id="backup-file-input"
            type="file"
            accept=".json,application/json"
            data-testid="input-backup-file"
            onChange={handleFileImport}
            style={{
              display: 'block',
              width: '100%',
              minHeight: 40,
              fontSize: '0.92em',
            }}
          />
        </div>

        <textarea
          rows={4}
          className="text-input"
          style={{ minHeight: 100, fontFamily: 'ui-monospace, Consolas, monospace', fontSize: '0.85em' }}
          placeholder="也可在此直接粘贴历史备份 JSON 文本，再点下方恢复按钮"
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
        />
        <div style={{ marginTop: 10 }}>
          <button className="btn btn-amber" disabled={!importText.trim()} onClick={handleImportText}>
            <Upload size={18} /> 校验并恢复备份进度
          </button>
        </div>
      </div>

      <div className="card" style={{ background: '#fffbeb', borderColor: '#fcd34d' }}>
        <h3 style={{ marginTop: 0, display: 'flex', alignItems: 'center', gap: 8, color: '#92400e' }}>
          <ShieldAlert size={20} /> iPad 防分心＋防蓝牙键盘剧透 30 秒必做设置
        </h3>
        <ol style={{ paddingLeft: 22, margin: 0 }}>
          <li style={{ marginBottom: 6 }}>
            <strong>添加到主屏幕（离线 PWA）</strong>：用 iPad 自带 Safari 打开本页 → 点顶部“分享”图标 → 点【添加到主屏幕】→ 以后直接点桌面图标全屏学习（断网照用）。
          </li>
          <li style={{ marginBottom: 6 }}>
            <strong>关闭外接蓝牙键盘拼写剧透</strong>：iPad 设置 → 通用 → 键盘 → 硬件键盘 → 关闭【自动改正】【拼写检查】【预测文本】，防止打英语时系统直接把正确答案弹出来！
          </li>
          <li style={{ marginBottom: 6 }}>
            <strong>屏幕使用时间锁死白名单</strong>：设置独立 4 位家长密码 → 内容和隐私访问限制 → App Store 禁装/禁删 App；网页设为【仅限批准的网站】，只留本页域名、`basic.smartedu.cn`、`phet.colorado.edu`、`geogebra.org`，并卸载其他第三方浏览器与豆包/抖音。
          </li>
          <li>
            <strong>单 App 引导式访问</strong>：出门前打开桌面图标，连按 3 次电源键开启引导式访问，孩子在学习块内彻底无法切屏。
          </li>
        </ol>
      </div>
    </div>
  );
};
