import { useEffect, useState, type FormEvent } from 'react';
import { FileText, Home, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { ROUTE_PATHS } from '../../routes';
import { api } from '../../services/api';
import type { PageRouteKey, SenderIdRecord, SmsTemplateRecord } from '../../types';

interface ManageTemplatePageProps {
  onNavigate: (route: PageRouteKey) => void;
}

export function ManageTemplatePage({ onNavigate }: ManageTemplatePageProps) {
  const [templates, setTemplates] = useState<SmsTemplateRecord[]>([]);
  const [senders, setSenders] = useState<SenderIdRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SmsTemplateRecord | null>(null);

  const [templateName, setTemplateName] = useState('');
  const [dltTemplateId, setDltTemplateId] = useState('');
  const [senderId, setSenderId] = useState('FUNDBL');
  const [category, setCategory] = useState<'Implicit' | 'Explicit'>('Implicit');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([api.getTemplates(), api.getSenderIds()])
      .then(([tpls, sids]) => {
        setTemplates(tpls);
        setSenders(sids);
        if (sids[0]) setSenderId(sids[0].senderId);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load templates.'))
      .finally(() => setLoading(false));
  }, []);

  const openCreateModal = () => {
    setEditing(null);
    setTemplateName('');
    setDltTemplateId('');
    setSenderId(senders[0]?.senderId ?? 'FUNDBL');
    setCategory('Implicit');
    setContent('');
    setModalOpen(true);
  };

  const openEditModal = (tpl: SmsTemplateRecord) => {
    setEditing(tpl);
    setTemplateName(tpl.templateName);
    setDltTemplateId(tpl.dltTemplateId);
    setSenderId(tpl.senderId);
    setCategory(tpl.category);
    setContent(tpl.content);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        const updated = await api.updateTemplate(editing.id, {
          senderId,
          category,
          content,
        });
        setTemplates((prev) => prev.map((t) => (t.id === editing.id ? updated : t)));
      } else {
        const created = await api.createTemplate({
          templateName,
          dltTemplateId,
          senderId,
          category,
          content,
        });
        setTemplates((prev) => [created, ...prev]);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save template.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteTemplate(id);
      setTemplates((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete template.');
    }
  };

  const filtered = templates.filter((t) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      t.templateName.toLowerCase().includes(q) ||
      t.dltTemplateId.toLowerCase().includes(q) ||
      t.senderId.toLowerCase().includes(q) ||
      t.content.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2">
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
            Manage Template
          </span>
        </nav>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <FileText className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              DLT Template Management
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Map each template to its SENDER (Header) and Category (Implicit or Explicit)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold tracking-wide uppercase text-white hover:bg-emerald-800"
        >
          <Plus className="h-4 w-4" />
          <span>ADD TEMPLATE</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-blue-600 dark:text-blue-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search template name, DLT ID, or Sender..."
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-10 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        <div className="mt-5 overflow-x-auto rounded-lg border border-slate-100 dark:border-slate-800">
          {loading ? (
            <div className="h-32 animate-pulse bg-slate-100 dark:bg-slate-800" />
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-blue-800 text-xs font-bold tracking-wide uppercase text-white">
                  <th className="px-4 py-3.5">Template Name</th>
                  <th className="px-4 py-3.5">DLT Template ID</th>
                  <th className="px-4 py-3.5">Sender (Header)</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Content</th>
                  <th className="px-4 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((tpl) => (
                  <tr
                    key={tpl.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-white">
                      {tpl.templateName}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
                      {tpl.dltTemplateId}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-block rounded-full bg-blue-100/80 px-2.5 py-0.5 font-mono text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                        {tpl.senderId}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          tpl.category === 'Implicit'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {tpl.category}
                      </span>
                    </td>
                    <td className="max-w-xs truncate px-4 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {tpl.content}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(tpl)}
                          className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(tpl.id)}
                          className="rounded-md border border-rose-200 bg-rose-50 p-1.5 text-rose-600 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300"
                          aria-label={`Delete ${tpl.templateName}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {editing ? `Map Template: ${editing.templateName}` : 'Add DLT Template'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              {!editing && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                      Template Name
                    </label>
                    <input
                      type="text"
                      required
                      value={templateName}
                      onChange={(e) => setTemplateName(e.target.value)}
                      placeholder="OTP Verification"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                      DLT Template ID
                    </label>
                    <input
                      type="text"
                      required
                      value={dltTemplateId}
                      onChange={(e) => setDltTemplateId(e.target.value)}
                      placeholder="170717001122334455"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-mono text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                    SENDER (Header)
                  </label>
                  <select
                    value={senderId}
                    onChange={(e) => setSenderId(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                  >
                    {senders.map((s) => (
                      <option key={s.id} value={s.senderId}>
                        {s.senderId}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as 'Implicit' | 'Explicit')
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="Implicit">Implicit (24x7 Service)</option>
                    <option value="Explicit">Explicit (10 AM – 9 PM)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                  Template Content
                </label>
                <textarea
                  rows={3}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Your OTP is {#var#}..."
                  className="mt-1.5 w-full rounded-lg border border-slate-200 p-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
