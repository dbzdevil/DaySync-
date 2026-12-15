import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Check,
  Copy,
  Link2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { AppSettings } from '../types/task';
import { validateSyncUrl } from '../utils/syncLogic';

type SyncTab = 'json' | 'live';

interface SyncJsonColumnProps {
  sectionRef?: React.RefObject<HTMLElement | null>;
  settings: AppSettings;
  liveVaultCount: number;
  syncedEmailCount: number;
  onOpenVault: () => void;
  onClearEmailDirectory: () => void;
  onExportJson: () => void;
  onCopyJson: () => void;
  jsonCopied: boolean;
  onSyncRawJson: (rawJson: string, sourceLabel: string) => { ok: boolean; message: string };
  onSaveSyncConfig: (syncUrl: string, autoSyncMinutes: number) => void;
  onTriggerUrlSync: (urlOverride?: string) => Promise<{ ok: boolean; message: string }>;
  isSyncingUrl: boolean;
  onClearAllWorkspaceData?: () => void;
  appBuildVersion?: string;
  isCheckingAppUpdate?: boolean;
  updateStatusMessage?: string | null;
  onCheckAppUpdate?: () => Promise<void>;
}

export const SyncJsonColumn: React.FC<SyncJsonColumnProps> = ({
  sectionRef,
  settings,
  liveVaultCount,
  syncedEmailCount,
  onOpenVault,
  onClearEmailDirectory,
  onExportJson,
  onCopyJson,
  jsonCopied,
  onSyncRawJson,
  onSaveSyncConfig,
  onTriggerUrlSync,
  isSyncingUrl,
  onClearAllWorkspaceData,
  appBuildVersion,
  isCheckingAppUpdate = false,
  updateStatusMessage = null,
  onCheckAppUpdate,
}) => {
  const [activeTab, setActiveTab] = useState<SyncTab>('json');
  const [pasteText, setPasteText] = useState('');
  const [syncFeedback, setSyncFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [urlInput, setUrlInput] = useState(settings.syncUrl);
  const [intervalMinutes, setIntervalMinutes] = useState(settings.autoSyncMinutes);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setUrlInput(settings.syncUrl);
    setIntervalMinutes(settings.autoSyncMinutes);
  }, [settings.syncUrl, settings.autoSyncMinutes]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = onSyncRawJson(content, file.name);
      setSyncFeedback({ ok: result.ok, text: result.message });
    };
    reader.onerror = () => {
      setSyncFeedback({ ok: false, text: 'Could not read the selected JSON file.' });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePasteSync = () => {
    if (!pasteText.trim()) {
      setSyncFeedback({ ok: false, text: 'Paste JSON data first or upload a .json file.' });
      return;
    }
    const result = onSyncRawJson(pasteText, 'pasted JSON');
    setSyncFeedback({ ok: result.ok, text: result.message });
    if (result.ok) {
      setPasteText('');
    }
  };

  const handleLiveSyncSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateSyncUrl(urlInput);
    if (err) {
      setUrlError(err);
      setSyncFeedback(null);
      return;
    }
    setUrlError(null);
    const cleanedUrl = urlInput.trim();
    onSaveSyncConfig(cleanedUrl, intervalMinutes);
    const result = await onTriggerUrlSync(cleanedUrl);
    setSyncFeedback({ ok: result.ok, text: result.message });
  };

  const handlePointerMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const externalOnlyCount = Math.max(0, syncedEmailCount - liveVaultCount);

  return (
    <section
      ref={sectionRef}
      id="sync-json-panel"
      aria-labelledby="sync-json-heading"
      onMouseMove={handlePointerMove}
      className="apple-glass-card apple-spotlight rounded-2xl p-6 space-y-5"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-8 h-8 rounded-lg apple-icon-tile flex items-center justify-center text-[#B4BCFF] shrink-0">
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id="sync-json-heading"
              className="font-display text-lg font-bold text-white truncate"
            >
              Sync &amp; Backup
            </h2>
            <p className="text-[11px] text-slate-400 truncate">
              Full backup: Tasks, Emails, Masters, Alerts &amp; Settings
            </p>
          </div>
        </div>
      </div>

      {/* Live Vault Sync Status */}
      <div
        data-testid="synced-directory-summary"
        className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs apple-input border border-white/[0.1] rounded-xl"
      >
        <span className="text-emerald-300 font-mono tabular-nums truncate">
          {liveVaultCount} Vault {liveVaultCount === 1 ? 'email' : 'emails'} live-synced
          {externalOnlyCount > 0 ? ` · +${externalOnlyCount} external` : ''}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenVault}
            className="text-[11px] font-medium text-[#B4BCFF] hover:text-white transition-colors whitespace-nowrap"
          >
            Open Vault
          </button>
          {externalOnlyCount > 0 && (
            <button
              type="button"
              onClick={() => {
                onClearEmailDirectory();
                setSyncFeedback({ ok: true, text: 'Cleared externally imported email times.' });
              }}
              className="text-[11px] font-medium text-slate-400 hover:text-rose-300 transition-colors whitespace-nowrap"
            >
              Clear ext
            </button>
          )}
        </div>
      </div>

      {/* Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Sync options"
        className="grid grid-cols-2 gap-1 p-1 apple-segment-track rounded-xl"
      >
        {(
          [
            { id: 'json', label: 'JSON File' },
            { id: 'live', label: 'Live Sync URL' },
          ] as Array<{ id: SyncTab; label: string }>
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(tab.id);
                setSyncFeedback(null);
                setUrlError(null);
              }}
              className={`py-1.5 px-2 text-xs font-medium rounded-lg transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#7279FF] ${
                active
                  ? 'apple-segment-active text-white'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: JSON File Import & Export */}
      {activeTab === 'json' && (
        <div className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            aria-label="Upload JSON file to import"
            className="sr-only"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-white apple-btn-glass rounded-xl whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#7279FF]"
            >
              <ArrowUpFromLine className="w-3.5 h-3.5 text-[#B4BCFF]" aria-hidden="true" />
              Import JSON
            </button>

            <button
              type="button"
              onClick={onExportJson}
              title="Export everything: all tasks, masters, emails, renew dates, alerts & settings"
              className="inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-slate-200 apple-input hover:bg-white/[0.07] border border-white/[0.12] rounded-xl transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#7279FF] cursor-pointer"
            >
              <ArrowDownToLine className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
              Export All
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="paste-json-sync" className="text-xs font-medium text-slate-300">
                Paste backup JSON
              </label>
              <button
                type="button"
                onClick={onCopyJson}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-white transition-colors whitespace-nowrap"
              >
                {jsonCopied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    Copy JSON
                  </>
                )}
              </button>
            </div>

            <textarea
              id="paste-json-sync"
              rows={3}
              value={pasteText}
              onChange={(e) => {
                setPasteText(e.target.value);
                if (syncFeedback) setSyncFeedback(null);
              }}
              placeholder="Paste DayVault, Daily Workspace, or DayRecall JSON here..."
              className="w-full px-3 py-2 text-xs font-mono apple-input border border-white/[0.11] rounded-xl text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-[#7C83FF] resize-none"
            />

            <button
              type="button"
              onClick={handlePasteSync}
              className="w-full py-2.5 px-3 text-xs font-semibold text-white apple-btn-primary rounded-xl whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#7279FF]"
            >
              Sync JSON
            </button>
          </div>
        </div>
      )}

      {/* Tab 2: Live Auto-Sync Endpoint URL */}
      {activeTab === 'live' && (
        <form onSubmit={handleLiveSyncSubmit} className="space-y-3.5" noValidate>
          <p className="text-xs text-slate-400 leading-relaxed">
            Sync your Daily Workspace JSON link to keep email reset times updated automatically in the background.
          </p>

          <div>
            <label
              htmlFor="sync-url-input"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              External JSON URL
            </label>
            <div className="relative">
              <Link2
                className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="sync-url-input"
                type="url"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                placeholder="https://your-app.com/api/backup.json"
                aria-invalid={Boolean(urlError)}
                className={`w-full pl-9 pr-3 py-2 text-xs apple-input border rounded-xl text-white placeholder:text-slate-600 focus:outline-none focus:border-[#7C83FF] ${
                  urlError ? 'border-rose-500/80' : 'border-white/[0.11]'
                }`}
              />
            </div>
            {urlError && (
              <p role="alert" className="mt-1.5 text-xs text-rose-400">
                {urlError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="auto-sync-interval"
              className="text-xs font-medium text-slate-300 whitespace-nowrap"
            >
              Auto-sync
            </label>
            <select
              id="auto-sync-interval"
              value={intervalMinutes}
              onChange={(e) => setIntervalMinutes(Number(e.target.value))}
              className="px-2.5 py-1.5 text-xs apple-input border border-white/[0.11] rounded-lg text-slate-200 focus:outline-none focus:border-[#7C83FF]"
            >
              <option value={0}>Manual only</option>
              <option value={1}>Every 1 min</option>
              <option value={5}>Every 5 min</option>
              <option value={15}>Every 15 min</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={isSyncingUrl}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-white apple-btn-primary disabled:opacity-60 rounded-xl whitespace-nowrap"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isSyncingUrl ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {isSyncingUrl ? 'Syncing...' : 'Save & Sync Now'}
          </button>

          {settings.lastSyncedAt && (
            <p className="text-[11px] font-mono tabular-nums text-slate-500">
              Last synced:{' '}
              {new Date(settings.lastSyncedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          )}
        </form>
      )}

      {/* Sync Result Feedback */}
      {syncFeedback && (
        <p
          role="status"
          data-testid="sync-feedback"
          className={`text-xs leading-relaxed px-3 py-2 rounded-xl border ${
            syncFeedback.ok
              ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-300'
              : 'bg-rose-500/10 border-rose-400/25 text-rose-300'
          }`}
        >
          {syncFeedback.text}
        </p>
      )}

      {/* Push-to-Auto-Update Controls */}
      {onCheckAppUpdate && (
        <div className="pt-3 border-t border-white/[0.08] space-y-2">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 apple-input border border-white/[0.09] rounded-xl">
            <div className="min-w-0">
              <p className="text-xs font-medium text-white">Auto-update on push</p>
              <p data-testid="app-update-status" className="text-[11px] text-slate-400 truncate">
                {updateStatusMessage ||
                  `Active · ${appBuildVersion ? appBuildVersion.slice(0, 14) : 'latest'}`}
              </p>
            </div>
            <button
              type="button"
              data-testid="check-app-update-btn"
              onClick={() => void onCheckAppUpdate()}
              disabled={isCheckingAppUpdate}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium text-indigo-200 hover:text-white apple-btn-glass rounded-lg whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isCheckingAppUpdate ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isCheckingAppUpdate ? 'Checking...' : 'Check now'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Clean Slate Reset */}
      {onClearAllWorkspaceData && (
        <div className="pt-3 border-t border-white/[0.08]">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium text-rose-300/90 hover:text-rose-200 hover:bg-rose-500/10 border border-rose-500/20 rounded-xl transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear all local workspace data</span>
            </button>
          ) : (
            <div className="p-3 rounded-xl border border-rose-500/35 bg-rose-500/[0.08] space-y-2.5">
              <p className="text-xs text-rose-100 leading-relaxed">
                This will erase all saved tasks, masters, emails, and alerts from this browser.
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.08] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearAllWorkspaceData();
                    setConfirmReset(false);
                    setSyncFeedback({ ok: true, text: 'All local workspace data cleared.' });
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 rounded-lg cursor-pointer"
                >
                  Yes, clear all
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
