'use client';

import { useState, useEffect, useCallback } from 'react';
import { Globe, Plus, Loader2, CheckCircle2, ArrowLeftRight } from 'lucide-react';

interface LangItem {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
  direction: 'ltr' | 'rtl';
  isDefault?: boolean;
  isEnabled: boolean;
  sortOrder: number;
}

export default function DynamicLanguagesManager() {
  const [languages, setLanguages] = useState<LangItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [form, setForm] = useState({ code: '', name: '', nativeName: '', flag: '🌐', direction: 'ltr' as 'ltr' | 'rtl' });

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/languages');
      if (res.ok) {
        const d = await res.json();
        setLanguages(d.languages || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) return;
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/languages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setForm({ code: '', name: '', nativeName: '', flag: '🌐', direction: 'ltr' });
        setNotice('Language added to registry.');
        await load();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (lang: LangItem, patch: Partial<LangItem>) => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/languages', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: lang.code, ...patch }),
      });
      if (res.ok) {
        setLanguages((prev) => prev.map((l) => (l.code === lang.code ? { ...l, ...patch } : l)));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-6 dark:border-white/10 dark:bg-[#0B1528]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:bg-[#00E5FF]/15 dark:text-[#00E5FF]">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">Dynamic Language Registry</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add, enable/disable, or switch LTR/RTL direction for any language without code changes.
            </p>
          </div>
        </div>
        {notice && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" /> {notice}
          </span>
        )}
      </div>

      {/* Add new language */}
      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-6 gap-2.5">
        <input
          type="text"
          maxLength={8}
          placeholder="Code (e.g. tr)"
          value={form.code}
          onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toLowerCase() }))}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#070F1E] dark:text-white"
        />
        <input
          type="text"
          placeholder="Name (e.g. Turkish)"
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#070F1E] dark:text-white"
        />
        <input
          type="text"
          placeholder="Native (e.g. Türkçe)"
          value={form.nativeName}
          onChange={(e) => setForm((p) => ({ ...p, nativeName: e.target.value }))}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#070F1E] dark:text-white"
        />
        <input
          type="text"
          maxLength={4}
          placeholder="Flag"
          value={form.flag}
          onChange={(e) => setForm((p) => ({ ...p, flag: e.target.value }))}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-center dark:border-white/10 dark:bg-[#070F1E] dark:text-white"
        />
        <select
          value={form.direction}
          onChange={(e) => setForm((p) => ({ ...p, direction: e.target.value as 'ltr' | 'rtl' }))}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-white/10 dark:bg-[#070F1E] dark:text-white"
        >
          <option value="ltr">LTR</option>
          <option value="rtl">RTL</option>
        </select>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-black text-white hover:bg-sky-500 dark:bg-[#00E5FF] dark:text-[#070F1E]"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} Add
        </button>
      </form>

      {/* Registry List */}
      {loading ? (
        <div className="py-6 flex justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-sky-500" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {languages.map((lang) => (
            <div
              key={lang.code}
              className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#070F1E]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-lg">{lang.flag}</span>
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                    {lang.name} <span className="uppercase text-slate-400">({lang.code})</span>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{lang.nativeName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggle(lang, { direction: lang.direction === 'rtl' ? 'ltr' : 'rtl' })}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-[10px] font-bold uppercase text-slate-600 dark:border-white/15 dark:text-slate-300"
                  title="Toggle LTR/RTL"
                >
                  <ArrowLeftRight className="h-3 w-3" /> {lang.direction}
                </button>
                <input
                  type="checkbox"
                  checked={lang.isEnabled}
                  disabled={lang.isDefault}
                  onChange={() => handleToggle(lang, { isEnabled: !lang.isEnabled })}
                  className="h-4 w-4 accent-sky-600 dark:accent-[#00E5FF]"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
