import React, { useState } from 'react';
import { Download, Upload, Eye, ShieldAlert, Volume2 } from 'lucide-react';
import type { AppStateV1 } from '../core/types';
import { exportStateJson, importStateJson } from '../core/storage';
import { AppIcon } from './AppIcon';

interface SettingsBackupProps {
  state: AppStateV1;
  onUpdateSettings: (patch: Partial<AppStateV1['settings']>) => void;
  onRestoreState: (next: AppStateV1) => void;
}

export const SettingsBackup: React.FC<SettingsBackupProps> = ({
  state,
  onUpdateSettings,
  onRestoreState,
}) => {
  const [importText, setImportText] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleDownloadBackup = () => {
    const json = exportStateJson(state);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `g8-study-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('已导出学习进度备份文件（JSON）。建议每周日晚存一份防误清理。');
  };

  const handleCopyBackup = async () => {
    try {
      await navigator.clipboard.writeText(exportStateJson(state));
      setStatusMsg('已复制完整 JSON 备份文本到剪贴板，可粘贴到备忘录保存。');
    } catch (err) {
      console.warn('Backup copy failed:', err);
      setStatusMsg('剪贴板受限，请直接点击“下载备份 JSON 文件”。');
    }
  };

  const handleImportText = () => {
    const res = importStateJson(importText);
    if (!res.ok) {
      setStatusMsg(`恢复失败：${res.error}`);
      return;
    }
    onRestoreState(res.state);
    setImportText('');
    setStatusMsg('恢复成功！历史 FSRS 记忆卡片、能量币与心愿记录已无损还原。');
  };

  return (
    <div data-testid="settings-backup">
      {statusMsg && (
        <div className="feedback-banner info" style={{ marginTop: 0, marginBottom: 14 }}>
          {statusMsg}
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
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <button className="btn btn-primary" onClick={handleDownloadBackup}>
            <Download size={18} /> 下载备份 JSON 文件
          </button>
          <button className="btn btn-ghost" onClick={handleCopyBackup}>
            复制备份 JSON 文本
          </button>
        </div>
        <textarea
          rows={4}
          className="text-input"
          style={{ minHeight: 100, fontFamily: 'ui-monospace, Consolas, monospace', fontSize: '0.85em' }}
          placeholder="若需恢复历史进度，请把备份 JSON 粘贴到这里，再点下方恢复按钮"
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
