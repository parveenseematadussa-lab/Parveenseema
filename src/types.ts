export type Language = 'en' | 'hi';
export type ThemeMode = 'dark' | 'light';

export type AppRoute =
  | 'dashboard'
  | 'junk'
  | 'storage'
  | 'duplicates'
  | 'battery'
  | 'device'
  | 'apps'
  | 'reports'
  | 'settings'
  | 'android';

export type FileCategory =
  | 'images'
  | 'videos'
  | 'audio'
  | 'documents'
  | 'apks'
  | 'junk'
  | 'others';

export type JunkReason = 'temp' | 'log' | 'cache' | 'empty' | 'oldDownload' | 'residual';

export type WorkspaceSource = 'none' | 'opfs' | 'fsa' | 'readonly';

export interface ScannedFileItem {
  id: string;
  name: string;
  path: string;
  size: number;
  lastModified: number;
  mimeType: string;
  category: FileCategory;
  isJunkCandidate: boolean;
  junkReason?: JunkReason;
  sha256?: string;
  previewUrl?: string;
  writable: boolean;
  source: WorkspaceSource;
  handle?: FileSystemFileHandle;
  parentDirHandle?: FileSystemDirectoryHandle;
}

export interface DuplicateGroup {
  hash: string;
  sizeEach: number;
  files: ScannedFileItem[];
  wastedBytes: number;
}

export interface ScanSummary {
  timestamp: number;
  source: WorkspaceSource;
  sourceLabel: string;
  totalFilesScanned: number;
  totalBytesScanned: number;
  junkFilesIdentified: number;
  recoverableBytes: number;
  durationMs: number;
  categoryTotals: Record<FileCategory, { count: number; bytes: number }>;
  duplicateGroups: DuplicateGroup[];
}

export interface CleaningRecord {
  id?: number;
  timestamp: number;
  scanType: 'smart_junk' | 'duplicate_photos' | 'storage_cleanup' | 'full_scan';
  sourceLabel: string;
  totalFilesScanned: number;
  junkFilesIdentified: number;
  recoverableBytes: number;
  recoveredBytes: number;
  filesDeleted: number;
  durationMs: number;
}

export interface DeviceTelemetry {
  storageUsedBytes: number | null;
  storageQuotaBytes: number | null;
  storagePercent: number | null;
  storageSupported: boolean;
  ramGb: number | null;
  jsHeapUsedMb: number | null;
  jsHeapLimitMb: number | null;
  batteryLevel: number | null;
  batteryCharging: boolean | null;
  batteryChargingTimeSec: number | null;
  batteryDischargingTimeSec: number | null;
  batterySupported: boolean;
  batteryTempCelsius: number | null;
  cpuCores: number | null;
  platform: string;
  deviceModel: string;
  osVersion: string;
  screenResolution: string;
  pixelRatio: number;
  isOnline: boolean;
}
