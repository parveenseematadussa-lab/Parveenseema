import { DeviceTelemetry } from '../types';

interface BatteryManagerLike extends EventTarget {
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
  level: number;
}

interface NavigatorWithCapabilities extends Navigator {
  deviceMemory?: number;
  getBattery?: () => Promise<BatteryManagerLike>;
  userAgentData?: {
    platform?: string;
    mobile?: boolean;
    brands?: Array<{ brand: string; version: string }>;
  };
}

interface PerformanceWithMemory extends Performance {
  memory?: {
    usedJSHeapSize: number;
    totalJSHeapSize: number;
    jsHeapSizeLimit: number;
  };
}

function parseDeviceInfo(): { model: string; osVersion: string; platform: string } {
  const nav = navigator as NavigatorWithCapabilities;
  const ua = navigator.userAgent || '';
  const platform = nav.userAgentData?.platform || navigator.platform || 'Unknown Platform';

  let osVersion = platform;
  const androidMatch = ua.match(/Android\s+([0-9.]+)/i);
  if (androidMatch) {
    osVersion = `Android ${androidMatch[1]}`;
  } else if (/iPhone|iPad/i.test(ua)) {
    const iosMatch = ua.match(/OS\s+([0-9_]+)/i);
    osVersion = iosMatch ? `iOS ${iosMatch[1].replace(/_/g, '.')}` : 'iOS';
  } else if (/Windows NT\s+([0-9.]+)/i.test(ua)) {
    osVersion = 'Windows';
  } else if (/Mac OS X/i.test(ua)) {
    osVersion = 'macOS';
  } else if (/Linux/i.test(ua)) {
    osVersion = 'Linux';
  }

  let model = 'Web Runtime Device';
  const androidModelMatch = ua.match(/Android\s+[0-9.]+;\s*([^;)]+)/i);
  if (androidModelMatch && androidModelMatch[1]) {
    model = androidModelMatch[1].trim();
  } else if (nav.userAgentData?.brands?.length) {
    const primaryBrand = nav.userAgentData.brands.find((b) => !/Not/i.test(b.brand));
    if (primaryBrand) {
      model = `${primaryBrand.brand} (${platform})`;
    }
  }

  return { model, osVersion, platform };
}

export async function collectDeviceTelemetry(): Promise<DeviceTelemetry> {
  const nav = navigator as NavigatorWithCapabilities;
  const perf = performance as PerformanceWithMemory;

  let storageUsedBytes: number | null = null;
  let storageQuotaBytes: number | null = null;
  let storagePercent: number | null = null;
  let storageSupported = false;

  if (navigator.storage && typeof navigator.storage.estimate === 'function') {
    try {
      const estimate = await navigator.storage.estimate();
      if (typeof estimate.usage === 'number' && typeof estimate.quota === 'number' && estimate.quota > 0) {
        storageSupported = true;
        storageUsedBytes = estimate.usage;
        storageQuotaBytes = estimate.quota;
        storagePercent = Math.min(100, Math.round((estimate.usage / estimate.quota) * 1000) / 10);
      }
    } catch {
      storageSupported = false;
    }
  }

  let batteryLevel: number | null = null;
  let batteryCharging: boolean | null = null;
  let batteryChargingTimeSec: number | null = null;
  let batteryDischargingTimeSec: number | null = null;
  let batterySupported = false;

  if (typeof nav.getBattery === 'function') {
    try {
      const battery = await nav.getBattery();
      batterySupported = true;
      batteryLevel = Math.round(battery.level * 100);
      batteryCharging = battery.charging;
      batteryChargingTimeSec = Number.isFinite(battery.chargingTime) ? battery.chargingTime : null;
      batteryDischargingTimeSec = Number.isFinite(battery.dischargingTime) ? battery.dischargingTime : null;
    } catch {
      batterySupported = false;
    }
  }

  const ramGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null;
  const jsHeapUsedMb = perf.memory ? Math.round((perf.memory.usedJSHeapSize / (1024 * 1024)) * 10) / 10 : null;
  const jsHeapLimitMb = perf.memory ? Math.round((perf.memory.jsHeapSizeLimit / (1024 * 1024)) * 10) / 10 : null;

  const { model, osVersion, platform } = parseDeviceInfo();

  return {
    storageUsedBytes,
    storageQuotaBytes,
    storagePercent,
    storageSupported,
    ramGb,
    jsHeapUsedMb,
    jsHeapLimitMb,
    batteryLevel,
    batteryCharging,
    batteryChargingTimeSec,
    batteryDischargingTimeSec,
    batterySupported,
    batteryTempCelsius: null, // Strictly null: browsers do not expose hardware thermal sensors
    cpuCores: typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : null,
    platform,
    deviceModel: model,
    osVersion,
    screenResolution: `${window.screen.width} × ${window.screen.height}`,
    pixelRatio: window.devicePixelRatio || 1,
    isOnline: navigator.onLine,
  };
}
