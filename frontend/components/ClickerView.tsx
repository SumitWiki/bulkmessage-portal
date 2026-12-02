import { useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, MousePointerClick, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import type { ClickerLink } from '../types';

export function ClickerView() {
  const [links, setLinks] = useState<ClickerLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [targetUrl, setTargetUrl] = useState('https://');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getClickerLinks()
      .then(setLinks)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load links.'))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await api.createClickerLink({ title, targetUrl });
      setLinks((prev) => [created, ...prev]);
      setTitle('');
      setTargetUrl('https://');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create shortlink.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSimulateClick = async (id: string) => {
    try {
      const updated = await api.simulateClickerHit(id);
      setLinks((prev) => prev.map((l) => (l.id === id ? updated : l)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record click.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteClickerLink(id);
      setLinks((prev) => prev.filter((l) => l.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete shortlink.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Clicker Link Tracker
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Generate short URLs for SMS campaigns and measure recipient click-throughs
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-12 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="sm:col-span-4">
          <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
            Campaign Link Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Festive Offer Landing Page"
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
        <div className="sm:col-span-6">
          <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
            Destination URL
          </label>
          <input
            type="url"
            required
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
        <div className="flex items-end sm:col-span-2">
          <button
            type="submit"
            disabled={submitting}
            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            <span>Shorten</span>
          </button>
        </div>
      </form>

      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="p-5">
            <div className="h-32 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="px-5 py-3">Title & Target</th>
                  <th className="px-5 py-3">Short URL</th>
                  <th className="px-5 py-3 text-right">Total Clicks</th>
                  <th className="px-5 py-3 text-right">Unique</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {links.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {l.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                        <ExternalLink className="h-3 w-3" />
                        <span className="truncate max-w-xs">{l.targetUrl}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                      {l.shortCode}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs font-semibold tabular-nums">
                      {l.clicks.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
                      {l.uniqueClicks.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSimulateClick(l.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <MousePointerClick className="h-3 w-3" />
                          Test Click
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(l.id)}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
