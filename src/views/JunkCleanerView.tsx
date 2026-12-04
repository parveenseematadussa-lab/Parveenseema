import React, { useMemo, useState } from 'react';
import { CheckSquare, Square, Trash2, FolderSearch, Database, CheckCircle2, Info } from 'lucide-react';
import { Language, ScanSummary, ScannedFileItem } from '../types';
import { getT } from '../i18n/translations';
import { formatBytes } from '../utils/formatters';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface JunkCleanerViewProps {
  lang: Language;
  files: ScannedFileItem[];
  scanSummary: ScanSummary | null;
  isScanning: boolean;
  scanProgress: { count: number; currentPath: string };
  lastCleanedResult: { count: number; bytes: number } | null;
  onScan: () => void;
  onPickFolder: () => void;
  onInitOpfs: () => void;
  onDeleteFiles: (selected: ScannedFileItem[]) => Promise<void>;
}

export const JunkCleanerView: React.FC<JunkCleanerViewProps> = ({
  lang,
  files,
  scanSummary,
  isScanning,
  scanProgress,
  lastCleanedResult,
  onScan,
  onPickFolder,
  onInitOpfs,
  onDeleteFiles,
}) => {
  const t = getT(lang);
  const junkFiles = useMemo(() => files.filter((f) => f.isJunkCandidate), [files]);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Sync default selection when junk files change
  React.useEffect(() => {
    setSelectedIds(new Set(junkFiles.filter((f) => f.writable).map((f) => f.id)));
  }, [junkFiles]);

  const selectedFiles = useMemo(
    () => junkFiles.filter((f) => selectedIds.has(f.id)),
    [junkFiles, selectedIds]
  );

  const selectedBytes = useMemo(
    () => selectedFiles.reduce((acc, f) => acc + f.size, 0),
    [selectedFiles]
  );

  const toggleItem = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllWritable = () => {
    setSelectedIds(new Set(junkFiles.filter((f) => f.writable).map((f) => f.id)));
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  const isReadOnly = scanSummary?.source === 'readonly';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t.junk.title}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.junk.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onScan}
            disabled={isScanning}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 via-cyan-500 to-purple-600 text-white text-sm font-semibold hover:opacity-95 transition-opacity disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {isScanning ? t.common.scanning : t.common.scanNow}
          </button>
        </div>
      </div>

      {/* Scanning Progress Bar */}
      {isScanning && (
        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-cyan-500/40 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200 mb-2">
            <span>{t.common.scanning}</span>
            <span className="tabular-nums">{scanProgress.count} {t.common.files}</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-purple-500 animate-pulse" />
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 truncate font-mono">
            {scanProgress.currentPath}
          </p>
        </div>
      )}

      {/* Real Recovered Space Banner */}
      {lastCleanedResult && lastCleanedResult.count > 0 && (
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-4 flex items-center gap-3 text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <p className="text-sm font-medium">
            {t.junk.cleanedSuccess
              .replace('{size}', formatBytes(lastCleanedResult.bytes))
              .replace('{count}', String(lastCleanedResult.count))}
          </p>
        </div>
      )}

      {/* Read-Only Platform Notice */}
      {isReadOnly && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 flex items-start gap-3 text-amber-800 dark:text-amber-300">
          <Info className="h-5 w-5 shrink-0 mt-0.5" />
          <p className="text-xs leading-relaxed">{t.common.readOnlyNotice}</p>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.junk.totalScanned}</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {scanSummary ? scanSummary.totalFilesScanned : 0}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.junk.junkFound}</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-cyan-600 dark:text-cyan-400">
            {junkFiles.length}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.junk.recoverable}</div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-purple-600 dark:text-purple-400">
            {formatBytes(junkFiles.reduce((acc, f) => acc + f.size, 0))}
          </div>
        </div>
      </div>

      {/* Review List or Empty State */}
      {junkFiles.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-8 text-center">
          <Trash2 className="h-10 w-10 mx-auto text-slate-400 dark:text-slate-500" />
          <h3 className="mt-3 text-lg font-semibold text-slate-900 dark:text-white">
            {t.junk.emptyTitle}
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {t.junk.emptyDesc}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onPickFolder}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <FolderSearch className="h-4 w-4 text-cyan-500" />
              {t.common.pickFolder}
            </button>
            <button
              type="button"
              onClick={onInitOpfs}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Database className="h-4 w-4 text-purple-400" />
              {t.common.initSandbox}
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.junk.reviewTitle}
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={selectAllWritable}
                className="min-h-[44px] px-3 py-1.5 text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
              >
                {t.common.selectAll}
              </button>
              <button
                type="button"
                onClick={deselectAll}
                className="min-h-[44px] px-3 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:underline cursor-pointer"
              >
                {t.common.deselectAll}
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {junkFiles.map((file) => {
              const checked = selectedIds.has(file.id);
              const reasonLabel = file.junkReason
                ? t.junk.reasons[file.junkReason]
                : t.junk.reasons.temp;

              return (
                <button
                  key={file.id}
                  type="button"
                  disabled={!file.writable}
                  onClick={() => toggleItem(file.id)}
                  className="w-full min-h-[64px] flex items-center gap-3.5 px-5 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <span className="text-cyan-600 dark:text-cyan-400 shrink-0">
                    {checked ? <CheckSquare className="h-5 w-5" /> : <Square className="h-5 w-5 text-slate-400" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {file.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {reasonLabel} · {file.path}
                    </div>
                  </div>
                  <div className="text-sm font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200 shrink-0">
                    {formatBytes(file.size)}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-5 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-50/60 dark:bg-[#0A1020]">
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
              className="min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 via-cyan-500 to-purple-600 text-white text-sm font-semibold hover:opacity-95 disabled:opacity-40 transition-opacity whitespace-nowrap cursor-pointer"
            >
              {t.common.deleteSelected} ({formatBytes(selectedBytes)})
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={t.junk.confirmTitle}
        message={t.junk.confirmBody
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
