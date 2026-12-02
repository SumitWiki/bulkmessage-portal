import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Gauge,
  Home,
  IdCard,
  Mail,
  Megaphone,
  MessageSquareMore,
  Search,
  Send,
  Table2,
  Users,
  XCircle,
} from 'lucide-react';
import { hasPermission, ROUTE_PATHS } from '../../routes';
import { api } from '../../services/api';
import type {
  NoticeBoardConfig,
  OverviewResponse,
  PageRouteKey,
  PermissionKey,
  PublicUser,
  SenderWiseRow,
} from '../../types';

interface DashboardPageProps {
  user: PublicUser;
  onNavigate: (route: PageRouteKey) => void;
  onCreditsSync: (credits: number) => void;
}

const QUICK_TILES: Array<{
  route: PageRouteKey;
  permission: PermissionKey;
  label: string;
  Icon: typeof Mail;
  bgClass: string;
  iconColorClass: string;
}> = [
  {
    route: 'ComposeSms',
    permission: 'compose_sms',
    label: 'Compose SMS',
    Icon: Mail,
    bgClass: 'bg-blue-100/80 dark:bg-blue-950/60',
    iconColorClass: 'text-blue-700 dark:text-blue-300',
  },
  {
    route: 'BulkUpload',
    permission: 'compose_sms',
    label: 'Bulk SMS',
    Icon: Mail,
    bgClass: 'bg-violet-100/80 dark:bg-violet-950/60',
    iconColorClass: 'text-violet-700 dark:text-violet-300',
  },
  {
    route: 'CustomizedSms',
    permission: 'compose_sms',
    label: 'Customized SMS',
    Icon: Mail,
    bgClass: 'bg-teal-100/80 dark:bg-teal-950/60',
    iconColorClass: 'text-teal-700 dark:text-teal-300',
  },
  {
    route: 'ManageGroups',
    permission: 'manage_groups',
    label: 'Manage Groups',
    Icon: Users,
    bgClass: 'bg-fuchsia-100/80 dark:bg-fuchsia-950/60',
    iconColorClass: 'text-fuchsia-700 dark:text-fuchsia-300',
  },
  {
    route: 'ManageSender',
    permission: 'manage_dlt',
    label: 'Apply Sender ID',
    Icon: IdCard,
    bgClass: 'bg-amber-100/80 dark:bg-amber-950/60',
    iconColorClass: 'text-amber-600 dark:text-amber-300',
  },
  {
    route: 'Reports',
    permission: 'reports',
    label: 'SMS Report',
    Icon: FileText,
    bgClass: 'bg-rose-100/80 dark:bg-rose-950/60',
    iconColorClass: 'text-rose-600 dark:text-rose-300',
  },
];

