import { useEffect, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import type { SmsCampaign, SmsMode } from '../types';

type ModeFilter = 'All' | SmsMode;

export function ReportsView() {
  const [campaigns, setCampaigns] = useState<SmsCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('All');

  useEffect(() => {
    setLoading(true);
    api
      .getSmsCampaigns()
      .then((list) => {
        setCampaigns(list);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load reports.');
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = campaigns.filter((c) => {
    const matchesMode = modeFilter === 'All' || c.mode === modeFilter;
    const matchesQuery =
      !query.trim() ||
      c.title.toLowerCase().includes(query.toLowerCase()) ||
      c.senderId.toLowerCase().includes(query.toLowerCase());
    return matchesMode && matchesQuery;
  });

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Title',
      'Mode',
      'Channel',
      'SenderID',
      'Submitted',
      'Delivered',
      'Failed',
      'Pending',
      'Status',
      'CreatedAt',
    ];
    const rows = filtered.map((c) => [
      c.id,
      `"${c.title.replace(/"/g, '""')}"`,
      c.mode,
      c.channel,
      c.senderId,
      c.recipientCount,
      c.deliveredCount,
      c.failedCount,
      c.pendingCount,
      c.status,
      c.createdAt,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sms-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteSmsCampaign(id);
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete entry.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            SMS & RCS Delivery Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Detailed delivery breakdown across submitted, delivered, failed, and pending messages
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reports..."
              className="h-9 w-56 rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-8 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(['All', 'Compose', 'Bulk', 'Customized', 'API'] as ModeFilter[]).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setModeFilter(tab)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    modeFilter === tab
                      ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              )
            )}
          </div>
        </div>

        {loading ? (
          <div className="space-y-2 p-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="px-5 py-3">Campaign</th>
                  <th className="px-5 py-3">Mode / Sender</th>
                  <th className="px-5 py-3 text-right">Submitted</th>
                  <th className="px-5 py-3 text-right">Delivered</th>
                  <th className="px-5 py-3 text-right">Failed</th>
                  <th className="px-5 py-3 text-right">Pending</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-slate-100">
                      {c.title}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 dark:text-slate-400">
                      {c.mode} · {c.channel} · <span className="font-mono">{c.senderId}</span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-blue-600 tabular-nums dark:text-blue-400">
                      {c.recipientCount.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-emerald-600 tabular-nums dark:text-emerald-400">
                      {c.deliveredCount.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-red-600 tabular-nums dark:text-red-400">
                      {c.failedCount.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-amber-600 tabular-nums dark:text-amber-400">
                      {c.pendingCount.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {c.status}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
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
