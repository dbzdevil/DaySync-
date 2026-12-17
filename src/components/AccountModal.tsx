import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { AssignmentStatus, EmailAccount, MasterGroup } from '../types/account';
import {
  addOneMonthIstDateStr,
  buildRenewIsoFromIstDate,
  computeNextDailyIstOccurrence,
  formatRenewDateLabel,
  getDefaultRenewIstDateStr,
  getRenewIstDateStr,
} from '../utils/resetLogic';
import { IstTimePicker } from './IstTimePicker';

interface AccountModalProps {
  open: boolean;
  editingAccount: EmailAccount | null;
  masters: MasterGroup[];
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    masterName: string;
    email: string;
    taskName: string;
    assignment: AssignmentStatus;
    alertEnabled: boolean;
    resetAt: string;
    renewAt: string | null;
  }) => void;
}

export function AccountModal({
  open,
  editingAccount,
  masters,
  onClose,
  onSave,
}: AccountModalProps) {
  const [masterName, setMasterName] = useState('');
  const [email, setEmail] = useState('');
  const [taskName, setTaskName] = useState('');
  const [assignment, setAssignment] = useState<AssignmentStatus>('assigned');
  const [alertEnabled, setAlertEnabled] = useState(true);
  const [resetIso, setResetIso] = useState(() =>
    computeNextDailyIstOccurrence(7, 0, 'PM', Date.now()),
  );
  const [renewDateStr, setRenewDateStr] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingAccount) {
      const m = masters.find((item) => item.id === editingAccount.masterId);
      setMasterName(m?.name ?? '');
      setEmail(editingAccount.email);
      setTaskName(editingAccount.taskName);
      setAssignment(editingAccount.assignment ?? 'assigned');
      setAlertEnabled(editingAccount.alertEnabled !== false);
      setResetIso(editingAccount.resetAt);
      setRenewDateStr(getRenewIstDateStr(editingAccount.renewAt));
    } else {
      setMasterName(masters[0]?.name ?? '');
      setEmail('');
      setTaskName('');
      setAssignment('assigned');
      setAlertEnabled(true);
      setResetIso(computeNextDailyIstOccurrence(7, 0, 'PM', Date.now()));
      setRenewDateStr(addOneMonthIstDateStr(Date.now()));
    }
  }, [open, editingAccount, masters]);

  if (!open) {
    return null;
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedMaster = masterName.trim();
    const trimmedEmail = email.trim();
    const trimmedTask = taskName.trim();

    if (!trimmedMaster) {
      setError('Master Name is required.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!trimmedTask) {
      setError('Task Name is required.');
      return;
    }

    onSave({
      id: editingAccount?.id,
      masterName: trimmedMaster,
      email: trimmedEmail,
      taskName: trimmedTask,
      assignment,
      alertEnabled,
      resetAt: resetIso,
      renewAt: renewDateStr.trim() ? buildRenewIsoFromIstDate(renewDateStr.trim()) : null,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="w-full max-w-md bg-gradient-to-b from-[#232634]/95 to-[#161822]/98 backdrop-blur-2xl border border-white/[0.16] rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
          <h2 id="account-modal-title" className="text-base font-semibold text-white">
            {editingAccount ? 'Edit Email Task' : 'Add Email Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.08]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="modal-master"
              className="block text-xs font-semibold text-slate-300 mb-1.5"
            >
              Master Name
            </label>
            <input
              id="modal-master"
              list="modal-master-options"
              type="text"
              value={masterName}
              onChange={(e) => setMasterName(e.target.value)}
              placeholder="e.g. AI Workspace"
              className="w-full h-10 px-3 text-sm text-white placeholder:text-slate-500 bg-white/[0.06] border border-white/[0.14] rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <datalist id="modal-master-options">
              {masters.map((m) => (
                <option key={m.id} value={m.name} />
              ))}
            </datalist>
          </div>

          <div>
            <label
              htmlFor="modal-email"
              className="block text-xs font-semibold text-slate-300 mb-1.5"
            >
              Email
            </label>
            <input
              id="modal-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full h-10 px-3 text-sm text-white placeholder:text-slate-500 bg-white/[0.06] border border-white/[0.14] rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="modal-task"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Task Name
              </label>
              <input
                id="modal-task"
                type="text"
                value={taskName}
                onChange={(e) => setTaskName(e.target.value)}
                placeholder="e.g. Deep Research Prompts"
                className="w-full h-10 px-3 text-sm text-white placeholder:text-slate-500 bg-white/[0.06] border border-white/[0.14] rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>

            <div>
              <label
                htmlFor="modal-assignment"
                className="block text-xs font-semibold text-slate-300 mb-1.5"
              >
                Work Status
              </label>
              <select
                id="modal-assignment"
                value={assignment}
                onChange={(e) => setAssignment(e.target.value as AssignmentStatus)}
                className="w-full h-10 px-2.5 text-sm text-white bg-white/[0.07] border border-white/[0.14] rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400"
              >
                <option value="assigned" className="bg-[#181B26] text-slate-100">
                  Assigned
                </option>
                <option value="none" className="bg-[#181B26] text-slate-100">
                  No
                </option>
                <option value="done" className="bg-[#181B26] text-slate-100">
                  Done
                </option>
                <option value="limit_end" className="bg-[#181B26] text-rose-200">
                  Limit End
                </option>
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-300 mb-1.5">
              Fixed Daily Reset Time (12-hr IST)
            </span>
            <IstTimePicker
              valueIso={resetIso}
              onChangeIso={setResetIso}
              idPrefix="modal-account"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="modal-renew-date"
                className="block text-xs font-semibold text-slate-300"
              >
                Limit Renew Date (Optional)
              </label>
              {renewDateStr ? (
                <button
                  type="button"
                  onClick={() => setRenewDateStr('')}
                  className="text-[11px] font-medium text-rose-300 hover:text-rose-200 cursor-pointer"
                >
                  Clear date
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setRenewDateStr(
                      getDefaultRenewIstDateStr(editingAccount?.createdAt, Date.now()),
                    )
                  }
                  className="text-[11px] font-medium text-amber-300 hover:text-amber-200 cursor-pointer"
                >
                  +1 mo (
                  {formatRenewDateLabel(
                    buildRenewIsoFromIstDate(
                      getDefaultRenewIstDateStr(editingAccount?.createdAt, Date.now()),
                    ) ?? '',
                    Date.now(),
                  )}
                  )
                </button>
              )}
            </div>
            <input
              id="modal-renew-date"
              type="date"
              value={renewDateStr}
              onChange={(e) => setRenewDateStr(e.target.value)}
              className="w-full h-10 px-3 text-sm font-mono text-white bg-white/[0.06] border border-white/[0.14] rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 [color-scheme:dark]"
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Auto-clears Limit End and restores this account to active when this date arrives.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={alertEnabled}
              onChange={(e) => setAlertEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-white/25 bg-white/[0.06] accent-indigo-500 cursor-pointer"
            />
            <span>Enable reset alerts for this email</span>
          </label>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white hover:bg-white/[0.08] rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-[#8B5CF6] via-[#6366F1] to-[#38BDF8] hover:brightness-110 border border-white/25 rounded-xl shadow-[0_0_20px_rgba(139,92,246,0.4)] transition-all"
            >
              {editingAccount ? 'Save Changes' : 'Add Email'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

