import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Globe,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import type { Task, TaskVisualThemeId } from '../types/task';
import {
  buildFreePhotoSearchQuery,
  matchTaskVisualTheme,
  resolveTaskVisual,
  TASK_VISUAL_THEME_LIST,
} from '../utils/taskVisuals';
import { compressUploadedImage, fetchFreeWikipediaPhoto } from '../utils/wikiImageLookup';
import { TaskArtwork } from './TaskArtwork';

interface TaskVisualModalProps {
  task: Task | null;
  onClose: () => void;
  onSaveVisual: (
    taskId: string,
    update: { visualTheme?: TaskVisualThemeId; customImageUrl?: string }
  ) => void;
}

export const TaskVisualModal: React.FC<TaskVisualModalProps> = ({
  task,
  onClose,
  onSaveVisual,
}) => {
  const [selectedTheme, setSelectedTheme] = useState<TaskVisualThemeId | undefined>(undefined);
  const [customImageUrl, setCustomImageUrl] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'info' | 'error';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!task) return;
    setSelectedTheme(task.visualTheme);
    setCustomImageUrl(task.customImageUrl);
    setSearchQuery(buildFreePhotoSearchQuery(task.title));
    setStatusMessage(null);
    setSearching(false);
  }, [task]);

  useEffect(() => {
    if (!task) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [task, onClose]);

  if (!task) return null;

  const autoThemeId = matchTaskVisualTheme(task.title, task.notes);
  const resolved = resolveTaskVisual({
    title: task.title,
    notes: task.notes,
    visualTheme: selectedTheme,
    customImageUrl,
  });

  const handleThemePick = (themeId: TaskVisualThemeId) => {
    setSelectedTheme(themeId);
    setCustomImageUrl(undefined);
    setStatusMessage(null);
    onSaveVisual(task.id, { visualTheme: themeId, customImageUrl: undefined });
  };

  const handleResetAuto = () => {
    setSelectedTheme(undefined);
    setCustomImageUrl(undefined);
    setStatusMessage({
      type: 'info',
      text: `Restored automatic visual match (${resolveTaskVisual({ title: task.title, notes: task.notes }).theme.label}).`,
    });
    onSaveVisual(task.id, { visualTheme: undefined, customImageUrl: undefined });
  };

  const handleSearchFreeWebPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim() || task.title;
    if (!q) return;

    setSearching(true);
    setStatusMessage(null);
    const result = await fetchFreeWikipediaPhoto(q);
    setSearching(false);

    if (result) {
      setCustomImageUrl(result.imageUrl);
      onSaveVisual(task.id, { visualTheme: selectedTheme, customImageUrl: result.imageUrl });
      setStatusMessage({
        type: 'info',
        text: `Matched free editorial photo for "${result.pageTitle}".`,
      });
    } else {
      setStatusMessage({
        type: 'error',
        text: 'No free web photo found right now — pick any built-in theme below or upload an image.',
      });
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const dataUrl = await compressUploadedImage(file, 880);
      setCustomImageUrl(dataUrl);
      onSaveVisual(task.id, { visualTheme: selectedTheme, customImageUrl: dataUrl });
      setStatusMessage({ type: 'info', text: 'Custom photo saved to this task.' });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load that image file.',
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-visual-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl apple-glass-popover rounded-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl apple-icon-tile flex items-center justify-center text-[#B4BCFF] shrink-0">
              <ImageIcon className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="task-visual-modal-title"
                className="font-display text-base font-bold text-white truncate"
              >
                Task visual cover
              </h2>
              <p className="text-xs text-slate-400 truncate">{task.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close visual studio"
            className="p-2 text-slate-400 hover:text-white hover:bg-white/[0.08] rounded-xl transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Big Hero Preview */}
          <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-white/[0.14] bg-[#0A0D1C]">
            <TaskArtwork
              themeId={resolved.theme.id}
              customImageUrl={resolved.customImageUrl}
              taskTitle={task.title}
              alt={`Visual cover for ${task.title}`}
              className="w-full h-full"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#080B18]/90 via-[#080B18]/20 to-transparent"
            />
            <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-300">
                  {resolved.customImageUrl ? 'Custom photo' : resolved.theme.label}
                  {!resolved.customImageUrl && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span className="text-slate-400">{resolved.theme.subtitle}</span>
                    </>
                  )}
                </p>
                <p className="mt-0.5 font-display text-lg font-bold text-white truncate">
                  {task.title}
                </p>
              </div>
              {(selectedTheme || customImageUrl) && (
                <button
                  type="button"
                  onClick={handleResetAuto}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white apple-btn-glass rounded-xl whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Auto match
                </button>
              )}
            </div>
          </div>

          {/* Free Web Photo Lookup (Zero API Key) + Local Image Upload */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
            <form onSubmit={handleSearchFreeWebPhoto} className="sm:col-span-8 flex items-center gap-2">
              <label htmlFor="free-photo-query" className="sr-only">
                Search free Wikipedia photo
              </label>
              <input
                id="free-photo-query"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any topic (e.g. Bangladesh, Taj Mahal, Exam)..."
                className="flex-1 min-w-0 px-3 py-2 text-xs apple-input border border-white/[0.12] rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-[#7C83FF]"
              />
              <button
                type="submit"
                disabled={searching}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white apple-btn-primary rounded-xl whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {searching ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Find web photo
              </button>
            </form>

            <div className="sm:col-span-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="sr-only"
                aria-label="Upload custom task image"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 hover:text-white apple-btn-glass rounded-xl whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-[#B4BCFF]" aria-hidden="true" />
                Upload image
              </button>
            </div>
          </div>

          {statusMessage && (
            <p
              role="status"
              className={`text-xs ${
                statusMessage.type === 'error' ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {statusMessage.text}
            </p>
          )}

          {/* Built-in Zero-API Visual Themes Grid */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-semibold text-slate-300">
                Built-in topic visuals (works offline, no API needed)
              </h3>
              <span className="text-[11px] text-slate-500">
                Auto match: {resolveTaskVisual({ title: task.title, notes: task.notes }).theme.label}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {TASK_VISUAL_THEME_LIST.map((themeItem) => {
                const isSelected = !customImageUrl && resolved.theme.id === themeItem.id;
                const isAuto = themeItem.id === autoThemeId;
                return (
                  <button
                    key={themeItem.id}
                    type="button"
                    onClick={() => handleThemePick(themeItem.id)}
                    aria-pressed={isSelected}
                    className={`group relative h-20 rounded-xl overflow-hidden text-left border transition-all ${
                      isSelected
                        ? 'border-[#939BFF] ring-2 ring-[#7C83FF]/45 scale-[1.01]'
                        : 'border-white/[0.1] hover:border-white/[0.28]'
                    }`}
                  >
                    <TaskArtwork
                      themeId={themeItem.id}
                      taskTitle={task.title}
                      alt={themeItem.label}
                      className="w-full h-full group-hover:scale-105 transition-transform duration-300"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#070A16]/92 via-[#070A16]/35 to-transparent"
                    />
                    <div className="absolute inset-x-2.5 bottom-2 flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-white truncate">
                        {themeItem.label}
                        {isAuto ? ' · Auto' : ''}
                      </span>
                      {isSelected && (
                        <Check className="w-3.5 h-3.5 text-[#B4BCFF] shrink-0" aria-hidden="true" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
