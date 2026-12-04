import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Battery,
  Code2,
  Cpu,
  FileBarChart2,
  HardDrive,
  Home,
  Images,
  Layers,
  Settings,
  Trash2,
} from 'lucide-react';
import {
  AppRoute,
  CleaningRecord,
  DeviceTelemetry,
  Language,
  ScanSummary,
  ScannedFileItem,
  ThemeMode,
} from './types';
import { getT } from './i18n/translations';
import { collectDeviceTelemetry } from './services/deviceTelemetry';
import {
  buildSummaryFromFiles,
  deleteScannedFiles,
  getOrInitOpfsRoot,
  resetAndSeedOpfsSandbox,
  revokePreviewUrls,
  scanDirectoryHandle,
  scanFileList,
  supportsFileSystemAccessPicker,
} from './services/fileScanner';
import {
  clearAllCleaningRecords,
  getAllCleaningRecords,
  insertCleaningRecord,
} from './services/historyDb';
import { HomeDashboardView } from './views/HomeDashboardView';
import { JunkCleanerView } from './views/JunkCleanerView';
import { StorageAnalyzerView } from './views/StorageAnalyzerView';
import { DuplicatePhotosView } from './views/DuplicatePhotosView';
import { BatteryMonitorView } from './views/BatteryMonitorView';
import { DeviceMonitorView } from './views/DeviceMonitorView';
import { AppManagerView } from './views/AppManagerView';
import { ReportsView } from './views/ReportsView';
import { SettingsView } from './views/SettingsView';
import { AndroidProjectView } from './views/AndroidProjectView';

