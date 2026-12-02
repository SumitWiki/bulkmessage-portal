import { useEffect, useState, type FormEvent } from 'react';
import { Ban, Home, Plus, Search, Trash2 } from 'lucide-react';
import { ROUTE_PATHS } from '../../routes';
import { api } from '../../services/api';
import type { BlacklistEntry, PageRouteKey } from '../../types';

interface ManageBlacklistPageProps {
  onNavigate: (route: PageRouteKey) => void;
}

export function ManageBlacklistPage({ onNavigate }: ManageBlacklistPageProps) {
  const [entries, setEntries] = useState<BlacklistEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getBlacklist()
      .then(setEntries)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load blacklist.'))
      .finally(() => setLoading(false));
  }, []);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await api.addBlacklist({ phone, reason });
      setEntries((prev) => [created, ...prev]);
      setPhone('');
      setReason('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to block number.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteBlacklist(id);
      setEntries((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove number.');
    }
  };

  const filtered = entries.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return item.phone.toLowerCase().includes(q) || item.reason.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs">
          <a
            href={ROUTE_PATHS.Dashboard}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('Dashboard');
            }}
            className="inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Home</span>
          </a>
          <span className="text-slate-400">/</span>
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Manage BlackList
          </span>
        </nav>
      </div>

      <div className="flex items-center gap-3">
        <Ban className="h-6 w-6 text-rose-600 dark:text-rose-400" />
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Manage BlackList
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Suppress opt-out and DND mobile numbers from outgoing SMS campaigns
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleAdd}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Add Number to BlackList
          </h2>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
              Mobile Number
            </label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+919820001122"
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
              Reason
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Customer opt-out request"
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            <span>{submitting ? 'Blocking...' : 'Add to BlackList'}</span>
          </button>
        </form>

        <section className="rounded-xl border border-slate-200 bg-white lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Blocked Numbers ({filtered.length})
            </h2>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search phone or reason..."
                className="h-9 w-56 rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-8 text-xs focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-5">
              <div className="h-28 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="px-5 py-3">Mobile Number</th>
                    <th className="px-5 py-3">Reason</th>
                    <th className="px-5 py-3">Added</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-5 py-8 text-center text-xs text-slate-500 dark:text-slate-400"
                      >
                        No blacklisted numbers found.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-900 tabular-nums dark:text-white">
                          {item.phone}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                          {item.reason}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50"
                            aria-label={`Remove ${item.phone}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
