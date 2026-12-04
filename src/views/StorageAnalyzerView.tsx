import React, { useMemo, useState } from 'react';
import { FolderSearch, Database, Trash2, ArrowUpDown } from 'lucide-react';
import { FileCategory, Language, ScanSummary, ScannedFileItem } from '../types';
import { getT } from '../i18n/translations';
import { formatBytes } from '../utils/formatters';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface StorageAnalyzerViewProps {
  lang: Language;
  files: ScannedFileItem[];
  scanSummary: ScanSummary | null;
  onPickFolder: () => void;
  onInitOpfs: () => void;
  onDeleteFiles: (targets: ScannedFileItem[]) => Promise<void>;
}

const CATEGORY_META: Array<{ key: FileCategory; color: string }> = [
  { key: 'images', color: '#0EA5E9' },
  { key: 'videos', color: '#A855F7' },
  { key: 'audio', color: '#F59E0B' },
  { key: 'documents', color: '#10B981' },
  { key: 'apks', color: '#EF4444' },
  { key: 'junk', color: '#06B6D4' },
  { key: 'others', color: '#64748B' },
];

type SortMode = 'size_desc' | 'name_asc' | 'date_desc';

export const StorageAnalyzerView: React.FC<StorageAnalyzerViewProps> = ({
  lang,
  files,
  scanSummary,
  onPickFolder,
  onInitOpfs,
  onDeleteFiles,
}) => {
  const t = getT(lang);
  const [selectedCategory, setSelectedCategory] = useState<FileCategory | 'all'>('all');
  const [sortMode, setSortMode] = useState<SortMode>('size_desc');
  const [pendingDelete, setPendingDelete] = useState<ScannedFileItem | null>(null);

  const totalBytes = scanSummary?.totalBytesScanned ?? 0;

  // Build SVG donut segments
  const segments = useMemo(() => {
    if (!scanSummary || totalBytes === 0) return [];
    const radius = 84;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;

    return CATEGORY_META.map((cat) => {
      const info = scanSummary.categoryTotals[cat.key];
      const fraction = info.bytes / totalBytes;
      const dashLength = fraction * circumference;
      const offset = -cumulative * circumference;
      const midAngle = (cumulative + fraction / 2) * 2 * Math.PI - Math.PI / 2;
      cumulative += fraction;

      return {
        key: cat.key,
        color: cat.color,
        bytes: info.bytes,
        count: info.count,
        percent: fraction * 100,
        dashArray: `${dashLength} ${circumference}`,
        dashOffset: offset,
        labelX: 110 + Math.cos(midAngle) * 84,
        labelY: 110 + Math.sin(midAngle) * 84,
      };
    }).filter((s) => s.bytes > 0);
  }, [scanSummary, totalBytes]);

  const filteredFiles = useMemo(() => {
    const list =
      selectedCategory === 'all'
        ? [...files]
        : files.filter((f) => f.category === selectedCategory);

    if (sortMode === 'size_desc') {
      list.sort((a, b) => b.size - a.size);
    } else if (sortMode === 'name_asc') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      list.sort((a, b) => b.lastModified - a.lastModified);
    }
    return list;
  }, [files, selectedCategory, sortMode]);

  if (!scanSummary || files.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t.storage.title}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.storage.subtitle}</p>
        </div>
        <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-8 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {t.storage.emptyDesc}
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
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-cyan-500 to-purple-600 px-4 py-2 text-sm font-semibold text-white hover:opacity-95 transition-opacity cursor-pointer"
            >
              <Database className="h-4 w-4" />
              {t.common.initSandbox}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t.storage.title}</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.storage.subtitle}</p>
      </div>

      {/* Donut Chart & Category Breakdown (matching reference geometry) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-6 flex flex-col items-center">
          <div className="relative flex items-center justify-center">
            <svg width="220" height="220" viewBox="0 0 220 220" role="img" aria-label={t.storage.title}>
              <circle
                cx="110"
                cy="110"
                r="84"
                fill="none"
                stroke="currentColor"
                strokeWidth="36"
                className="text-slate-100 dark:text-slate-800/70"
              />
              <g transform="rotate(-90 110 110)">
                {segments.map((seg) => (
                  <circle
                    key={seg.key}
                    cx="110"
                    cy="110"
                    r="84"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={selectedCategory === seg.key ? 40 : 36}
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                    className="transition-all duration-300 cursor-pointer"
                    onClick={() =>
                      setSelectedCategory((prev) => (prev === seg.key ? 'all' : seg.key))
                    }
                  />
                ))}
              </g>
              {segments.map(
                (seg) =>
                  seg.percent >= 8 && (
                    <text
                      key={`${seg.key}-lbl`}
                      x={seg.labelX}
                      y={seg.labelY}
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="fill-white text-[11px] font-semibold pointer-events-none tabular-nums"
                    >
                      {seg.percent.toFixed(1)}%
                    </text>
                  )
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                {formatBytes(totalBytes)}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {t.storage.totalUsed}
              </span>
            </div>
          </div>

          <div className="mt-6 w-full space-y-2.5">
            {CATEGORY_META.map((cat) => {
              const info = scanSummary.categoryTotals[cat.key];
              const active = selectedCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setSelectedCategory((prev) => (prev === cat.key ? 'all' : cat.key))}
                  className={`w-full min-h-[52px] flex items-center justify-between px-4 py-3 rounded-2xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-100 dark:bg-[#17233D] border-cyan-500/60'
                      : 'bg-slate-50 dark:bg-[#121C33] border-transparent hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="h-3.5 w-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
                      {t.storage.categories[cat.key]}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      ({info.count})
                    </span>
                  </div>
                  <span className="text-sm font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200 shrink-0">
                    {formatBytes(info.bytes)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Large File Explorer */}
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {t.storage.largeFiles}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {selectedCategory === 'all'
                  ? t.storage.allCategories
                  : t.storage.categories[selectedCategory]}{' '}
                · {filteredFiles.length} {t.common.files}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedCategory !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
                >
                  {t.storage.allCategories}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  setSortMode((m) =>
                    m === 'size_desc' ? 'date_desc' : m === 'date_desc' ? 'name_asc' : 'size_desc'
                  )
                }
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-cyan-500" />
                {sortMode === 'size_desc'
                  ? t.storage.sortBySize
                  : sortMode === 'date_desc'
                    ? t.storage.sortByDate
                    : t.storage.sortByName}
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[520px] overflow-y-auto">
            {filteredFiles.map((file) => (
              <div
                key={file.id}
                className="min-h-[64px] px-5 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {file.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {t.storage.categories[file.category]} · {file.path}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                    {formatBytes(file.size)}
                  </span>
                  {file.writable && (
                    <button
                      type="button"
                      onClick={() => setPendingDelete(file)}
                      aria-label={`${t.common.deleteSelected} ${file.name}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={t.junk.confirmTitle}
        message={
          pendingDelete
            ? `${pendingDelete.name} (${formatBytes(pendingDelete.size)})`
            : ''
        }
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (pendingDelete) {
            const target = pendingDelete;
            setPendingDelete(null);
            await onDeleteFiles([target]);
          }
        }}
      />
    </div>
  );
};