const INITIAL_TELEMETRY: DeviceTelemetry = {
  storageUsedBytes: null,
  storageQuotaBytes: null,
  storagePercent: null,
  storageSupported: false,
  ramGb: null,
  jsHeapUsedMb: null,
  jsHeapLimitMb: null,
  batteryLevel: null,
  batteryCharging: null,
  batteryChargingTimeSec: null,
  batteryDischargingTimeSec: null,
  batterySupported: false,
  batteryTempCelsius: null,
  cpuCores: null,
  platform: 'Web',
  deviceModel: 'Device',
  osVersion: 'OS',
  screenResolution: '—',
  pixelRatio: 1,
  isOnline: true,
};

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('pc2027_lang');
    return saved === 'hi' ? 'hi' : 'en';
  });
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('pc2027_theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const [route, setRoute] = useState<AppRoute>('dashboard');

  const [telemetry, setTelemetry] = useState<DeviceTelemetry>(INITIAL_TELEMETRY);
  const [files, setFiles] = useState<ScannedFileItem[]>([]);
  const [scanSummary, setScanSummary] = useState<ScanSummary | null>(null);
  const [activeDirHandle, setActiveDirHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState({ count: 0, currentPath: '' });
  const [history, setHistory] = useState<CleaningRecord[]>([]);
  const [lastCleanedResult, setLastCleanedResult] = useState<{ count: number; bytes: number } | null>(
    null
  );
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const filesRef = useRef<ScannedFileItem[]>([]);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  useEffect(() => {
    return () => {
      revokePreviewUrls(filesRef.current);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('pc2027_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('pc2027_theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const refreshTelemetry = useCallback(async () => {
    const next = await collectDeviceTelemetry();
    setTelemetry(next);
  }, []);

  const refreshHistory = useCallback(async () => {
    const rows = await getAllCleaningRecords();
    setHistory(rows);
  }, []);

  useEffect(() => {
    refreshTelemetry();
    refreshHistory();
  }, [refreshTelemetry, refreshHistory]);

  const replaceScanResults = useCallback(
    (nextFiles: ScannedFileItem[], nextSummary: ScanSummary) => {
      revokePreviewUrls(filesRef.current);
      setFiles(nextFiles);
      setScanSummary(nextSummary);
    },
    []
  );

  const handleInitOpfsAndScan = useCallback(async () => {
    setErrorBanner(null);
    setIsScanning(true);
    setLastCleanedResult(null);
    try {
      const opfsDir = await getOrInitOpfsRoot(true);
      setActiveDirHandle(opfsDir);
      const { files: scanned, summary } = await scanDirectoryHandle(
        opfsDir,
        'opfs',
        true,
        (count, currentPath) => setScanProgress({ count, currentPath })
      );
      replaceScanResults(scanned, summary);
      await refreshTelemetry();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to access local OPFS storage.');
    } finally {
      setIsScanning(false);
    }
  }, [replaceScanResults, refreshTelemetry]);

  const handleResetOpfs = useCallback(async () => {
    setErrorBanner(null);
    setIsScanning(true);
    setLastCleanedResult(null);
    try {
      const opfsDir = await resetAndSeedOpfsSandbox();
      setActiveDirHandle(opfsDir);
      const { files: scanned, summary } = await scanDirectoryHandle(
        opfsDir,
        'opfs',
        true,
        (count, currentPath) => setScanProgress({ count, currentPath })
      );
      replaceScanResults(scanned, summary);
      await refreshTelemetry();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to reset OPFS test storage.');
    } finally {
      setIsScanning(false);
    }
  }, [replaceScanResults, refreshTelemetry]);

  const handlePickFolder = useCallback(async () => {
    setErrorBanner(null);
    setLastCleanedResult(null);

    if (supportsFileSystemAccessPicker()) {
      try {
        const picker = (window as unknown as {
          showDirectoryPicker: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
        }).showDirectoryPicker;
        const handle = await picker({ mode: 'readwrite' });
        setIsScanning(true);
        setActiveDirHandle(handle);
        const { files: scanned, summary } = await scanDirectoryHandle(
          handle,
          'fsa',
          true,
          (count, currentPath) => setScanProgress({ count, currentPath })
        );
        replaceScanResults(scanned, summary);
        await refreshTelemetry();
        setIsScanning(false);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // In cross-origin iframe previews, showDirectoryPicker throws SecurityError; fall back cleanly to webkitdirectory input
      }
    }

    folderInputRef.current?.click();
  }, [replaceScanResults, refreshTelemetry]);

  const handleFolderInputChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const list = e.target.files;
      if (!list || list.length === 0) return;
      setIsScanning(true);
      setActiveDirHandle(null);
      setLastCleanedResult(null);
      try {
        const { files: scanned, summary } = await scanFileList(list, (count, currentPath) =>
          setScanProgress({ count, currentPath })
        );
        replaceScanResults(scanned, summary);
        await refreshTelemetry();
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : 'Directory scan failed.');
      } finally {
        setIsScanning(false);
        e.target.value = '';
      }
    },
    [replaceScanResults, refreshTelemetry]
  );

  const handleRescanActive = useCallback(async () => {
    if (activeDirHandle && scanSummary) {
      setIsScanning(true);
      setLastCleanedResult(null);
      try {
        const { files: scanned, summary } = await scanDirectoryHandle(
          activeDirHandle,
          scanSummary.source === 'fsa' ? 'fsa' : 'opfs',
          true,
          (count, currentPath) => setScanProgress({ count, currentPath })
        );
        replaceScanResults(scanned, summary);
        await refreshTelemetry();
      } finally {
        setIsScanning(false);
      }
    } else {
      await handleInitOpfsAndScan();
    }
  }, [activeDirHandle, scanSummary, replaceScanResults, refreshTelemetry, handleInitOpfsAndScan]);

  const handleOneTapClean = useCallback(async () => {
    await handleRescanActive();
    setRoute('junk');
  }, [handleRescanActive]);

  const handleDeleteFiles = useCallback(
    async (targets: ScannedFileItem[]) => {
      if (targets.length === 0) return;
      const start = performance.now();
      const { deletedIds, recoveredBytes } = await deleteScannedFiles(targets);
      const deletedSet = new Set(deletedIds);

      const remaining = filesRef.current.filter((f) => !deletedSet.has(f.id));
      const previousSummary = scanSummary;
      const nextSummary = buildSummaryFromFiles(
        remaining,
        previousSummary?.source ?? 'opfs',
        previousSummary?.sourceLabel ?? 'OPFS Local Sandbox',
        previousSummary?.durationMs ?? 1
      );

      setFiles(remaining);
      setScanSummary(nextSummary);
      setLastCleanedResult({ count: deletedIds.length, bytes: recoveredBytes });

      if (deletedIds.length > 0) {
        await insertCleaningRecord({
          timestamp: Date.now(),
          scanType: 'smart_junk',
          sourceLabel: previousSummary?.sourceLabel ?? 'Local Storage',
          totalFilesScanned: previousSummary?.totalFilesScanned ?? remaining.length + deletedIds.length,
          junkFilesIdentified: previousSummary?.junkFilesIdentified ?? deletedIds.length,
          recoverableBytes: previousSummary?.recoverableBytes ?? recoveredBytes,
          recoveredBytes,
          filesDeleted: deletedIds.length,
          durationMs: Math.max(1, Math.round(performance.now() - start)),
        });
        await refreshHistory();
        await refreshTelemetry();
      }
    },
    [scanSummary, refreshHistory, refreshTelemetry]
  );

  const handleClearHistory = useCallback(async () => {
    await clearAllCleaningRecords();
    await refreshHistory();
  }, [refreshHistory]);

  const t = getT(lang);

  const navItems: Array<{ route: AppRoute; label: string; icon: React.ReactNode }> = [
    { route: 'dashboard', label: t.nav.dashboard, icon: <Home className="h-5 w-5" /> },
    { route: 'junk', label: t.nav.junk, icon: <Trash2 className="h-5 w-5" /> },
    { route: 'storage', label: t.nav.storage, icon: <HardDrive className="h-5 w-5" /> },
    { route: 'duplicates', label: t.nav.duplicates, icon: <Images className="h-5 w-5" /> },
    { route: 'battery', label: t.nav.battery, icon: <Battery className="h-5 w-5" /> },
    { route: 'device', label: t.nav.device, icon: <Cpu className="h-5 w-5" /> },
    { route: 'apps', label: t.nav.apps, icon: <Layers className="h-5 w-5" /> },
    { route: 'reports', label: t.nav.reports, icon: <FileBarChart2 className="h-5 w-5" /> },
    { route: 'android', label: t.nav.android, icon: <Code2 className="h-5 w-5" /> },
    { route: 'settings', label: t.nav.settings, icon: <Settings className="h-5 w-5" /> },
  ];

  const mobileBottomTabs = navItems.slice(0, 5);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#060B17] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Hidden webkitdirectory input fallback */}
      <input
        ref={folderInputRef}
        type="file"
        className="hidden"
        webkitdirectory=""
        multiple
        onChange={handleFolderInputChange}
      />

      {/* Compact Top Bar (Three-Zone Contract) */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#060B17]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setRoute('dashboard')}
            className="font-display text-base sm:text-lg font-extrabold tracking-tight bg-gradient-to-r from-blue-500 via-cyan-400 to-purple-500 bg-clip-text text-transparent whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.appName}
          </button>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => setRoute('dashboard')}
              className={`whitespace-nowrap shrink-0 hover:text-cyan-500 transition-colors cursor-pointer ${
                route === 'dashboard' ? 'text-cyan-500 font-semibold' : ''
              }`}
            >
              {t.nav.dashboard}
            </button>
            <button
              type="button"
              onClick={() => setRoute('junk')}
              className={`whitespace-nowrap shrink-0 hover:text-cyan-500 transition-colors cursor-pointer ${
                route === 'junk' ? 'text-cyan-500 font-semibold' : ''
              }`}
            >
              {t.nav.junk}
            </button>
            <button
              type="button"
              onClick={() => setRoute('storage')}
              className={`whitespace-nowrap shrink-0 hover:text-cyan-500 transition-colors cursor-pointer ${
                route === 'storage' ? 'text-cyan-500 font-semibold' : ''
              }`}
            >
              {t.nav.storage}
            </button>
            <button
              type="button"
              onClick={() => setRoute('duplicates')}
              className={`whitespace-nowrap shrink-0 hover:text-cyan-500 transition-colors cursor-pointer ${
                route === 'duplicates' ? 'text-cyan-500 font-semibold' : ''
              }`}
            >
              {t.nav.duplicates}
            </button>
            <button
              type="button"
              onClick={() => setRoute('reports')}
              className={`whitespace-nowrap shrink-0 hover:text-cyan-500 transition-colors cursor-pointer ${
                route === 'reports' ? 'text-cyan-500 font-semibold' : ''
              }`}
            >
              {t.nav.reports}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'en' ? 'hi' : 'en'))}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-cyan-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lang === 'en' ? 'हिन्दी' : 'English'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Shell: Sidebar on Desktop + Scrollable Canvas */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-20 rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-3 space-y-1">
          {navItems.map((item) => {
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => setRoute(item.route)}
                className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-blue-600/15 via-cyan-500/15 to-purple-600/15 text-cyan-600 dark:text-cyan-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className={active ? 'text-cyan-500' : 'text-slate-400'}>{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Active View Content */}
        <main className="lg:col-span-9 min-w-0">
          {errorBanner && (
            <div className="mb-5 rounded-2xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-600 dark:text-rose-300 flex items-center justify-between gap-3">
              <span>{errorBanner}</span>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                className="text-xs font-semibold underline shrink-0 cursor-pointer"
              >
                {t.common.cancel}
              </button>
            </div>
          )}

          {route === 'dashboard' && (
            <HomeDashboardView
              lang={lang}
              telemetry={telemetry}
              scanSummary={scanSummary}
              isScanning={isScanning}
              scanProgress={scanProgress}
              onRunOneTapClean={handleOneTapClean}
              onPickFolder={handlePickFolder}
              onInitOpfs={handleInitOpfsAndScan}
              onNavigate={setRoute}
            />
          )}

          {route === 'junk' && (
            <JunkCleanerView
              lang={lang}
              files={files}
              scanSummary={scanSummary}
              isScanning={isScanning}
              scanProgress={scanProgress}
              lastCleanedResult={lastCleanedResult}
              onScan={handleRescanActive}
              onPickFolder={handlePickFolder}
              onInitOpfs={handleInitOpfsAndScan}
              onDeleteFiles={handleDeleteFiles}
            />
          )}

          {route === 'storage' && (
            <StorageAnalyzerView
              lang={lang}
              files={files}
              scanSummary={scanSummary}
              onPickFolder={handlePickFolder}
              onInitOpfs={handleInitOpfsAndScan}
              onDeleteFiles={handleDeleteFiles}
            />
          )}

          {route === 'duplicates' && (
            <DuplicatePhotosView
              lang={lang}
              scanSummary={scanSummary}
              onPickFolder={handlePickFolder}
              onInitOpfs={handleInitOpfsAndScan}
              onDeleteFiles={handleDeleteFiles}
            />
          )}

          {route === 'battery' && (
            <BatteryMonitorView
              lang={lang}
              telemetry={telemetry}
              onRefresh={refreshTelemetry}
            />
          )}

          {route === 'device' && (
            <DeviceMonitorView
              lang={lang}
              telemetry={telemetry}
              onRefresh={refreshTelemetry}
            />
          )}

          {route === 'apps' && (
            <AppManagerView
              lang={lang}
              files={files}
              onDeleteFiles={handleDeleteFiles}
              onNavigate={setRoute}
            />
          )}

          {route === 'reports' && (
            <ReportsView
              lang={lang}
              scanSummary={scanSummary}
              history={history}
              onClearHistory={handleClearHistory}
            />
          )}

          {route === 'settings' && (
            <SettingsView
              lang={lang}
              theme={theme}
              onChangeLang={setLang}
              onChangeTheme={setTheme}
              onResetOpfs={handleResetOpfs}
            />
          )}

          {route === 'android' && <AndroidProjectView lang={lang} />}
        </main>
      </div>

      {/* Fixed Mobile Bottom Navigation Bar (5 thumb tabs, <= 64px height) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#091022]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 items-center"
      >
        {mobileBottomTabs.map((item) => {
          const active = route === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => setRoute(item.route)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 px-1 cursor-pointer ${
                active ? 'text-cyan-500' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {item.icon}
              <span className="text-[10px] font-medium truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
