import { useEffect, useState, type FormEvent } from 'react';
import { Building2, Home, List, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { ROUTE_PATHS } from '../../routes';
import { api } from '../../services/api';
import type { EntityRecord, PageRouteKey } from '../../types';

interface ManageEntityPageProps {
  onNavigate: (route: PageRouteKey) => void;
}

function maskEntityId(id: string): string {
  if (id.length <= 6) return id;
  return `${id.slice(0, 3)}${'x'.repeat(Math.max(4, id.length - 6))}${id.slice(-3)}`;
}

export function ManageEntityPage({ onNavigate }: ManageEntityPageProps) {
  const [entities, setEntities] = useState<EntityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EntityRecord | null>(null);
  const [entityName, setEntityName] = useState('');
  const [entityId, setEntityId] = useState('');
  const [tmAggregator, setTmAggregator] = useState('N/A');
  const [tmDelivery, setTmDelivery] = useState('140200000057');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .getEntities()
      .then(setEntities)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load entities.'))
      .finally(() => setLoading(false));
  }, []);

  const openAddModal = () => {
    setEditing(null);
    setEntityName('');
    setEntityId('');
    setTmAggregator('N/A');
    setTmDelivery('140200000057');
    setModalOpen(true);
  };

  const openEditModal = (ent: EntityRecord) => {
    setEditing(ent);
    setEntityName(ent.entityName);
    setEntityId(ent.entityId);
    setTmAggregator(ent.tmAggregator);
    setTmDelivery(ent.tmDelivery);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        const updated = await api.updateEntity(editing.id, {
          entityName,
          entityId,
          tmAggregator,
          tmDelivery,
        });
        setEntities((prev) => prev.map((item) => (item.id === editing.id ? updated : item)));
      } else {
        const created = await api.createEntity({
          entityName,
          entityId,
          tmAggregator,
          tmDelivery,
        });
        setEntities((prev) => [created, ...prev]);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entity.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteEntity(id);
      setEntities((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete entity.');
    }
  };

  const filtered = entities.filter((e) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      e.entityName.toLowerCase().includes(q) ||
      e.entityId.toLowerCase().includes(q) ||
      e.tmDelivery.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Breadcrumb Bar matching image_43aee5f6.png */}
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
            Entity Management
          </span>
        </nav>
      </div>

      {/* Header Row with Green + ADD ENTITY Button */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <Building2 className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Entity Management
          </h1>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-xs font-bold tracking-wide uppercase text-white shadow-xs transition-colors hover:bg-emerald-800"
        >
          <Plus className="h-4 w-4" />
          <span>ADD ENTITY</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Entity List Card matching image_43aee5f6.png */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5 bg-gradient-to-r from-blue-800 to-blue-700 px-5 py-3 text-white">
          <List className="h-4 w-4" />
          <h2 className="font-display text-sm font-bold">Entity List</h2>
        </div>

        <div className="p-6">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-blue-600 dark:text-blue-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Entity Name or ID..."
              className="h-10 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-10 text-sm text-slate-800 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="mt-5 overflow-x-auto rounded-lg border border-slate-100 dark:border-slate-800">
            {loading ? (
              <div className="h-28 animate-pulse bg-slate-100 dark:bg-slate-800" />
            ) : (
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-blue-800 text-xs font-bold tracking-wide uppercase text-white">
                    <th className="px-4 py-3.5">S.NO</th>
                    <th className="px-4 py-3.5">ENTITY NAME</th>
                    <th className="px-4 py-3.5">ENTITY ID</th>
                    <th className="px-4 py-3.5">TM AGGREGATOR</th>
                    <th className="px-4 py-3.5">TM DELIVERY</th>
                    <th className="px-4 py-3.5">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400"
                      >
                        No entities matched your search.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((ent, index) => (
                      <tr
                        key={ent.id}
                        className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <td className="px-4 py-4 font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                          {index + 1}
                        </td>
                        <td className="px-4 py-4 font-bold text-slate-900 dark:text-white">
                          {ent.entityName}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            title={ent.entityId}
                            className="inline-block rounded-md border border-slate-200 bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            {maskEntityId(ent.entityId)}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-xs text-slate-700 dark:text-slate-300">
                          {ent.tmAggregator}
                        </td>
                        <td className="px-4 py-4 font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                          {ent.tmDelivery}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(ent)}
                              className="flex h-8 w-8 items-center justify-center rounded-md border border-blue-200 bg-blue-50 text-blue-600 transition-colors hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300"
                              aria-label={`Edit ${ent.entityName}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(ent.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-md border border-rose-200 bg-rose-50 text-rose-600 transition-colors hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300"
                              aria-label={`Delete ${ent.entityName}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {editing ? 'Edit DLT Entity' : 'Add DLT Entity'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                  Entity Name
                </label>
                <input
                  type="text"
                  required
                  value={entityName}
                  onChange={(e) => setEntityName(e.target.value)}
                  placeholder="e.g. NFPL"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                  DLT Principal Entity ID
                </label>
                <input
                  type="text"
                  required
                  value={entityId}
                  onChange={(e) => setEntityId(e.target.value)}
                  placeholder="1201159842310286"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                    TM Aggregator
                  </label>
                  <input
                    type="text"
                    value={tmAggregator}
                    onChange={(e) => setTmAggregator(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                    TM Delivery
                  </label>
                  <input
                    type="text"
                    value={tmDelivery}
                    onChange={(e) => setTmDelivery(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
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
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editing ? 'Update Entity' : 'Save Entity'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
