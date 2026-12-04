import React from 'react';
import { Cpu, Smartphone, Monitor, HardDrive, Thermometer, RefreshCw } from 'lucide-react';
import { DeviceTelemetry, Language } from '../types';
import { getT } from '../i18n/translations';

interface DeviceMonitorViewProps {
  lang: Language;
  telemetry: DeviceTelemetry;
  onRefresh: () => void;
}

export const DeviceMonitorView: React.FC<DeviceMonitorViewProps> = ({
  lang,
  telemetry,
  onRefresh,
}) => {
  const t = getT(lang);

  const specs = [
    {
      label: t.device.ramTitle,
      value: telemetry.ramGb !== null ? `${telemetry.ramGb} GB` : t.common.unsupported,
      sub: 'navigator.deviceMemory',
      icon: <HardDrive className="h-4 w-4 text-blue-500" />,
    },
    {
      label: t.device.jsHeapTitle,
      value:
        telemetry.jsHeapUsedMb !== null
          ? `${telemetry.jsHeapUsedMb} / ${telemetry.jsHeapLimitMb} MB`
          : t.common.unsupported,
      sub: 'performance.memory',
      icon: <Cpu className="h-4 w-4 text-cyan-500" />,
    },
    {
      label: t.device.cpuTitle,
      value: telemetry.cpuCores !== null ? `${telemetry.cpuCores}` : t.common.unsupported,
      sub: 'navigator.hardwareConcurrency',
      icon: <Cpu className="h-4 w-4 text-purple-500" />,
    },
    {
      label: t.device.modelTitle,
      value: telemetry.deviceModel,
      sub: telemetry.platform,
      icon: <Smartphone className="h-4 w-4 text-emerald-500" />,
    },
    {
      label: t.device.osTitle,
      value: telemetry.osVersion,
      sub: telemetry.isOnline ? 'Online' : 'Offline',
      icon: <Smartphone className="h-4 w-4 text-sky-500" />,
    },
    {
      label: t.device.displayTitle,
      value: telemetry.screenResolution,
      sub: `DPR ${telemetry.pixelRatio}x`,
      icon: <Monitor className="h-4 w-4 text-indigo-500" />,
    },
    {
      label: t.device.tempTitle,
      value:
        telemetry.batteryTempCelsius !== null
          ? `${telemetry.batteryTempCelsius.toFixed(1)} °C`
          : t.common.unsupported,
      sub: t.home.tempUnavailable,
      icon: <Thermometer className="h-4 w-4 text-amber-500" />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t.device.title}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.device.subtitle}</p>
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {specs.map((spec) => (
          <div
            key={spec.label}
            className="rounded-2xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-5"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{spec.label}</span>
              {spec.icon}
            </div>
            <div className="mt-2 text-lg font-bold tabular-nums text-slate-900 dark:text-white break-words">
              {spec.value}
            </div>
            <div className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
              {spec.sub}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-6">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
          {t.device.tipsTitle}
        </h3>
        <ul className="space-y-3">
          {t.device.tips.map((tip, idx) => (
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
