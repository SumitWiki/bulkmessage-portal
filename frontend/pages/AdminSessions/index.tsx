import { useCallback, useEffect, useState } from 'react';
import { Activity, Ban, RefreshCw, Search } from 'lucide-react';
import { api } from '../../services/api';
import type { SessionLogRecord } from '../../types';

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function AdminSessionsPage() {
  const [sessions, setSessions] = useState<SessionLogRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'LoggedOut' | 'Revoked'>('All');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.getAdminSessions(statusFilter, query);
      setSessions(list);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load session logs.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, query]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handleRevoke = async (ses: SessionLogRecord) => {
    setError(null);
    setNotice(null);
    try {
      await api.revokeAdminSession(ses.id);
      setNotice(`Session for @${ses.username} was terminated and marked Revoked.`);
      await loadSessions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to revoke session.');
    }
  };

  const activeCount = sessions.filter((s) => s.status === 'Active').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Login, Logout &amp; Session Duration Audit
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real-time tracking of sign-in timestamps, last heartbeat, logout time, portal subdomain, IP address, and session length.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadSessions()}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh ({activeCount} active)</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          {notice}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by username or IP..."
            className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-xs text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Active', 'LoggedOut', 'Revoked'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:bg-slate-800/80 dark:text-slate-300">
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Portal</th>
                <th className="px-4 py-3">Login Time</th>
                <th className="px-4 py-3">Last Active</th>
                <th className="px-4 py-3">Logout Time</th>
                <th className="px-4 py-3 text-right">Session Duration</th>
                <th className="px-4 py-3">IP &amp; Client</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                    Loading session logs...
                  </td>
                </tr>
              ) : sessions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                    No session logs found for this filter.
                  </td>
                </tr>
              ) : (
                sessions.map((ses) => (
                  <tr key={ses.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {ses.fullName}
                      </div>
                      <div className="font-mono text-[11px] text-blue-600 dark:text-blue-400">
                        @{ses.username} ({ses.role})
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded px-2 py-0.5 font-mono text-[11px] font-semibold ${
                          ses.portalType === 'admin'
                            ? 'bg-slate-900 text-white dark:bg-indigo-600'
                            : 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                        }`}
                      >
                        {ses.portalType}
                      </span>
                    </td>

                    <td className="px-4 py-3 font-mono text-[11px] text-slate-700 tabular-nums dark:text-slate-300">
                      {new Date(ses.loginAt).toLocaleString()}
                    </td>

                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600 tabular-nums dark:text-slate-400">
                      {new Date(ses.lastActiveAt).toLocaleString()}
                    </td>

                    <td className="px-4 py-3 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                      {ses.logoutAt ? new Date(ses.logoutAt).toLocaleString() : '—'}
                    </td>

                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 tabular-nums dark:text-white">
                      {formatDuration(ses.durationSeconds)}
                    </td>

                    <td className="px-4 py-3">
                      <div className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                        {ses.ipAddress}
                      </div>
                      <div className="max-w-[160px] truncate text-[10px] text-slate-400">
                        {ses.userAgent}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          ses.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                            : ses.status === 'Revoked'
                            ? 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        <Activity className="h-3 w-3" />
                        {ses.status}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-right">
                      {ses.status === 'Active' ? (
                        <button
                          type="button"
                          onClick={() => void handleRevoke(ses)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300"
                        >
                          <Ban className="h-3 w-3" />
                          <span>Revoke</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">Ended</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
