import {
  DuplicateGroup,
  FileCategory,
  JunkReason,
  ScanSummary,
  ScannedFileItem,
  WorkspaceSource,
} from '../types';

const OPFS_ROOT_FOLDER = 'phone_cleaner_2027_sandbox';

const IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'bmp', 'heic', 'avif']);
const VIDEO_EXTS = new Set(['mp4', 'mkv', 'webm', 'mov', 'avi', '3gp', 'm4v']);
const AUDIO_EXTS = new Set(['mp3', 'wav', 'aac', 'ogg', 'flac', 'm4a', 'opus']);
const DOC_EXTS = new Set(['pdf', 'doc', 'docx', 'txt', 'csv', 'xlsx', 'pptx', 'md', 'json', 'rtf']);
const APK_EXTS = new Set(['apk', 'xapk', 'aab']);
const JUNK_EXTS = new Set(['tmp', 'temp', 'log', 'cache', 'bak', 'old', 'part', 'crdownload', 'dmp']);

function getExt(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx >= 0 ? name.slice(idx + 1).toLowerCase() : '';
}

export function classifyFile(
  name: string,
  mimeType: string,
  size: number,
  lastModified: number,
  path: string
): { category: FileCategory; isJunkCandidate: boolean; junkReason?: JunkReason } {
  const lower = name.toLowerCase();
  const ext = getExt(lower);
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const isOld = Date.now() - lastModified > thirtyDaysMs;

  if (size === 0) {
    return { category: 'junk', isJunkCandidate: true, junkReason: 'empty' };
  }
  if (lower === 'thumbs.db' || lower === '.ds_store' || ext === 'cache') {
    return { category: 'junk', isJunkCandidate: true, junkReason: 'cache' };
  }
  if (ext === 'log') {
    return { category: 'junk', isJunkCandidate: true, junkReason: 'log' };
  }
  if (ext === 'tmp' || ext === 'temp' || ext === 'part' || ext === 'crdownload') {
    return { category: 'junk', isJunkCandidate: true, junkReason: 'temp' };
  }
  if (ext === 'bak' || ext === 'old' || ext === 'dmp') {
    return { category: 'junk', isJunkCandidate: true, junkReason: 'residual' };
  }
  if (IMAGE_EXTS.has(ext) || mimeType.startsWith('image/')) {
    return { category: 'images', isJunkCandidate: false };
  }
  if (VIDEO_EXTS.has(ext) || mimeType.startsWith('video/')) {
    return { category: 'videos', isJunkCandidate: false };
  }
  if (AUDIO_EXTS.has(ext) || mimeType.startsWith('audio/')) {
    return { category: 'audio', isJunkCandidate: false };
  }
  if (APK_EXTS.has(ext)) {
    return { category: 'apks', isJunkCandidate: true, junkReason: 'residual' };
  }
  if (DOC_EXTS.has(ext) || mimeType.startsWith('text/') || mimeType === 'application/pdf') {
    return { category: 'documents', isJunkCandidate: false };
  }
  if (path.toLowerCase().includes('download') && isOld) {
    return { category: 'others', isJunkCandidate: true, junkReason: 'oldDownload' };
  }
  return { category: 'others', isJunkCandidate: false };
}

async function computeSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function revokePreviewUrls(files: ScannedFileItem[]) {
  for (const f of files) {
    if (f.previewUrl) {
      URL.revokeObjectURL(f.previewUrl);
    }
  }
}

export function buildSummaryFromFiles(
  files: ScannedFileItem[],
  source: WorkspaceSource,
  sourceLabel: string,
  durationMs: number
): ScanSummary {
  const categoryTotals: Record<FileCategory, { count: number; bytes: number }> = {
    images: { count: 0, bytes: 0 },
    videos: { count: 0, bytes: 0 },
    audio: { count: 0, bytes: 0 },
    documents: { count: 0, bytes: 0 },
    apks: { count: 0, bytes: 0 },
    junk: { count: 0, bytes: 0 },
    others: { count: 0, bytes: 0 },
  };

  let totalBytesScanned = 0;
  let junkFilesIdentified = 0;
  let recoverableBytes = 0;

  const hashBuckets = new Map<string, ScannedFileItem[]>();

  for (const f of files) {
    totalBytesScanned += f.size;
    categoryTotals[f.category].count += 1;
    categoryTotals[f.category].bytes += f.size;
    if (f.isJunkCandidate) {
      junkFilesIdentified += 1;
      recoverableBytes += f.size;
    }
    if (f.category === 'images' && f.sha256) {
      const existing = hashBuckets.get(f.sha256);
      if (existing) {
        existing.push(f);
      } else {
        hashBuckets.set(f.sha256, [f]);
      }
    }
  }

  const duplicateGroups: DuplicateGroup[] = [];
  for (const [hash, groupFiles] of hashBuckets.entries()) {
    if (groupFiles.length > 1) {
      const sorted = [...groupFiles].sort((a, b) => a.lastModified - b.lastModified || a.name.localeCompare(b.name));
      const sizeEach = sorted[0].size;
      duplicateGroups.push({
        hash,
        sizeEach,
        files: sorted,
        wastedBytes: sizeEach * (sorted.length - 1),
      });
    }
  }
  duplicateGroups.sort((a, b) => b.wastedBytes - a.wastedBytes);

  return {
    timestamp: Date.now(),
    source,
    sourceLabel,
    totalFilesScanned: files.length,
    totalBytesScanned,
    junkFilesIdentified,
    recoverableBytes,
    durationMs,
    categoryTotals,
    duplicateGroups,
  };
}