function formatDateInput(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function DashboardPage({
  user,
  onNavigate,
  onCreditsSync,
}: DashboardPageProps) {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [senderRows, setSenderRows] = useState<SenderWiseRow[]>([]);
  const [noticeBoard, setNoticeBoard] = useState<NoticeBoardConfig | null>(null);
  const [hoveredSlice, setHoveredSlice] = useState<
    'delivered' | 'failed' | 'pending' | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const today = useMemo(() => formatDateInput(new Date()), []);
  const weekAgo = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return formatDateInput(d);
  }, []);

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [reportView, setReportView] = useState<'table' | 'chart'>('table');

  useEffect(() => {
    let active = true;
    setLoading(true);

    Promise.all([api.getOverview(), api.getNoticeBoard().catch(() => null)])
      .then(([res, noticeRes]) => {
        if (!active) return;
        setData(res);
        setSenderRows(res.senderWiseReport);
        if (noticeRes) setNoticeBoard(noticeRes);
        onCreditsSync(res.smsCredits);
        setError(null);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load dashboard.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [onCreditsSync]);

  const handleDateSearch = async () => {
    setSearching(true);
    setError(null);
    try {
      const rows = await api.getSenderWiseReport(fromDate, toDate);
      setSenderRows(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to filter sender report.');
    } finally {
      setSearching(false);
    }
  };

  // Donut chart geometry
  const sms = data?.todaySmsReport ?? {
    submitted: 0,
    delivered: 0,
    failed: 0,
    pending: 0,
  };
  const totalForChart = Math.max(1, sms.delivered + sms.failed + sms.pending);
  const deliveredPct = Number(((sms.delivered / totalForChart) * 100).toFixed(1));
  const failedPct = Number(((sms.failed / totalForChart) * 100).toFixed(1));
  const pendingPct = Number(
    Math.max(0, 100 - deliveredPct - failedPct).toFixed(1)
  );

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const deliveredLen = (deliveredPct / 100) * circumference;
  const failedLen = (failedPct / 100) * circumference;
  const pendingLen = Math.max(0, circumference - deliveredLen - failedLen);

  // Mid-angle labels for donut slices
  const deliveredMidDeg = -90 + (deliveredPct / 100) * 180;
  const failedMidDeg = -90 + ((deliveredPct + failedPct / 2) / 100) * 360;

  const labelPos = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return {
      x: 90 + Math.cos(rad) * radius,
      y: 90 + Math.sin(rad) * radius,
    };
  };

  const deliveredLabel = labelPos(deliveredMidDeg);
  const failedLabel = labelPos(failedMidDeg);

  // Sender totals
  const totals = senderRows.reduce(
    (acc, r) => ({
      campaigns: acc.campaigns + r.campaigns,
      submitted: acc.submitted + r.submitted,
      delivered: acc.delivered + r.delivered,
      failed: acc.failed + r.failed,
      pending: acc.pending + r.pending,
    }),
    { campaigns: 0, submitted: 0, delivered: 0, failed: 0, pending: 0 }
  );

  const maxSenderSubmitted = Math.max(1, ...senderRows.map((r) => r.submitted));
  const allowedTiles = QUICK_TILES.filter((tile) =>
    hasPermission(user, tile.permission)
  );

  const activeSliceInfo =
    hoveredSlice === 'delivered'
      ? { label: 'Delivered', value: sms.delivered, pct: deliveredPct, color: 'text-emerald-600 dark:text-emerald-400' }
      : hoveredSlice === 'failed'
      ? { label: 'Failed', value: sms.failed, pct: failedPct, color: 'text-red-600 dark:text-red-400' }
      : hoveredSlice === 'pending'
      ? { label: 'Pending', value: sms.pending, pct: pendingPct, color: 'text-amber-500 dark:text-amber-400' }
      : { label: 'Delivered Rate', value: sms.delivered, pct: deliveredPct, color: 'text-slate-900 dark:text-white' };

  return (
    <div className="space-y-6">
      {/* Header & Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-800 dark:text-white">
            Dashboard
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Signed in as <span className="font-semibold text-slate-700 dark:text-slate-200">@{user.username}</span> ·{' '}
            <span>{user.role}</span>
          </p>
        </div>
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"
        >
          <a
            href={ROUTE_PATHS.Dashboard}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('Dashboard');
            }}
            className="inline-flex items-center gap-1 text-slate-500 transition-colors hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Home</span>
          </a>
          <span>&gt;</span>
          <span className="font-semibold text-blue-600 dark:text-blue-400">Dashboard</span>
        </nav>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Permission-Filtered Quick-Action Tiles */}
      {allowedTiles.length > 0 && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {allowedTiles.map((tile) => {
            const Icon = tile.Icon;
            return (
              <a
                key={tile.route}
                href={ROUTE_PATHS[tile.route]}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(tile.route);
                }}
                className="group flex cursor-pointer items-center gap-4 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${tile.bgClass} ${tile.iconColorClass}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-display text-[15px] font-semibold text-slate-800 transition-colors group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-300">
                  {tile.label}
                </span>
              </a>
            );
          })}
        </section>
      )}

      {/* Today's SMS Report + RCS Campaign Stats */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Today's SMS Report + Interactive Donut Chart */}
        <div className="rounded-xl border border-slate-200 bg-white shadow-2xs lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              <BarChart3 className="h-4 w-4" />
            </span>
            <h2 className="font-display text-sm font-bold text-slate-800 dark:text-white">
              Today&apos;s SMS Report
            </h2>
          </div>

          <div className="p-5">
            {loading ? (
              <div className="h-64 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-4 text-center dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="font-mono text-xl sm:text-2xl font-bold text-blue-700 tabular-nums dark:text-blue-400">
                      {sms.submitted.toLocaleString()}
                    </div>
                    <div className="mt-1 text-[11px] font-semibold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                      Submitted
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-4 text-center dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="font-mono text-xl sm:text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                      {sms.delivered.toLocaleString()}
                    </div>
                    <div className="mt-1 text-[11px] font-semibold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                      Delivered
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-4 text-center dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="font-mono text-xl sm:text-2xl font-bold text-red-600 tabular-nums dark:text-red-400">
                      {sms.failed.toLocaleString()}
                    </div>
                    <div className="mt-1 text-[11px] font-semibold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                      Failed
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-4 text-center dark:border-slate-800 dark:bg-slate-950/60">
                    <div className="font-mono text-xl sm:text-2xl font-bold text-amber-500 tabular-nums dark:text-amber-400">
                      {sms.pending.toLocaleString()}
                    </div>
                    <div className="mt-1 text-[11px] font-semibold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                      Pending
                    </div>
                  </div>
                </div>

                {/* Interactive SVG Donut Chart */}
                <div className="mt-6 flex flex-col items-center">
                  <div className="relative flex items-center justify-center">
                    <svg
                      viewBox="0 0 180 180"
                      className="h-52 w-52"
                      role="img"
                      aria-label={`Delivered ${deliveredPct}%, Failed ${failedPct}%, Pending ${pendingPct}%`}
                    >
                      <g transform="rotate(-90 90 90)">
                        <circle
                          cx="90"
                          cy="90"
                          r={radius}
                          fill="none"
                          stroke="#6fbe74"
                          strokeWidth={hoveredSlice === 'delivered' ? 40 : 36}
                          strokeDasharray={`${deliveredLen} ${circumference}`}
                          strokeDashoffset={0}
                          className="cursor-pointer transition-all"
                          onMouseEnter={() => setHoveredSlice('delivered')}
                          onMouseLeave={() => setHoveredSlice(null)}
                        />
                        <circle
                          cx="90"
                          cy="90"
                          r={radius}
                          fill="none"
                          stroke="#ea8d94"
                          strokeWidth={hoveredSlice === 'failed' ? 40 : 36}
                          strokeDasharray={`${failedLen} ${circumference}`}
                          strokeDashoffset={-deliveredLen}
                          className="cursor-pointer transition-all"
                          onMouseEnter={() => setHoveredSlice('failed')}
                          onMouseLeave={() => setHoveredSlice(null)}
                        />
                        {pendingLen > 0.5 && (
                          <circle
                            cx="90"
                            cy="90"
                            r={radius}
                            fill="none"
                            stroke="#f5c06b"
                            strokeWidth={hoveredSlice === 'pending' ? 40 : 36}
                            strokeDasharray={`${pendingLen} ${circumference}`}
                            strokeDashoffset={-(deliveredLen + failedLen)}
                            className="cursor-pointer transition-all"
                            onMouseEnter={() => setHoveredSlice('pending')}
                            onMouseLeave={() => setHoveredSlice(null)}
                          />
                        )}
                      </g>

                      {deliveredPct >= 6 && (
                        <text
                          x={deliveredLabel.x}
                          y={deliveredLabel.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          className="pointer-events-none fill-white text-[10px] font-bold"
                        >
                          {deliveredPct}%
                        </text>
                      )}
                      {failedPct >= 6 && (
                        <text
                          x={failedLabel.x}
                          y={failedLabel.y}
                          textAnchor="middle"
                          dominantBaseline="central"
                          className="pointer-events-none fill-white text-[10px] font-bold"
                        >
                          {failedPct}%
                        </text>
                      )}
                    </svg>

                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className={`font-mono text-base font-bold tabular-nums ${activeSliceInfo.color}`}>
                        {activeSliceInfo.pct}%
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {activeSliceInfo.label}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-center gap-5 text-xs text-slate-600 dark:text-slate-300">
                    <button
                      type="button"
                      onMouseEnter={() => setHoveredSlice('delivered')}
                      onMouseLeave={() => setHoveredSlice(null)}
                      className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span className="h-2.5 w-2.5 rounded-full bg-[#6fbe74]" />
                      Delivered ({sms.delivered.toLocaleString()})
                    </button>
                    <button
                      type="button"
                      onMouseEnter={() => setHoveredSlice('failed')}
                      onMouseLeave={() => setHoveredSlice(null)}
                      className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span className="h-2.5 w-2.5 rounded-full bg-[#ea8d94]" />
                      Failed ({sms.failed.toLocaleString()})
                    </button>
                    <button
                      type="button"
                      onMouseEnter={() => setHoveredSlice('pending')}
                      onMouseLeave={() => setHoveredSlice(null)}
                      className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span className="h-2.5 w-2.5 rounded-full bg-[#f5c06b]" />
                      Pending ({sms.pending.toLocaleString()})
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* RCS Campaign Stats */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white shadow-2xs lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300">
                <MessageSquareMore className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-sm font-bold text-slate-800 dark:text-white">
                  RCS Campaign Stats{' '}
                  <span className="ml-1 text-xs font-normal text-slate-400">
                    Last 7 days
                  </span>
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 p-5">
              <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                  <Send className="h-4 w-4" />
                </span>
                <div>
                  <div className="font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                    {(data?.rcsStats.submitted ?? 0).toLocaleString()}
                  </div>
                  <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-500">
                    Submitted
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <div>
                  <div className="font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                    {(data?.rcsStats.delivered ?? 0).toLocaleString()}
                  </div>
                  <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-500">
                    Delivered
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
                  <XCircle className="h-4 w-4" />
                </span>
                <div>
                  <div className="font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                    {(data?.rcsStats.failed ?? 0).toLocaleString()}
                  </div>
                  <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-500">
                    Failed
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                  <Clock className="h-4 w-4" />
                </span>
                <div>
                  <div className="font-mono text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                    {(data?.rcsStats.awaited ?? 0).toLocaleString()}
                  </div>
                  <div className="text-[10px] font-semibold tracking-wider uppercase text-slate-500">
                    Awaited
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 px-5 py-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              {hasPermission(user, 'rcs') && (
                <button
                  type="button"
                  onClick={() => onNavigate('Rcs')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Gauge className="h-3.5 w-3.5" />
                  Dashboard
                </button>
              )}
              {hasPermission(user, 'manage_dlt') && (
                <button
                  type="button"
                  onClick={() => onNavigate('ManageTemplate')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Templates
                </button>
              )}
              {hasPermission(user, 'reports') && (
                <button
                  type="button"
                  onClick={() => onNavigate('Reports')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  Reports
                </button>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 text-xs">
              {hasPermission(user, 'rcs') ? (
                <a
                  href={ROUTE_PATHS.Rcs}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('Rcs');
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-blue-700 transition-colors hover:text-blue-800 hover:underline dark:text-blue-400"
                >
                  <span>View Full RCS Dashboard</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              ) : (
                <span className="text-slate-400">RCS read-only summary</span>
              )}
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {weekAgo} to {today}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Sender ID wise SMS Report */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-950 dark:text-fuchsia-300">
              <IdCard className="h-4 w-4" />
            </span>
            <h2 className="font-display text-sm font-bold text-slate-800 dark:text-white">
              Sender ID wise SMS Report{' '}
              <span className="ml-2 font-mono text-xs font-normal text-slate-400 tabular-nums">
                {fromDate} to {toDate}
              </span>
            </h2>
          </div>
        </div>

        <div className="p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-[11px] font-semibold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                  From Date
                </label>
                <div className="relative mt-1">
                  <Calendar className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="h-10 rounded-lg border border-slate-200 bg-white pr-3 pl-9 font-mono text-xs text-slate-800 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                  To Date
                </label>
                <div className="relative mt-1">
                  <Calendar className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="h-10 rounded-lg border border-slate-200 bg-white pr-3 pl-9 font-mono text-xs text-slate-800 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleDateSearch}
                disabled={searching}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
              >
                <Search className="h-3.5 w-3.5" />
                <span>{searching ? 'Searching...' : 'Search'}</span>
              </button>
            </div>

            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-950">
              <button
                type="button"
                onClick={() => setReportView('table')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  reportView === 'table'
                    ? 'bg-white text-blue-700 shadow-2xs dark:bg-slate-800 dark:text-blue-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Table
              </button>
              <button
                type="button"
                onClick={() => setReportView('chart')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  reportView === 'chart'
                    ? 'bg-white text-blue-700 shadow-2xs dark:bg-slate-800 dark:text-blue-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Chart
              </button>
            </div>
          </div>

          {reportView === 'table' ? (
            <div className="mt-5 overflow-x-auto rounded-lg border border-slate-100 dark:border-slate-800">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-slate-50 text-[11px] font-bold tracking-wider uppercase text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                    <th className="px-4 py-3">Sender ID</th>
                    <th className="px-4 py-3 text-right">Campaigns</th>
                    <th className="px-4 py-3 text-right">Submitted</th>
                    <th className="px-4 py-3 text-right">Delivered</th>
                    <th className="px-4 py-3 text-right">Failed</th>
                    <th className="px-4 py-3 text-right">Pending</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {senderRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400"
                      >
                        No SMS records found for the selected date range.
                      </td>
                    </tr>
                  ) : (
                    senderRows.map((row) => (
                      <tr
                        key={row.senderId}
                        className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-4 py-3">
                          <span className="inline-block rounded-md bg-blue-100/80 px-2.5 py-1 font-mono text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                            {row.senderId}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-medium text-slate-700 tabular-nums dark:text-slate-300">
                          {row.campaigns}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                          {row.submitted.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                          {row.delivered.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                          {row.failed.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                          {row.pending.toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {senderRows.length > 0 && (
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 bg-slate-50/70 font-bold dark:border-slate-700 dark:bg-slate-800/40">
                      <td className="px-4 py-3 text-xs text-slate-900 dark:text-white">
                        Total ({senderRows.length} Sender IDs)
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-900 tabular-nums dark:text-white">
                        {totals.campaigns}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-900 tabular-nums dark:text-white">
                        {totals.submitted.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-emerald-600 tabular-nums dark:text-emerald-400">
                        {totals.delivered.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-red-600 tabular-nums dark:text-red-400">
                        {totals.failed.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-amber-600 tabular-nums dark:text-amber-400">
                        {totals.pending.toLocaleString()}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          ) : (
            <div className="mt-5 space-y-3 rounded-xl border border-slate-100 p-4 dark:border-slate-800">
              {senderRows.map((row) => {
                const widthPct = Math.max(
                  4,
                  Math.round((row.submitted / maxSenderSubmitted) * 100)
                );
                const delivPct =
                  row.submitted > 0
                    ? Math.round((row.delivered / row.submitted) * 100)
                    : 0;
                return (
                  <div key={row.senderId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-blue-700 dark:text-blue-300">
                        {row.senderId}
                      </span>
                      <span className="font-mono text-slate-600 tabular-nums dark:text-slate-400">
                        {row.delivered.toLocaleString()} / {row.submitted.toLocaleString()}{' '}
                        delivered ({delivPct}%)
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Dynamic Notice Board (Editable by Super Admin in Admin Console) */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-300">
              <Megaphone className="h-4 w-4" />
            </span>
            <h2 className="font-display text-sm font-bold text-slate-800 dark:text-white">
              Notice Board
            </h2>
          </div>
          {noticeBoard?.updatedAt && (
            <span className="font-mono text-[11px] text-slate-400">
              Updated {new Date(noticeBoard.updatedAt).toLocaleDateString()}
            </span>
          )}
        </div>

        <div className="space-y-4 p-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {noticeBoard?.title ?? 'DLT Template Mapping – Important Update'}
          </h3>
          <p>
            {noticeBoard?.summary ??
              'All SMS templates must now be mapped with their respective Header (Sender) and Category (Implicit or Explicit).'}
          </p>

          <div>
            <div className="font-semibold text-slate-900 dark:text-white">Important:</div>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {(noticeBoard?.importantBullets ?? [
                'Please map all existing templates immediately.',
                'Unmapped templates will not appear in the template selection box during SMS composition.',
                'Explicit templates cannot be used for sending SMS between 10:00 AM and 09:00 PM.',
              ]).map((bullet, idx) => (
                <li key={idx}>{bullet}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              How to Map a Template
            </h4>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              {(noticeBoard?.steps ?? [
                'Go to Manage Template.',
                'Click Edit on the required template.',
                'Select the appropriate SENDER (Header).',
                'Select the applicable Category – Implicit or Explicit.',
                'Click Save.',
              ]).map((step, idx) => (
                <li key={idx}>
                  {idx === 0 && hasPermission(user, 'manage_dlt') ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('ManageTemplate')}
                      className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {step}
                    </button>
                  ) : (
                    step
                  )}
                </li>
              ))}
            </ol>
          </div>

          <p>
            {noticeBoard?.closingNote ??
              'Please complete the mapping of all templates at the earliest to avoid any issues while composing or sending SMS.'}
          </p>
        </div>
      </section>
    </div>
  );
}
