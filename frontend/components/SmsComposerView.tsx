import { useEffect, useState, type FormEvent } from 'react';
import { Home, Send, Trash2 } from 'lucide-react';
import { ROUTE_PATHS } from '../routes';
import { api } from '../services/api';
import type {
  ContactGroup,
  PageRouteKey,
  SenderIdRecord,
  SmsCampaign,
  SmsChannel,
  SmsMode,
  SmsStatus,
  SmsTemplateRecord,
} from '../types';

interface SmsComposerViewProps {
  variant: 'compose-sms' | 'bulk-sms' | 'customized-sms' | 'rcs';
  onCreditsRefresh: () => void;
  onNavigate?: (route: PageRouteKey) => void;
}

const VARIANT_META: Record<
  SmsComposerViewProps['variant'],
  { title: string; subtitle: string; mode: SmsMode; channel: SmsChannel }
> = {
  'compose-sms': {
    title: 'Compose SMS',
    subtitle: 'Send direct single or multi-number SMS messages using an approved Sender ID',
    mode: 'Compose',
    channel: 'SMS',
  },
  'bulk-sms': {
    title: 'Bulk SMS',
    subtitle: 'Dispatch high-volume SMS batches to a saved Contact Group or recipient list',
    mode: 'Bulk',
    channel: 'SMS',
  },
  'customized-sms': {
    title: 'Customized SMS',
    subtitle: 'Send personalized messages using dynamic {{name}} and {{code}} placeholders',
    mode: 'Customized',
    channel: 'SMS',
  },
  rcs: {
    title: 'RCS Rich Campaigns',
    subtitle: 'Create and dispatch verified Rich Communication Services (RCS) campaigns',
    mode: 'Bulk',
    channel: 'RCS',
  },
};

