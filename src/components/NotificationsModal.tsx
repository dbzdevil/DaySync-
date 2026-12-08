import React, { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Copy,
  KeyRound,
  Mail,
  RotateCcw,
  Send,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ResetAlert } from '../types/account';
import type { AppSettings } from '../types/task';
import type { BrowserNotificationPermission } from '../utils/notifications';
import { formatIstClockDateTime } from '../utils/resetLogic';
import { validateEmailInput } from '../utils/taskLogic';

interface NotificationsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  notificationPermission: BrowserNotificationPermission;
  resetAlerts: ResetAlert[];
  onMarkAllResetAlertsRead: () => void;
  onClearAllResetAlerts: () => void;
  onJumpToVaultEmail?: (email: string) => void;
  onSaveEmail: (email: string) => void;
  onRequestPushPermission: () => void;
  onTogglePushEnabled: () => void;
  onToggleSound: () => void;
  onSendTestNotification: () => void;
  onCopyDigest: () => void;
  digestCopied: boolean;
  mailtoHref: string;
  onResetDailyTasks: () => void;
}

type ModalTab = 'settings' | 'reset_alerts';

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  open,
  onClose,
  settings,
  notificationPermission,
  resetAlerts,
  onMarkAllResetAlertsRead,
  onClearAllResetAlerts,
  onJumpToVaultEmail,
  onSaveEmail,
  onRequestPushPermission,
  onTogglePushEnabled,
  onToggleSound,
  onSendTestNotification,
  onCopyDigest,
  digestCopied,
  mailtoHref,
  onResetDailyTasks,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('settings');
  const [emailInput, setEmailInput] = useState(settings.savedEmail);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const unreadResetCount = resetAlerts.filter((a) => !a.read).length;

  useEffect(() => {
    setEmailInput(settings.savedEmail);
  }, [settings.savedEmail]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSaveEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateEmailInput(emailInput, true);
    if (err) {
      setEmailError(err);
      setSavedNotice(false);
      return;
    }
    setEmailError(null);
    onSaveEmail(emailInput.trim());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const permissionText =
    notificationPermission === 'granted'
      ? settings.pushEnabled
        ? 'Browser push notifications are active for both tasks and Vault resets.'
        : 'Push notifications are paused.'
      : notificationPermission === 'denied'
        ? 'Browser notifications are blocked — in-app reminder popups are active.'
        : notificationPermission === 'unsupported'
          ? 'In-app push reminder banners are active.'
          : 'Enable browser notifications to get alerted even when switching tabs.';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-md"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md apple-glass-popover rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.09]">
          <h2 id="notifications-modal-title" className="font-display text-lg font-bold text-white">
            Alerts &amp; Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notifications settings"
            className="p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Segmented Modal Tabs */}
        <div className="px-6 pt-4">
          <div
            role="tablist"
            aria-label="Alerts and settings sections"
            className="grid grid-cols-2 gap-1 p-1 apple-segment-track rounded-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'settings'}
              onClick={() => setActiveTab('settings')}
              className={`py-1.5 px-2.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'settings'
                  ? 'apple-segment-active text-white'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              Push &amp; Email
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'reset_alerts'}
              onClick={() => setActiveTab('reset_alerts')}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                activeTab === 'reset_alerts'
                  ? 'apple-segment-active text-white'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <span>Reset Alerts</span>
              {unreadResetCount > 0 && (
                <span className="font-mono text-[11px] font-bold text-emerald-400 tabular-nums">
                  {unreadResetCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {activeTab === 'settings' ? (
          <div className="p-6 space-y-6">
            {/* Push Notifications Section */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Unified push &amp; sound alerts</h3>
                <button
                  type="button"
                  onClick={onToggleSound}
                  aria-label={settings.soundEnabled ? 'Mute alert sound' : 'Unmute alert sound'}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs text-slate-300 bg-white/[0.05] hover:bg-white/[0.09] rounded-lg transition-colors"
                >
                  {settings.soundEnabled ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-[#9EA6FF]" aria-hidden="true" />
                      Sound on
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                      Muted
                    </>
                  )}
                </button>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">{permissionText}</p>

              <div className="grid grid-cols-2 gap-2.5">
                {notificationPermission === 'default' ? (
                  <button
                    type="button"
                    onClick={onRequestPushPermission}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold text-white apple-btn-primary rounded-xl whitespace-nowrap"
                  >
                    <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                    Allow Push
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onTogglePushEnabled}
                    aria-pressed={settings.pushEnabled}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
                      settings.pushEnabled
                        ? 'apple-segment-active text-[#C4C9FF]'
                        : 'bg-white/[0.05] text-slate-400 border border-white/[0.08]'
                    }`}
                  >
                    {settings.pushEnabled ? (
                      <>
                        <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                        Alerts Active
                      </>
                    ) : (
                      <>
                        <BellOff className="w-3.5 h-3.5" aria-hidden="true" />
                        Alerts Paused
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onSendTestNotification}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-100 apple-btn-glass rounded-xl whitespace-nowrap"
                >
                  Send Test Alert
                </button>
              </div>
            </section>

            {/* Saved Reminder Email Section */}
            <section className="pt-5 border-t border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Default reminder email</h3>
                {savedNotice && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Saved
                  </span>
                )}
              </div>

              <form onSubmit={handleSaveEmail} className="space-y-2.5" noValidate>
                <div>
                  <label htmlFor="modal-reminder-email" className="sr-only">
                    Default reminder email address
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="modal-reminder-email"
                      type="email"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        if (emailError) setEmailError(null);
                      }}
                      placeholder="name@example.com"
                      className={`w-full pl-10 pr-3.5 py-2.5 text-sm apple-input border rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-[#7C83FF] ${
                        emailError ? 'border-rose-500/80' : 'border-white/[0.11]'
                      }`}
                    />
                  </div>
                  {emailError && (
                    <p role="alert" className="mt-1.5 text-xs text-rose-400">
                      {emailError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 text-xs font-semibold text-white apple-btn-primary rounded-xl"
                >
                  Save Reminder Email
                </button>
              </form>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <a
                  href={mailtoHref}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] rounded-xl transition-colors whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5 text-[#9EA6FF]" aria-hidden="true" />
                  Email Digest
                </a>
                <button
                  type="button"
                  onClick={onCopyDigest}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] rounded-xl transition-colors whitespace-nowrap"
                >
                  {digestCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      Copy Digest
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* Daily Routine Reset */}
            <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between gap-3">
              <span className="text-xs text-slate-400">
                Reset completed daily tasks for a fresh start
              </span>
              <button
                type="button"
                onClick={onResetDailyTasks}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset Daily
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-300">
                Email Vault limit reset log
              </span>
              <div className="flex items-center gap-1.5">
                {unreadResetCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllResetAlertsRead}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-indigo-300 hover:bg-white/[0.08] rounded-lg"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mark read</span>
                  </button>
                )}
                {resetAlerts.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearAllResetAlerts}
                    aria-label="Clear all reset alerts"
                    className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.07] rounded-xl border border-white/[0.09] bg-black/20">
              {resetAlerts.length === 0 ? (
                <div className="px-4 py-10 text-center text-xs text-slate-400">
                  No limit reset alerts triggered yet. You will be alerted immediately when any
                  Email Vault account hits its IST reset time.
                </div>
              ) : (
                resetAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`px-4 py-3 ${alert.read ? 'bg-transparent' : 'bg-emerald-500/[0.08]'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                        <KeyRound className="h-3 w-3" aria-hidden="true" />
                        Limit Reset
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {formatIstClockDateTime(alert.triggeredAt)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToVaultEmail?.(alert.email);
                        onClose();
                      }}
                      className="mt-1 block text-left text-sm font-medium text-white hover:text-indigo-200 truncate w-full"
                    >
                      {alert.email}
                    </button>
                    <p className="text-xs text-slate-400 truncate">
                      {alert.masterName} · {alert.taskName}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
