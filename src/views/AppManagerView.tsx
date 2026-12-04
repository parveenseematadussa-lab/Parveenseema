import React, { useMemo, useState } from 'react';
import { Layers, Trash2, ShieldAlert, Code2 } from 'lucide-react';
import { AppRoute, Language, ScannedFileItem } from '../types';
import { getT } from '../i18n/translations';
import { formatBytes } from '../utils/formatters';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface AppManagerViewProps {
  lang: Language;
  files: ScannedFileItem[];
  onDeleteFiles: (targets: ScannedFileItem[]) => Promise<void>;
  onNavigate: (route: AppRoute) => void;
}

export const AppManagerView: React.FC<AppManagerViewProps> = ({
  lang,
  files,
  onDeleteFiles,
  onNavigate,
}) => {
  const t = getT(lang);
  const apkFiles = useMemo(() => files.filter((f) => f.category === 'apks'), [files]);
  const [pendingDelete, setPendingDelete] = useState<ScannedFileItem | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t.apps.title}</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.apps.subtitle}</p>
      </div>

      {/* Honest Android Scoped Platform Explanation */}
      <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-start gap-3.5">
          <ShieldAlert className="h-5 w-5 text-cyan-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {t.apps.androidBridgeTitle}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {t.apps.androidBridgeDesc}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('android')}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-cyan-500 to-purple-600 px-4 py-2 text-xs font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer"
          >
            <Code2 className="h-4 w-4" />
            {t.nav.android}
          </button>
        </div>
      </div>

      {/* Real Scanned APK Installers */}
      <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t.apps.scannedApks}
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {apkFiles.length} {t.common.files}
          </span>
        </div>

        {apkFiles.length === 0 ? (
          <div className="p-8 text-center">
            <Layers className="h-9 w-9 mx-auto text-slate-400" />
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{t.apps.noApks}</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {apkFiles.map((apk) => (
              <div
                key={apk.id}
                className="min-h-[64px] px-5 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {apk.name}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {apk.path}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                    {formatBytes(apk.size)}
                  </span>
                  {apk.writable && (
                    <button
                      type="button"
                      onClick={() => setPendingDelete(apk)}
                      aria-label={`${t.common.deleteSelected} ${apk.name}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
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