export function SmsComposerView({
  variant,
  onCreditsRefresh,
  onNavigate,
}: SmsComposerViewProps) {
  const meta = VARIANT_META[variant];

  const [senders, setSenders] = useState<SenderIdRecord[]>([]);
  const [groups, setGroups] = useState<ContactGroup[]>([]);
  const [templates, setTemplates] = useState<SmsTemplateRecord[]>([]);
  const [campaigns, setCampaigns] = useState<SmsCampaign[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [senderId, setSenderId] = useState('FUNDBL');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [recipientsText, setRecipientsText] = useState('+919820451120');
  const [csvData, setCsvData] = useState(
    '+919820451120,Riya,PB-4410\n+919910274410,Vikram,PB-8821'
  );
  const [message, setMessage] = useState(
    variant === 'customized-sms'
      ? 'Hi {{name}}, your verification reference is {{code}}.'
      : ''
  );
  const [status, setStatus] = useState<SmsStatus>('Delivered');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setNotice(null);
    setError(null);
    setSelectedTemplateId('');
    if (variant === 'customized-sms' && !message) {
      setMessage('Hi {{name}}, your verification reference is {{code}}.');
    }
  }, [variant]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [senderList, groupList, templateList, campaignList] = await Promise.all([
        api.getSenderIds(),
        api.getGroups(),
        api.getTemplates(),
        api.getSmsCampaigns(),
      ]);
      setSenders(senderList);
      setGroups(groupList);
      setTemplates(templateList);
      setCampaigns(campaignList);
      const firstApproved = senderList.find((s) => s.status === 'Approved');
      if (firstApproved) setSenderId(firstApproved.senderId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load SMS workspace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const mappedTemplates = templates.filter(
    (t) => t.senderId === senderId && t.category
  );

  const handleSelectTemplate = (tplId: string) => {
    setSelectedTemplateId(tplId);
    const tpl = templates.find((t) => t.id === tplId);
    if (tpl) {
      setMessage(tpl.content);
      if (!title) setTitle(tpl.templateName);
    }
  };

  const parsedRecipientsCount = (() => {
    if (variant === 'bulk-sms' && selectedGroupId) {
      const grp = groups.find((g) => g.id === selectedGroupId);
      if (grp) return Math.max(1, grp.contacts.length);
    }
    if (variant === 'customized-sms') {
      return Math.max(
        1,
        csvData
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean).length
      );
    }
    return Math.max(
      1,
      recipientsText
        .split(/[\s,\n]+/)
        .map((n) => n.trim())
        .filter(Boolean).length
    );
  })();

  const previewCustomized = (() => {
    const firstLine = csvData
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)[0];
    if (!firstLine) return message;
    const [, name = 'Customer', code = '1234'] = firstLine
      .split(',')
      .map((p) => p.trim());
    return message.replace(/\{\{name\}\}/gi, name).replace(/\{\{code\}\}/gi, code);
  })();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setNotice(null);

    try {
      const created = await api.createSmsCampaign({
        title: title.trim() || `${meta.title} (${new Date().toLocaleTimeString()})`,
        mode: meta.mode,
        channel: meta.channel,
        senderId,
        recipientCount: parsedRecipientsCount,
        message,
        status,
      });
      setCampaigns((prev) => [created, ...prev]);
      setTitle('');
      if (variant !== 'customized-sms') setMessage('');
      setNotice(
        `${meta.channel} campaign "${created.title}" queued for ${created.recipientCount.toLocaleString()} recipient(s).`
      );
      onCreditsRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send campaign.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteSmsCampaign(id);
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete record.');
    }
  };

  const matchingHistory = campaigns.filter((c) =>
    variant === 'rcs'
      ? c.channel === 'RCS'
      : c.channel === 'SMS' &&
        (variant === 'compose-sms'
          ? c.mode === 'Compose'
          : variant === 'bulk-sms'
          ? c.mode === 'Bulk'
          : c.mode === 'Customized')
  );

  const segmentCount = Math.max(1, Math.ceil(message.length / 160));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {meta.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {meta.subtitle}
          </p>
        </div>

        {onNavigate && (
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs">
            <a
              href={ROUTE_PATHS.Dashboard}
              onClick={(e) => {
                e.preventDefault();
                onNavigate('Dashboard');
              }}
              className="inline-flex items-center gap-1 text-slate-500 hover:text-blue-600 dark:text-slate-400"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Home</span>
            </a>
            <span className="text-slate-400">&gt;</span>
            <span className="font-semibold text-blue-600 dark:text-blue-400">
              {meta.title}
            </span>
          </nav>
        )}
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

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                Campaign Name
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`e.g. ${meta.title} Batch`}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                Sender ID (Header)
              </label>
              <select
                value={senderId}
                onChange={(e) => {
                  setSenderId(e.target.value);
                  setSelectedTemplateId('');
                }}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                {senders.map((s) => (
                  <option key={s.id} value={s.senderId}>
                    {s.senderId} ({s.status})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {mappedTemplates.length > 0 && (
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                DLT Mapped Template (Optional)
              </label>
              <select
                value={selectedTemplateId}
                onChange={(e) => handleSelectTemplate(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="">-- Select mapped template for {senderId} --</option>
                {mappedTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.templateName} [{t.category}] · {t.dltTemplateId}
                  </option>
                ))}
              </select>
            </div>
          )}

          {variant === 'bulk-sms' && (
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                Target Contact Group (Optional)
              </label>
              <select
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="">Manual phone numbers below</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.contacts.length} contacts)
                  </option>
                ))}
              </select>
            </div>
          )}

          {variant === 'customized-sms' ? (
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                Recipient Data Rows (phone,name,code)
              </label>
              <textarea
                rows={3}
                value={csvData}
                onChange={(e) => setCsvData(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          ) : (
            (!selectedGroupId || variant !== 'bulk-sms') && (
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                  Mobile Numbers (comma or newline separated)
                </label>
                <textarea
                  rows={2}
                  value={recipientsText}
                  onChange={(e) => setRecipientsText(e.target.value)}
                  placeholder="+919820451120, +919910274410"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            )
          )}

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                {meta.channel} Message Text
              </label>
              <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                {message.length} chars · {segmentCount} credit/recipient ·{' '}
                {parsedRecipientsCount} recipient(s)
              </span>
            </div>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`Write your ${meta.channel} message...`}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {variant === 'customized-sms' && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
              <span className="font-semibold">Row 1 Preview:</span>{' '}
              {previewCustomized}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as SmsStatus)}
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="Delivered">Send Immediately</option>
              <option value="Scheduled">Schedule Batch</option>
              <option value="Draft">Save Draft</option>
            </select>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? 'Sending...' : `Send ${meta.channel}`}</span>
            </button>
          </div>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Recent {meta.title} Logs
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Saved automatically to your backend database
          </p>

          {loading ? (
            <div className="mt-4 space-y-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800"
                />
              ))}
            </div>
          ) : matchingHistory.length === 0 ? (
            <div className="mt-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No {meta.title} dispatches yet. Send your first one on the left.
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {matchingHistory.slice(0, 6).map((c) => (
                <div key={c.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {c.title}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {c.senderId} · {c.recipientCount.toLocaleString()} recipients ·{' '}
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {c.status}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50"
                    aria-label={`Delete ${c.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
