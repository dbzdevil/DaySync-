import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { MasterGroup } from '../types/account';

interface MasterModalProps {
  open: boolean;
  editingMaster: MasterGroup | null;
  onClose: () => void;
  onSave: (name: string, masterId?: string) => void;
}

export function MasterModal({
  open,
  editingMaster,
  onClose,
  onSave,
}: MasterModalProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(editingMaster?.name ?? '');
    setError(null);
  }, [open, editingMaster]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a Master Name.');
      return;
    }
    onSave(trimmed, editingMaster?.id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="master-modal-title"
    >
      <div className="w-full max-w-sm bg-gradient-to-b from-[#232634]/95 to-[#161822]/98 backdrop-blur-2xl border border-white/[0.16] rounded-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.08]">
          <h2 id="master-modal-title" className="text-base font-semibold text-white">
            {editingMaster ? 'Rename Master Name' : 'Create Master Name'}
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
              htmlFor="master-name-input"
              className="block text-xs font-semibold text-slate-300 mb-1.5"
            >
              Master Name
            </label>
            <input
              id="master-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              placeholder="e.g. Marketing Pool"
              autoFocus
              className="w-full h-10 px-3 text-sm text-white placeholder:text-slate-500 bg-white/[0.06] border border-white/[0.14] rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.08]">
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
              {editingMaster ? 'Save Name' : 'Create Master'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
