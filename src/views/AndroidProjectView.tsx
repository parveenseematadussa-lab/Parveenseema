import React, { useState } from 'react';
import { Download, Copy, Check, FileCode2, Info, ShieldCheck, Terminal, ExternalLink } from 'lucide-react';
import { Language } from '../types';
import { getT } from '../i18n/translations';
import {
  ANDROID_PROJECT_FILES,
  downloadAndroidProjectZip,
} from '../services/androidProjectGenerator';

interface AndroidProjectViewProps {
  lang: Language;
}

export const AndroidProjectView: React.FC<AndroidProjectViewProps> = ({ lang }) => {
  const t = getT(lang);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copiedPush, setCopiedPush] = useState(false);
  const [repoSlug, setRepoSlug] = useState('parveenseematadussa-lab/Parveenseema');

  const activeFile = ANDROID_PROJECT_FILES[selectedIndex];

  const cleanRepo =
    repoSlug
      .trim()
      .replace(/^https?:\/\/github\.com\//i, '')
      .replace(/\.git$/i, '') || 'parveenseematadussa-lab/Parveenseema';

  const pushCommands = `git init
git branch -M main
git add -A
git commit -m "Release PHONE CLEANER 2027"
git remote remove origin 2>/dev/null || true
git remote add origin https://github.com/${cleanRepo}.git
git pull origin main --allow-unrelated-histories -X ours --no-edit
git push -u origin main
git tag -f v1.0.0
git push -f origin v1.0.0`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted
    }
  };

  const handleCopyPush = async () => {
    try {
      await navigator.clipboard.writeText(pushCommands);
      setCopiedPush(true);
      setTimeout(() => setCopiedPush(false), 1800);
    } catch {
      // Clipboard may be restricted
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t.android.title}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.android.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => downloadAndroidProjectZip()}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 via-cyan-500 to-purple-600 px-4 py-2 text-xs font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer"
        >
          <Download className="h-4 w-4" />
          {t.common.downloadZip}
        </button>
      </div>

      {/* Honest APK Build & Google Play Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-cyan-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {t.android.apkNoticeTitle}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {t.android.apkNoticeBody}
              </p>
            </div>
          </div>
          <ol className="space-y-2.5 pt-1 text-sm text-slate-600 dark:text-slate-300">
            <li className="flex items-start gap-3">
              <span className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400 mt-0.5 tabular-nums">
                01.
              </span>
              <span>{t.android.step1}</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400 mt-0.5 tabular-nums">
                02.
              </span>
              <span>{t.android.step2}</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400 mt-0.5 tabular-nums">
                03.
              </span>
              <span>{t.android.step3}</span>
            </li>
          </ol>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {t.android.playStoreTitle}
            </h3>
          </div>
          <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
            {t.android.playStoreItems.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
                  0{idx + 1}.
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* GitHub Repo Push Helper */}
      <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Terminal className="h-5 w-5 text-purple-500 shrink-0" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {t.android.pushTitle}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`https://github.com/${cleanRepo}/releases`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              GitHub Releases
            </a>
            <button
              type="button"
              onClick={handleCopyPush}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              {copiedPush ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedPush ? t.common.copied : t.common.copy}
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="github-repo-input"
            className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5"
          >
            {t.android.repoInputLabel}
          </label>
          <input
            id="github-repo-input"
            type="text"
            value={repoSlug}
            onChange={(e) => setRepoSlug(e.target.value)}
            className="w-full sm:max-w-md min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#131E36] border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
          />
        </div>

        <pre className="rounded-2xl bg-[#090F1E] border border-slate-800 p-4 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
          <code>{pushCommands}</code>
        </pre>
      </div>

      {/* Source Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-3 space-y-1">
          {ANDROID_PROJECT_FILES.map((file, idx) => {
            const active = idx === selectedIndex;
            const shortName = file.path.split('/').pop() || file.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                className={`w-full min-h-[44px] flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl text-left text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                }`}
              >
                <FileCode2 className="h-4 w-4 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="truncate">{shortName}</div>
                  <div className="text-[10px] text-slate-400 truncate font-mono">{file.path}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 rounded-3xl bg-[#090F1E] border border-slate-800 overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between gap-3">
            <span className="text-xs font-mono text-slate-300 truncate">{activeFile.path}</span>
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 whitespace-nowrap cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? t.common.copied : t.common.copy}
            </button>
          </div>
          <pre className="p-5 text-xs font-mono text-slate-200 overflow-x-auto max-h-[540px] leading-relaxed">
            <code>{activeFile.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
