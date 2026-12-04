import React from 'react';
import { Battery, BatteryCharging, Thermometer, Clock, Info, RefreshCw } from 'lucide-react';
import { DeviceTelemetry, Language } from '../types';
import { getT } from '../i18n/translations';
import { formatDuration } from '../utils/formatters';

interface BatteryMonitorViewProps {
  lang: Language;
  telemetry: DeviceTelemetry;
  onRefresh: () => void;
}

export const BatteryMonitorView: React.FC<BatteryMonitorViewProps> = ({
  lang,
  telemetry,
  onRefresh,
}) => {
  const t = getT(lang);
  const level = telemetry.batteryLevel ?? 0;

  const remainingTime = telemetry.batteryCharging
    ? formatDuration(telemetry.batteryChargingTimeSec)
    : formatDuration(telemetry.batteryDischargingTimeSec);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t.battery.title}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.battery.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
        >
          <RefreshCw className="h-4 w-4 text-cyan-500" />
          {t.common.refresh}
        </button>
      </div>

      {/* Live Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.battery.level}</span>
            {telemetry.batteryCharging ? (
              <BatteryCharging className="h-4 w-4 text-emerald-500" />
            ) : (
              <Battery className="h-4 w-4 text-cyan-500" />
            )}
          </div>
          <div className="mt-2 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">
            {telemetry.batterySupported && telemetry.batteryLevel !== null
              ? `${level}%`
              : t.common.unsupported}
          </div>
          {telemetry.batterySupported && (
            <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 transition-all"
                style={{ width: `${Math.min(100, Math.max(0, level))}%` }}
              />
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.battery.status}</span>
            <BatteryCharging className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
            {telemetry.batterySupported
              ? telemetry.batteryCharging
                ? t.home.charging
                : t.home.discharging
              : t.common.unsupported}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.battery.temperature}</span>
            <Thermometer className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-lg font-semibold text-slate-900 dark:text-white">
            {telemetry.batteryTempCelsius !== null
              ? `${telemetry.batteryTempCelsius.toFixed(1)} °C`
              : t.common.unsupported}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t.home.tempUnavailable}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.battery.timeRemaining}</span>
            <Clock className="h-4 w-4 text-purple-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {remainingTime}
          </div>
        </div>
      </div>

      {/* Honest Platform Disclosure */}
      <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-6 flex items-start gap-3.5">
        <Info className="h-5 w-5 text-cyan-500 shrink-0 mt-0.5" />
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            {t.battery.platformNoticeTitle}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {t.battery.platformNoticeBody}
          </p>
        </div>
      </div>

      {/* Battery Tips */}
      <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-6">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
          {t.battery.tipsTitle}
        </h3>
        <ul className="space-y-3">
          {t.battery.tips.map((tip, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300"
            >
              <span className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400 mt-0.5 tabular-nums">
                0{idx + 1}.
              </span>
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
