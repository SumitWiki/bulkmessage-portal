import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import type { SenderIdRecord, SenderIdStatus } from '../types';

export function SenderIdsView() {
  const [senders, setSenders] = useState<SenderIdRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [senderId, setSenderId] = useState('');
  const [entityId, setEntityId] = useState('1701159842310094');
  const [category, setCategory] = useState<'Transactional' | 'Promotional' | 'Service'>(
    'Transactional'
  );
  const [purpose, setPurpose] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getSenderIds()
      .then(setSenders)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load Sender IDs.'))
      .finally(() => setLoading(false));
  }, []);

  const handleApply = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await api.createSenderId({
        senderId,
        entityId,
        category,
        purpose,
      });
      setSenders((prev) => [created, ...prev]);
      setSenderId('');
      setPurpose('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply Sender ID.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id: string, status: SenderIdStatus) => {
    try {
      const updated = await api.updateSenderIdStatus(id, status);
      setSenders((prev) => prev.map((s) => (s.id === id ? updated : s)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteSenderId(id);
      setSenders((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete Sender ID.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Apply Sender ID
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Register alphanumeric SMS headers and manage DLT Entity ID approvals
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleApply}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            New Sender ID Request
          </h2>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
              Sender ID (3–11 chars)
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={11}
              value={senderId}
              onChange={(e) => setSenderId(e.target.value.toUpperCase())}
              placeholder="e.g. MYBRND"
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm uppercase focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
              Entity ID
            </label>
            <input
              type="text"
              required
              value={entityId}
              onChange={(e) => setEntityId(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
              Category
            </label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as 'Transactional' | 'Promotional' | 'Service')
              }
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="Transactional">Transactional</option>
              <option value="Service">Service</option>
              <option value="Promotional">Promotional</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
              Purpose
            </label>
            <textarea
              rows={2}
              required
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="OTP and order confirmation alerts"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
          </button>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white lg:col-span-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Registered Sender IDs
            </h2>
          </div>

          {loading ? (
            <div className="p-5">
              <div className="h-32 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="px-5 py-3">Sender ID</th>
                    <th className="px-5 py-3">Category / Entity</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {senders.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3.5">
                        <div className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                          {s.senderId}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {s.purpose}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                        <div>{s.category}</div>
                        <div className="font-mono text-[11px]">{s.entityId}</div>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold">
                        <span
                          className={
                            s.status === 'Approved'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : s.status === 'Pending'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-red-600 dark:text-red-400'
                          }
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {s.status !== 'Approved' && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(s.id, 'Approved')}
                              className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Approve
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(s.id)}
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
        </div>
      </div>
    </div>
  );
}
