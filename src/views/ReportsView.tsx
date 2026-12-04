import React, { useState } from 'react';
import { FileBarChart2, Trash2 } from 'lucide-react';
import { CleaningRecord, Language, ScanSummary } from '../types';
import { getT } from '../i18n/translations';
import { formatBytes, formatTimestamp } from '../utils/formatters';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface ReportsViewProps {
  lang: Language;
  scanSummary: ScanSummary | null;
  history: CleaningRecord[];
  onClearHistory: () => Promise<void>;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  lang,
  scanSummary,
  history,
  onClearHistory,
}) => {
  const t = getT(lang);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const totalRecoveredAllTime = history.reduce((acc, r) => acc + r.recoveredBytes, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t.reports.title}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.reports.subtitle}</p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            {t.reports.clearHistory}
          </button>
        )}
      </div>

      {/* Latest Scan Report */}
      {scanSummary && (
        <section className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-6">
          <div className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
            {scanSummary.sourceLabel} · {formatTimestamp(scanSummary.timestamp, lang)}
          </div>
          <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.junk.totalScanned}</div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {scanSummary.totalFilesScanned}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.junk.junkFound}</div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-cyan-600 dark:text-cyan-400">
                {scanSummary.junkFilesIdentified}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.junk.recoverable}</div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-purple-600 dark:text-purple-400">
                {formatBytes(scanSummary.recoverableBytes)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{t.reports.totalRecovered}</div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatBytes(totalRecoveredAllTime)}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Lifetime Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.reports.totalRecovered}</div>
          <div className="mt-1 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatBytes(totalRecoveredAllTime)}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">{t.reports.totalScans}</div>
          <div className="mt-1 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
            {history.length}
          </div>
        </div>
      </div>

      {/* Persistent History List */}
      {history.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-8 text-center">
          <FileBarChart2 className="h-10 w-10 mx-auto text-slate-400" />
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t.reports.noHistory}</p>
        </div>
      ) : (
        <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {history.map((item, index) => (
            <div
              key={item.id ?? `${item.timestamp}-${index}`}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
            >
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  {item.sourceLabel}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatTimestamp(item.timestamp, lang)} · {t.reports.scanned}: {item.totalFilesScanned} ·{' '}
                  {t.reports.junkFound}: {item.junkFilesIdentified} · {item.durationMs} ms
                </div>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-sm font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                  +{formatBytes(item.recoveredBytes)} {t.reports.recovered}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {item.filesDeleted} {t.common.files}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={confirmClearOpen}
        title={t.reports.clearHistory}
        message={t.reports.confirmClearHistory}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={async () => {
          setConfirmClearOpen(false);
          await onClearHistory();
        }}
      />
    </div>
  );
};
