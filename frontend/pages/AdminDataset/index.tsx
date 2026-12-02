import { useEffect, useState, type FormEvent } from 'react';
import { Database, Megaphone, Save, Settings } from 'lucide-react';
import { api } from '../../services/api';
import type {
  BrandConfig,
  NoticeBoardConfig,
} from '../../types';

interface AdminDatasetPageProps {
  onBrandUpdated: (brand: BrandConfig) => void;
}

export function AdminDatasetPage({
  onBrandUpdated,
}: AdminDatasetPageProps) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [brand, setBrand] = useState<BrandConfig | null>(null);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeSummary, setNoticeSummary] = useState('');
  const [noticeBullets, setNoticeBullets] = useState('');
  const [noticeSteps, setNoticeSteps] = useState('');
  const [noticeClosing, setNoticeClosing] = useState('');

  const [savingBrand, setSavingBrand] = useState(false);
  const [savingNotice, setSavingNotice] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getAdminDataset()
      .then((res) => {
        setBrand(res.brandConfig);
        setCounts(res.counts);
        setNoticeTitle(res.noticeBoard.title);
        setNoticeSummary(res.noticeBoard.summary);
        setNoticeBullets(res.noticeBoard.importantBullets.join('\n'));
        setNoticeSteps(res.noticeBoard.steps.join('\n'));
        setNoticeClosing(res.noticeBoard.closingNote);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load system dataset.');
      });
  }, []);

  const handleSaveBrand = async (e: FormEvent) => {
    e.preventDefault();
    if (!brand) return;
    setSavingBrand(true);
    setError(null);
    setStatusMsg(null);
    try {
      const updated = await api.updateBrand(brand);
      setBrand(updated);
      onBrandUpdated(updated);
      setStatusMsg('White-label Brand Configuration saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update brand.');
    } finally {
      setSavingBrand(false);
    }
  };

  const handleSaveNotice = async (e: FormEvent) => {
    e.preventDefault();
    setSavingNotice(true);
    setError(null);
    setStatusMsg(null);
    try {
      const payload: Omit<NoticeBoardConfig, 'updatedAt'> = {
        title: noticeTitle,
        summary: noticeSummary,
        importantBullets: noticeBullets
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        steps: noticeSteps
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        closingNote: noticeClosing,
      };
      await api.updateNoticeBoard(payload);
      setStatusMsg('Dashboard Notice Board updated for all portal users.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update notice board.');
    } finally {
      setSavingNotice(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          System Dataset &amp; Notice Editor
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Inspect live database collections and update white-label branding and dashboard notices directly from Admin Console.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {statusMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      {/* Database Collections Summary */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Database className="h-4 w-4 text-blue-600" />
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Live Database Collections (<span className="font-mono">backend/data/db.json</span>)
            </h2>
          </div>
          <span className="font-mono text-[11px] text-slate-400">Shared with User Portal</span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {Object.entries(counts).map(([key, val]) => (
            <div
              key={key}
              className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950"
            >
              <div className="truncate font-mono text-[11px] font-semibold text-slate-500">
                {key}
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                {val}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Brand Editor */}
        {brand && (
          <form
            onSubmit={handleSaveBrand}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3 dark:border-slate-800">
              <Settings className="h-4 w-4 text-blue-600" />
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Global Portal Branding
              </h2>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Company Name
              </label>
              <input
                type="text"
                required
                value={brand.companyName}
                onChange={(e) => setBrand({ ...brand, companyName: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Subtitle
              </label>
              <input
                type="text"
                value={brand.subtitle}
                onChange={(e) => setBrand({ ...brand, subtitle: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Login Headline
              </label>
              <input
                type="text"
                value={brand.headline}
                onChange={(e) => setBrand({ ...brand, headline: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Clients Count
                </label>
                <input
                  type="text"
                  value={brand.clientsCount}
                  onChange={(e) => setBrand({ ...brand, clientsCount: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Projects Count
                </label>
                <input
                  type="text"
                  value={brand.projectsCount}
                  onChange={(e) => setBrand({ ...brand, projectsCount: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingBrand}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{savingBrand ? 'Saving...' : 'Save Branding'}</span>
            </button>
          </form>
        )}

        {/* Notice Board Editor */}
        <form
          onSubmit={handleSaveNotice}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3 dark:border-slate-800">
            <Megaphone className="h-4 w-4 text-amber-600" />
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Dashboard Notice Board
            </h2>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Notice Title
            </label>
            <input
              type="text"
              required
              value={noticeTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Summary
            </label>
            <textarea
              rows={2}
              required
              value={noticeSummary}
              onChange={(e) => setNoticeSummary(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Important Bullets (One per line)
            </label>
            <textarea
              rows={3}
              value={noticeBullets}
              onChange={(e) => setNoticeBullets(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Action Steps (One per line)
            </label>
            <textarea
              rows={3}
              value={noticeSteps}
              onChange={(e) => setNoticeSteps(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Closing Note
            </label>
            <input
              type="text"
              value={noticeClosing}
              onChange={(e) => setNoticeClosing(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={savingNotice}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{savingNotice ? 'Saving...' : 'Update Notice Board'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
