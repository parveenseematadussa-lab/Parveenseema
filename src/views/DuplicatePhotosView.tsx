import React, { useMemo, useState } from 'react';
import { Images, CheckSquare, Square, FolderSearch, Database } from 'lucide-react';
import { Language, ScanSummary, ScannedFileItem } from '../types';
import { getT } from '../i18n/translations';
import { formatBytes } from '../utils/formatters';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface DuplicatePhotosViewProps {
  lang: Language;
  scanSummary: ScanSummary | null;
  onPickFolder: () => void;
  onInitOpfs: () => void;
  onDeleteFiles: (targets: ScannedFileItem[]) => Promise<void>;
}

export const DuplicatePhotosView: React.FC<DuplicatePhotosViewProps> = ({
  lang,
  scanSummary,
  onPickFolder,
  onInitOpfs,
  onDeleteFiles,
}) => {
  const t = getT(lang);
  const groups = useMemo(() => scanSummary?.duplicateGroups ?? [], [scanSummary]);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Auto-select duplicate copies (index >= 1) while preserving index 0 original
  React.useEffect(() => {
    const initial = new Set<string>();
    for (const group of groups) {
      group.files.slice(1).forEach((f) => {
        if (f.writable) initial.add(f.id);
      });
    }
    setSelectedIds(initial);
  }, [groups]);

  const allDuplicateCopies = useMemo(() => {
    const map = new Map<string, ScannedFileItem>();
    for (const g of groups) {
      for (const f of g.files) {
        map.set(f.id, f);
      }
    }
    return map;
  }, [groups]);

  const selectedFiles = useMemo(
    () =>
      Array.from(selectedIds)
        .map((id) => allDuplicateCopies.get(id))
        .filter((item): item is ScannedFileItem => Boolean(item)),
    [selectedIds, allDuplicateCopies]
  );

  const selectedBytes = selectedFiles.reduce((acc, f) => acc + f.size, 0);
  const totalWasted = groups.reduce((acc, g) => acc + g.wastedBytes, 0);

  const toggleId = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const autoSelectCopies = () => {
    const next = new Set<string>();
    for (const group of groups) {
      group.files.slice(1).forEach((f) => {
        if (f.writable) next.add(f.id);
      });
    }
    setSelectedIds(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t.duplicates.title}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {t.duplicates.subtitle}
          </p>
        </div>
        {groups.length > 0 && (
          <button
            type="button"
            onClick={autoSelectCopies}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            {t.duplicates.selectCopies}
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.duplicates.groupsFound}</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {groups.length}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.duplicates.wastedSpace}</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-purple-600 dark:text-purple-400">
            {formatBytes(totalWasted)}
          </div>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-8 text-center">
          <Images className="h-10 w-10 mx-auto text-slate-400" />
          <h3 className="mt-3 text-lg font-semibold text-slate-900 dark:text-white">
            {t.duplicates.emptyTitle}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {t.duplicates.emptyDesc}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onPickFolder}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <FolderSearch className="h-4 w-4 text-cyan-500" />
              {t.common.pickFolder}
            </button>
            <button
              type="button"
              onClick={onInitOpfs}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-800 px-4 py-2 text-sm font-medium text-white cursor-pointer"
            >
              <Database className="h-4 w-4 text-purple-400" />
              {t.common.initSandbox}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <div
              key={group.hash}
              className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate max-w-xs sm:max-w-md">
                  SHA-256: {group.hash.slice(0, 20)}...
                </div>
                <div className="text-xs font-semibold tabular-nums text-cyan-600 dark:text-cyan-400">
                  {group.files.length} {t.common.files} · {formatBytes(group.sizeEach)} each
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {group.files.map((file, idx) => {
                  const isOriginal = idx === 0;
                  const checked = selectedIds.has(file.id);

                  return (
                    <div
                      key={file.id}
                      className="rounded-2xl bg-slate-50 dark:bg-[#131E36] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col"
                    >
                      <div className="relative aspect-[4/3] bg-slate-900/50 flex items-center justify-center overflow-hidden">
                        {file.previewUrl ? (
                          <img
                            src={file.previewUrl}
                            alt={file.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Images className="h-8 w-8 text-slate-500" />
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!file.writable}
                        onClick={() => toggleId(file.id)}
                        className="min-h-[56px] p-3 flex items-center gap-3 text-left disabled:opacity-60 cursor-pointer"
                      >
                        <span className="shrink-0">
                          {checked ? (
                            <CheckSquare className="h-5 w-5 text-cyan-500" />
                          ) : (
                            <Square className="h-5 w-5 text-slate-400" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {file.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
                            {isOriginal ? t.duplicates.keepOriginal : formatBytes(file.size)}
                          </div>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">
              {selectedFiles.length} {t.common.selected} ·{' '}
              <span className="font-semibold text-slate-900 dark:text-white">
                {formatBytes(selectedBytes)}
              </span>
            </div>
            <button
              type="button"
              disabled={selectedFiles.length === 0}
              onClick={() => setConfirmOpen(true)}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-cyan-500 to-purple-600 text-white text-sm font-semibold hover:opacity-95 disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              {t.common.deleteSelected} ({formatBytes(selectedBytes)})
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={t.junk.confirmTitle}
        message={t.duplicates.confirmDelete
          .replace('{count}', String(selectedFiles.length))
          .replace('{size}', formatBytes(selectedBytes))}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={async () => {
          setConfirmOpen(false);
          await onDeleteFiles(selectedFiles);
        }}
      />
    </div>
  );
};
