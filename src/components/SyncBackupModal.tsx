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
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-[460px] max-h-[90vh] overflow-y-auto rounded-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Sync and Backup"
          className="absolute top-4 right-4 z-20 p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.08] rounded-lg transition-colors cursor-pointer"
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
        />
      </div>
    </div>
  );
};
