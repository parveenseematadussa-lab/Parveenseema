import React from 'react';
import {
  BatteryCharging,
  Battery,
  Cpu,
  FolderSearch,
  HardDrive,
  Images,
  Layers,
  Sparkles,
  Thermometer,
  Trash2,
  FileBarChart2,
  Database,
  ChevronRight,
  Settings,
  Code2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AppRoute, DeviceTelemetry, Language, ScanSummary } from '../types';
import { getT } from '../i18n/translations';
import { formatBytes } from '../utils/formatters';

interface HomeDashboardViewProps {
  lang: Language;
  telemetry: DeviceTelemetry;
  scanSummary: ScanSummary | null;
  isScanning: boolean;
  scanProgress: { count: number; currentPath: string };
  onRunOneTapClean: () => void;
  onPickFolder: () => void;
  onInitOpfs: () => void;
  onNavigate: (route: AppRoute) => void;
}

export const HomeDashboardView: React.FC<HomeDashboardViewProps> = ({
  lang,
  telemetry,
  scanSummary,
  isScanning,
  scanProgress,
  onRunOneTapClean,
  onPickFolder,
  onInitOpfs,
  onNavigate,
}) => {
  const t = getT(lang);

  const storagePercent = telemetry.storagePercent ?? 0;
  const availableBytes =
    telemetry.storageQuotaBytes !== null && telemetry.storageUsedBytes !== null
      ? Math.max(0, telemetry.storageQuotaBytes - telemetry.storageUsedBytes)
      : null;

  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (Math.min(100, storagePercent) / 100) * ringCircumference;

  const workspaceModeLabel =
    !scanSummary || scanSummary.source === 'none'
      ? t.home.noWorkspace
      : scanSummary.source === 'opfs'
        ? t.home.opfsActive
        : scanSummary.source === 'fsa'
          ? t.home.fsaActive
          : t.home.readonlyActive;

  const quickTools: Array<{
    route: AppRoute;
    title: string;
    detail: string;
    icon: React.ReactNode;
    accent: string;
  }> = [
    {
      route: 'junk',
      title: t.nav.junk,
      detail: scanSummary
        ? `${scanSummary.junkFilesIdentified} ${t.common.files} · ${formatBytes(scanSummary.recoverableBytes)}`
        : t.home.cleanSubtext,
      icon: <Trash2 className="h-5 w-5" />,
      accent: 'text-cyan-500 bg-cyan-500/10',
    },
    {
      route: 'storage',
      title: t.nav.storage,
      detail: scanSummary
        ? `${scanSummary.totalFilesScanned} ${t.common.files} · ${formatBytes(scanSummary.totalBytesScanned)}`
        : formatBytes(telemetry.storageUsedBytes),
      icon: <HardDrive className="h-5 w-5" />,
      accent: 'text-blue-500 bg-blue-500/10',
    },
    {
      route: 'duplicates',
      title: t.nav.duplicates,
      detail: scanSummary
        ? `${scanSummary.duplicateGroups.length} ${t.duplicates.groupsFound}`
        : 'SHA-256',
      icon: <Images className="h-5 w-5" />,
      accent: 'text-purple-500 bg-purple-500/10',
    },
    {
      route: 'battery',
      title: t.nav.battery,
      detail:
        telemetry.batterySupported && telemetry.batteryLevel !== null
          ? `${telemetry.batteryLevel}% · ${telemetry.batteryCharging ? t.home.charging : t.home.discharging}`
          : t.common.unsupported,
      icon: telemetry.batteryCharging ? (
        <BatteryCharging className="h-5 w-5" />
      ) : (
        <Battery className="h-5 w-5" />
      ),
      accent: 'text-emerald-500 bg-emerald-500/10',
    },
    {
      route: 'device',
      title: t.nav.device,
      detail: `${telemetry.ramGb !== null ? `${telemetry.ramGb} GB RAM` : telemetry.osVersion} · ${telemetry.cpuCores ?? '—'} Cores`,
      icon: <Cpu className="h-5 w-5" />,
      accent: 'text-indigo-500 bg-indigo-500/10',
    },
    {
      route: 'apps',
      title: t.nav.apps,
      detail: scanSummary
        ? `${scanSummary.categoryTotals.apks.count} APK · ${formatBytes(scanSummary.categoryTotals.apks.bytes)}`
        : 'PackageManager & APK',
      icon: <Layers className="h-5 w-5" />,
      accent: 'text-amber-500 bg-amber-500/10',
    },
    {
      route: 'reports',
      title: t.nav.reports,
      detail: t.reports.subtitle,
      icon: <FileBarChart2 className="h-5 w-5" />,
      accent: 'text-sky-500 bg-sky-500/10',
    },
    {
      route: 'android',
      title: t.nav.android,
      detail: 'Kotlin · Jetpack Compose · Room',
      icon: <Code2 className="h-5 w-5" />,
      accent: 'text-violet-500 bg-violet-500/10',
    },
    {
      route: 'settings',
      title: t.nav.settings,
      detail: `${t.settings.languageLabel} · ${t.settings.themeLabel}`,
      icon: <Settings className="h-5 w-5" />,
      accent: 'text-slate-500 bg-slate-500/10',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome + Storage Overview Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800/90 p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
              {telemetry.deviceModel} · {telemetry.osVersion}
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.home.welcomeTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 max-w-xl">
              {t.home.welcomeSubtitle}
            </p>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center gap-6">
            {/* Storage Percentage Ring */}
            <div className="relative flex items-center justify-center shrink-0">
              <svg className="h-36 w-36 -rotate-90" viewBox="0 0 132 132" aria-hidden="true">
                <defs>
                  <linearGradient id="storageRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#2563EB" />
                    <stop offset="50%" stopColor="#06B6D4" />
                    <stop offset="100%" stopColor="#7C3AED" />
                  </linearGradient>
                </defs>
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  className="text-slate-100 dark:text-slate-800"
                />
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#storageRingGrad)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {telemetry.storagePercent !== null ? `${telemetry.storagePercent}%` : '—'}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t.home.storageUsed}
                </span>
              </div>
            </div>

            {/* Storage Stats + Scan Target Controls */}
            <div className="w-full flex-1 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-slate-50 dark:bg-[#131E36] p-3.5">
                  <div className="text-xs text-slate-500 dark:text-slate-400">{t.home.used}</div>
                  <div className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatBytes(telemetry.storageUsedBytes)}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 dark:bg-[#131E36] p-3.5">
                  <div className="text-xs text-slate-500 dark:text-slate-400">{t.home.available}</div>
                  <div className="mt-1 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatBytes(availableBytes)}
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {t.home.workspaceStatus}:
                </span>{' '}
                {workspaceModeLabel}
                {scanSummary ? ` · ${scanSummary.sourceLabel}` : ''}
              </div>
            </div>
          </div>
        </div>

        {/* Large Animated CLEAN NOW Action Anchor */}
        <div className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-[#0B1633] via-[#0F1B3D] to-[#1A1442] border border-blue-900/50 p-6 text-white flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div
            className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-cyan-500/15 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-20 -left-20 h-56 w-56 rounded-full bg-purple-600/20 blur-3xl"
            aria-hidden="true"
          />

          <motion.button
            type="button"
            onClick={onRunOneTapClean}
            disabled={isScanning}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="relative z-10 flex h-36 w-36 flex-col items-center justify-center rounded-full bg-gradient-to-br from-blue-600 via-cyan-500 to-purple-600 shadow-2xl shadow-cyan-500/25 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400 disabled:opacity-70 cursor-pointer"
          >
            <Sparkles className={`h-8 w-8 mb-1.5 ${isScanning ? 'animate-spin' : ''}`} />
            <span className="font-display text-base font-extrabold tracking-wide whitespace-nowrap">
              {isScanning ? t.common.scanning.split(' ')[0] : t.home.cleanButton}
            </span>
          </motion.button>

          <p className="relative z-10 mt-4 text-xs text-slate-300 max-w-xs">
            {isScanning
              ? `${scanProgress.count} ${t.common.files} · ${scanProgress.currentPath}`
              : t.home.cleanSubtext}
          </p>

          <div className="relative z-10 mt-5 flex flex-wrap items-center justify-center gap-2.5 w-full">
            <button
              type="button"
              onClick={onPickFolder}
              disabled={isScanning}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap"
            >
              <FolderSearch className="h-4 w-4 text-cyan-300" />
              {t.common.pickFolder}
            </button>
            <button
              type="button"
              onClick={onInitOpfs}
              disabled={isScanning}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap"
            >
              <Database className="h-4 w-4 text-purple-300" />
              {t.common.initSandbox}
            </button>
          </div>
        </div>
      </section>

      {/* Live Device Telemetry Strip: RAM, Battery, Temperature, Scanned Junk */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.home.ramLabel}</span>
            <Cpu className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {telemetry.ramGb !== null ? `${telemetry.ramGb} GB` : t.common.unsupported}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {telemetry.jsHeapUsedMb !== null
              ? `JS Heap: ${telemetry.jsHeapUsedMb} MB`
              : `${telemetry.cpuCores ?? '—'} CPU Cores`}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.home.batteryLabel}</span>
            {telemetry.batteryCharging ? (
              <BatteryCharging className="h-4 w-4 text-emerald-500" />
            ) : (
              <Battery className="h-4 w-4 text-cyan-500" />
            )}
          </div>
          <div className="mt-2 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {telemetry.batterySupported && telemetry.batteryLevel !== null
              ? `${telemetry.batteryLevel}%`
              : t.common.unsupported}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {telemetry.batterySupported
              ? telemetry.batteryCharging
                ? t.home.charging
                : t.home.discharging
              : 'navigator.getBattery()'}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.home.tempLabel}</span>
            <Thermometer className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
            {telemetry.batteryTempCelsius !== null
              ? `${telemetry.batteryTempCelsius.toFixed(1)} °C`
              : t.common.unsupported}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t.home.tempUnavailable}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.junk.recoverable}</span>
            <Trash2 className="h-4 w-4 text-purple-500" />
          </div>
          <div className="mt-2 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {scanSummary ? formatBytes(scanSummary.recoverableBytes) : '0 B'}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {scanSummary
              ? `${scanSummary.junkFilesIdentified} ${t.common.files}`
              : t.common.noData}
          </div>
        </div>
      </section>

      {/* Quick Access to Cleaning & Diagnostic Tools */}
      <section>
        <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-3">
          {t.home.quickTools}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {quickTools.map((tool) => (
            <button
              key={tool.route}
              type="button"
              onClick={() => onNavigate(tool.route)}
              className="min-h-[68px] w-full flex items-center gap-3.5 rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-4 text-left hover:border-cyan-500/50 dark:hover:border-cyan-500/40 transition-colors cursor-pointer"
            >
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tool.accent}`}>
                {tool.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {tool.title}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
                  {tool.detail}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
