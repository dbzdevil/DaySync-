import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { AppSettings } from '../types/task';
import { SyncJsonColumn } from './SyncJsonColumn';

interface SyncBackupModalProps {
  open: boolean;
  onClose: () => void;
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

export const SyncBackupModal: React.FC<SyncBackupModalProps> = ({
  open,
  onClose,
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
  isCheckingAppUpdate,
  updateStatusMessage,
  onCheckAppUpdate,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sync and Backup"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full sm:max-w-[460px] max-h-[88vh] sm:max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl apple-scroll-area">
        <div
          aria-hidden="true"
          className="sm:hidden w-10 h-1 rounded-full bg-white/25 mx-auto mt-2.5 mb-1 relative z-20"
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Sync and Backup"
          className="absolute top-3.5 sm:top-4 right-4 z-20 p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.08] rounded-lg transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <SyncJsonColumn
          settings={settings}
          liveVaultCount={liveVaultCount}
          syncedEmailCount={syncedEmailCount}
          onOpenVault={() => {
            onClose();
            onOpenVault();
          }}
          onClearEmailDirectory={onClearEmailDirectory}
          onExportJson={onExportJson}
          onCopyJson={onCopyJson}
          jsonCopied={jsonCopied}
          onSyncRawJson={onSyncRawJson}
          onSaveSyncConfig={onSaveSyncConfig}
          onTriggerUrlSync={onTriggerUrlSync}
          isSyncingUrl={isSyncingUrl}
          onClearAllWorkspaceData={onClearAllWorkspaceData}
          appBuildVersion={appBuildVersion}
          isCheckingAppUpdate={isCheckingAppUpdate}
          updateStatusMessage={updateStatusMessage}
          onCheckAppUpdate={onCheckAppUpdate}
        />
      </div>
    </div>
  );
};
