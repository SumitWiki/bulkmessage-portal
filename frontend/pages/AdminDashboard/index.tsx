import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Database,
  Globe,
  RefreshCw,
  ShieldCheck,
  UserCog,
  Users,
} from 'lucide-react';
import { getRoutePath } from '../../routes';
import { api } from '../../services/api';
import type { AdminOverviewResponse, PageRouteKey } from '../../types';

interface AdminDashboardPageProps {
  onNavigate: (route: PageRouteKey) => void;
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function AdminDashboardPage({ onNavigate }: AdminDashboardPageProps) {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await api.getAdminOverview();
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Admin overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOverview();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Super Admin Console
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Account provisioning, login type routing, permission governance, and live session telemetry.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadOverview()}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Quick Admin Navigation Tiles */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <a
          href={getRoutePath('AdminUsers', 'admin')}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('AdminUsers');
          }}
          className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              <UserCog className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Users &amp; Sub-Users
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Create accounts &amp; assign permissions
              </div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
        </a>

        <a
          href={getRoutePath('AdminSessions', 'admin')}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('AdminSessions');
          }}
          className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Login &amp; Session Audit
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Track login, logout &amp; active duration
              </div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-600" />
        </a>

        <a
          href={getRoutePath('AdminDataset', 'admin')}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('AdminDataset');
          }}
          className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Dataset &amp; Notices
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Edit global brand &amp; notice board
              </div>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-600" />
        </a>
      </section>

      {/* KPI Metrics */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Total Accounts</span>
            <Users className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {data?.stats.totalUsers ?? 0}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {data?.stats.subUsers ?? 0} Sub-Users · {data?.stats.suspendedUsers ?? 0} Suspended
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Active Sessions</span>
            <Activity className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
            {data?.stats.activeSessions ?? 0}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {data?.stats.totalSessionLogs ?? 0} total recorded logins
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>Allocated Credits</span>
            <ShieldCheck className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {(data?.stats.totalSmsCredits ?? 0).toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across all user &amp; admin wallets
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <span>System Records</span>
            <Database className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {(data?.stats.totalCampaigns ?? 0) +
              (data?.stats.totalTemplates ?? 0) +
              (data?.stats.totalProjects ?? 0)}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Campaigns, DLT &amp; Cloud projects
          </div>
        </div>
      </section>

      {/* Domain & .env Subdomain Configuration Card */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            <Globe className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Two-Subdomain Routing (.env Configured)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Update <span className="font-mono">backend/.env</span> &amp;{' '}
              <span className="font-mono">frontend/.env</span> to bind your domain without changing code.
            </p>
          </div>
        </div>

        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Normal User Portal (Isolated)
            </div>
            <div className="mt-1 font-mono text-base font-bold text-blue-700 dark:text-blue-400">
              https://{data?.domainConfig.wwwHost ?? 'www.website.com'}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Serves Admin &amp; Sub-User accounts with <span className="font-mono">UserPortal</span> or{' '}
              <span className="font-mono">Both</span> login type. Local port:{' '}
              <span className="font-mono">http://localhost:3000</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Dedicated Admin Panel (Isolated)
            </div>
            <div className="mt-1 font-mono text-base font-bold text-slate-900 dark:text-white">
              https://{data?.domainConfig.adminHost ?? 'www.admin.website.com'}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Runs strictly separate from User Portal for <span className="font-mono">SuperAdmin</span>{' '}
              accounts. Local port: <span className="font-mono">http://localhost:4000</span>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Session Logs */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Recent Login Activity
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('AdminSessions')}
            className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            View All Sessions
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-800/70 dark:text-slate-300">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Portal</th>
                <th className="px-4 py-3">Login Time</th>
                <th className="px-4 py-3">Logout Time</th>
                <th className="px-4 py-3 text-right">Duration</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(data?.recentSessions ?? []).map((ses) => (
                <tr key={ses.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {ses.fullName}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">
                      @{ses.username} · {ses.role}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">
                    {ses.portalType}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600 tabular-nums dark:text-slate-300">
                    {new Date(ses.loginAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-500 tabular-nums dark:text-slate-400">
                    {ses.logoutAt ? new Date(ses.logoutAt).toLocaleString() : '—'}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                    {formatDuration(ses.durationSeconds)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        ses.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                          : ses.status === 'Revoked'
                          ? 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {ses.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