async function traverseDirectoryHandle(
  dirHandle: FileSystemDirectoryHandle,
  prefix: string,
  source: WorkspaceSource,
  writable: boolean,
  out: ScannedFileItem[],
  onProgress?: (scannedCount: number, currentPath: string) => void
) {
  const entries = (dirHandle as unknown as {
    entries: () => AsyncIterable<[string, FileSystemHandle]>;
  }).entries();

  for await (const [name, handle] of entries) {
    const fullPath = prefix ? `${prefix}/${name}` : name;
    if (handle.kind === 'directory') {
      await traverseDirectoryHandle(
        handle as FileSystemDirectoryHandle,
        fullPath,
        source,
        writable,
        out,
        onProgress
      );
    } else if (handle.kind === 'file') {
      const fileHandle = handle as FileSystemFileHandle;
      const file = await fileHandle.getFile();
      const { category, isJunkCandidate, junkReason } = classifyFile(
        file.name,
        file.type,
        file.size,
        file.lastModified,
        fullPath
      );

      let sha256: string | undefined;
      let previewUrl: string | undefined;
      if (category === 'images' && file.size > 0 && file.size <= 25 * 1024 * 1024) {
        sha256 = await computeSha256(file);
        previewUrl = URL.createObjectURL(file);
      }

      out.push({
        id: `${fullPath}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        path: fullPath,
        size: file.size,
        lastModified: file.lastModified,
        mimeType: file.type || 'application/octet-stream',
        category,
        isJunkCandidate,
        junkReason,
        sha256,
        previewUrl,
        writable,
        source,
        handle: fileHandle,
        parentDirHandle: dirHandle,
      });

      if (onProgress) {
        onProgress(out.length, fullPath);
      }
    }
  }
}

export async function scanDirectoryHandle(
  dirHandle: FileSystemDirectoryHandle,
  source: WorkspaceSource,
  writable: boolean,
  onProgress?: (scannedCount: number, currentPath: string) => void
): Promise<{ files: ScannedFileItem[]; summary: ScanSummary }> {
  const start = performance.now();
  const files: ScannedFileItem[] = [];
  await traverseDirectoryHandle(dirHandle, '', source, writable, files, onProgress);
  const durationMs = Math.max(1, Math.round(performance.now() - start));
  const label = source === 'opfs' ? 'OPFS Local Sandbox' : dirHandle.name;
  const summary = buildSummaryFromFiles(files, source, label, durationMs);
  return { files, summary };
}

export async function scanFileList(
  fileList: FileList,
  onProgress?: (scannedCount: number, currentPath: string) => void
): Promise<{ files: ScannedFileItem[]; summary: ScanSummary }> {
  const start = performance.now();
  const files: ScannedFileItem[] = [];
  const list = Array.from(fileList);

  let rootName = 'Selected Folder';
  if (list.length > 0 && list[0].webkitRelativePath) {
    rootName = list[0].webkitRelativePath.split('/')[0] || 'Selected Folder';
  }

  for (let i = 0; i < list.length; i += 1) {
    const file = list[i];
    const relPath = file.webkitRelativePath || file.name;
    const { category, isJunkCandidate, junkReason } = classifyFile(
      file.name,
      file.type,
      file.size,
      file.lastModified,
      relPath
    );

    let sha256: string | undefined;
    let previewUrl: string | undefined;
    if (category === 'images' && file.size > 0 && file.size <= 25 * 1024 * 1024) {
      sha256 = await computeSha256(file);
      previewUrl = URL.createObjectURL(file);
    }

    files.push({
      id: `${relPath}-${file.size}-${i}`,
      name: file.name,
      path: relPath,
      size: file.size,
      lastModified: file.lastModified,
      mimeType: file.type || 'application/octet-stream',
      category,
      isJunkCandidate,
      junkReason,
      sha256,
      previewUrl,
      writable: false,
      source: 'readonly',
    });

    if (onProgress) {
      onProgress(files.length, relPath);
    }
  }

  const durationMs = Math.max(1, Math.round(performance.now() - start));
  const summary = buildSummaryFromFiles(files, 'readonly', rootName, durationMs);
  return { files, summary };
}

export async function deleteScannedFiles(
  targets: ScannedFileItem[]
): Promise<{ deletedIds: string[]; recoveredBytes: number; failedCount: number }> {
  const deletedIds: string[] = [];
  let recoveredBytes = 0;
  let failedCount = 0;

  for (const item of targets) {
    if (!item.writable || !item.parentDirHandle) {
      failedCount += 1;
      continue;
    }
    try {
      await item.parentDirHandle.removeEntry(item.name);
      if (item.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
      }
      deletedIds.push(item.id);
      recoveredBytes += item.size;
    } catch {
      failedCount += 1;
    }
  }

  return { deletedIds, recoveredBytes, failedCount };
}

async function createCanvasImageBlob(
  label: string,
  primaryColor: string,
  accentColor: string
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 480, 360);
    grad.addColorStop(0, primaryColor);
    grad.addColorStop(1, accentColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 480, 360);

    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.arc(360, 110, 90, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(label, 36, 185);
    ctx.font = '16px monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText('480 × 360 · OPFS Local Asset', 36, 220);
  }
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob || new Blob(['IMG'], { type: 'image/png' })), 'image/png');
  });
}

async function writeOpfsFile(
  dir: FileSystemDirectoryHandle,
  name: string,
  data: BlobPart | Blob
) {
  const handle = await dir.getFileHandle(name, { create: true });
  const writable = await handle.createWritable();
  if (data instanceof Blob) {
    await writable.write(data);
  } else {
    await writable.write(new Blob([data]));
  }
  await writable.close();
}

export async function getOrInitOpfsRoot(seedIfEmpty = false): Promise<FileSystemDirectoryHandle> {
  if (!navigator.storage || typeof navigator.storage.getDirectory !== 'function') {
    throw new Error('Origin Private File System is not supported in this browser.');
  }
  const root = await navigator.storage.getDirectory();
  const sandbox = await root.getDirectoryHandle(OPFS_ROOT_FOLDER, { create: true });

  if (seedIfEmpty) {
    let count = 0;
    const entries = (sandbox as unknown as {
      entries: () => AsyncIterable<[string, FileSystemHandle]>;
    }).entries();
    for await (const _entry of entries) {
      count += 1;
      break;
    }
    if (count === 0) {
      await seedOpfsSampleFiles(sandbox);
    }
  }

  return sandbox;
}

export async function resetAndSeedOpfsSandbox(): Promise<FileSystemDirectoryHandle> {
  const root = await navigator.storage.getDirectory();
  try {
    await root.removeEntry(OPFS_ROOT_FOLDER, { recursive: true });
  } catch {
    // Directory may not exist yet
  }
  const sandbox = await root.getDirectoryHandle(OPFS_ROOT_FOLDER, { create: true });
  await seedOpfsSampleFiles(sandbox);
  return sandbox;
}

async function seedOpfsSampleFiles(sandbox: FileSystemDirectoryHandle) {
  const cacheDir = await sandbox.getDirectoryHandle('Cache', { create: true });
  const dcimDir = await sandbox.getDirectoryHandle('DCIM', { create: true });
  const downloadsDir = await sandbox.getDirectoryHandle('Downloads', { create: true });
  const mediaDir = await sandbox.getDirectoryHandle('Media', { create: true });

  // Junk / temp / log / empty files
  await writeOpfsFile(cacheDir, 'glide_bitmap_pool.cache', new Uint8Array(1_450_000));
  await writeOpfsFile(cacheDir, 'webview_http_shader.tmp', new Uint8Array(820_000));
  await writeOpfsFile(cacheDir, 'crash_telemetry_2027.log', 'Session diagnostic log entries\n'.repeat(1800));
  await writeOpfsFile(cacheDir, 'incomplete_sync.part', new Uint8Array(0));
  await writeOpfsFile(cacheDir, 'legacy_prefs.bak', new Uint8Array(310_000));

  // Real PNG images including identical duplicates for real SHA-256 matching
  const photoMountain = await createCanvasImageBlob('Mountain View #1', '#0f172a', '#0284c7');
  const photoSunset = await createCanvasImageBlob('Evening Horizon', '#1e1b4b', '#7c3aed');
  const photoPortrait = await createCanvasImageBlob('Studio Sample', '#064e3b', '#0d9488');

  await writeOpfsFile(dcimDir, 'IMG_20270312_0915.png', photoMountain);
  await writeOpfsFile(dcimDir, 'IMG_20270312_0915_copy.png', photoMountain);
  await writeOpfsFile(dcimDir, 'IMG_20270312_shared.png', photoMountain);
  await writeOpfsFile(dcimDir, 'IMG_20270401_sunset.png', photoSunset);
  await writeOpfsFile(dcimDir, 'IMG_20270401_sunset_dup.png', photoSunset);
  await writeOpfsFile(dcimDir, 'IMG_20270415_studio.png', photoPortrait);

  // Documents, Audio, Videos, and Residual APKs (real allocated bytes)
  await writeOpfsFile(downloadsDir, 'utility_installer_v2.apk', new Uint8Array(4_200_000));
  await writeOpfsFile(downloadsDir, 'Q4_Statement_2027.pdf', new Uint8Array(940_000));
  await writeOpfsFile(downloadsDir, 'notes_export.txt', 'PHONE CLEANER 2027 local notes.\n'.repeat(600));
  await writeOpfsFile(mediaDir, 'screen_recording_demo.mp4', new Uint8Array(6_800_000));
  await writeOpfsFile(mediaDir, 'voice_memo_04.mp3', new Uint8Array(1_650_000));
}

export function supportsFileSystemAccessPicker(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

export { JUNK_EXTS };
