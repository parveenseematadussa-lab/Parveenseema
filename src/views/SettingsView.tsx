import React from 'react';
import { Globe, Moon, Sun, ShieldCheck, Database } from 'lucide-react';
import { Language, ThemeMode } from '../types';
import { getT } from '../i18n/translations';

interface SettingsViewProps {
  lang: Language;
  theme: ThemeMode;
  onChangeLang: (lang: Language) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onResetOpfs: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  lang,
  theme,
  onChangeLang,
  onChangeTheme,
  onResetOpfs,
}) => {
  const t = getT(lang);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t.settings.title}</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.settings.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Language Selector */}
        <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-900 dark:text-white">
            <Globe className="h-4 w-4 text-cyan-500" />
            <span>{t.settings.languageLabel}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-medium border transition-colors cursor-pointer ${
                lang === 'en'
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white border-transparent'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('hi')}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-medium border transition-colors cursor-pointer ${
                lang === 'hi'
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white border-transparent'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              हिन्दी (Hindi)
            </button>
          </div>
        </div>

        {/* Theme Selector */}
        <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-6">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-900 dark:text-white">
            {theme === 'dark' ? (
              <Moon className="h-4 w-4 text-purple-400" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" />
            )}
            <span>{t.settings.themeLabel}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-medium border transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white border-transparent'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {t.settings.darkMode}
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-medium border transition-colors cursor-pointer ${
                theme === 'light'
                  ? 'bg-slate-900 text-white border-transparent'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {t.settings.lightMode}
            </button>
          </div>
        </div>
      </div>

      {/* OPFS Test Storage Reset */}
      <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <Database className="h-5 w-5 text-purple-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.home.opfsActive}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t.common.privacyNote}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onResetOpfs}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
        >
          {t.common.clearSandbox}
        </button>
      </div>

      {/* Privacy & Honesty Pledge */}
      <div className="rounded-3xl bg-white dark:bg-[#0D1528] border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex items-center gap-2.5 text-base font-semibold text-slate-900 dark:text-white mb-4">
          <ShieldCheck className="h-5 w-5 text-emerald-500" />
          <span>{t.settings.privacyTitle}</span>
        </div>
        <ul className="space-y-3">
          {t.settings.privacyItems.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300"
            >
              <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums">
                0{idx + 1}.
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
