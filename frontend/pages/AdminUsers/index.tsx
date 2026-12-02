import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Edit3,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { api } from '../../services/api';
import {
  ALL_PERMISSIONS,
  PERMISSION_META,
  type AccountStatus,
  type LoginType,
  type PermissionKey,
  type PublicUser,
  type UserRole,
} from '../../types';

interface AdminUsersPageProps {
  currentUser: PublicUser;
}

interface UserFormState {
  username: string;
  fullName: string;
  email: string;
  password: string;
  mobile: string;
  companyName: string;
  validTill: string;
  role: UserRole;
  loginType: LoginType;
  status: AccountStatus;
  smsCredits: number;
  permissions: PermissionKey[];
}

const BASIC_SMS_PERMISSIONS: PermissionKey[] = [
  'dashboard',
  'compose_sms',
  'reports',
  'manage_groups',
];

function createEmptyForm(): UserFormState {
  return {
    username: '',
    fullName: '',
    email: '',
    password: '',
    mobile: '',
    companyName: '',
    validTill: '10 Oct 2027',
    role: 'SubUser',
    loginType: 'UserPortal',
    status: 'Active',
    smsCredits: 50000,
    permissions: [...BASIC_SMS_PERMISSIONS],
  };
}

export function AdminUsersPage({ currentUser }: AdminUsersPageProps) {
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | UserRole>('All');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<PublicUser | null>(null);
  const [form, setForm] = useState<UserFormState>(createEmptyForm);
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const list = await api.getAdminUsers();
      setUsers(list);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load user directory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const openCreateModal = () => {
    setEditingUser(null);
    setForm(createEmptyForm());
    setModalOpen(true);
    setError(null);
  };

  const openEditModal = (u: PublicUser) => {
    setEditingUser(u);
    setForm({
      username: u.username,
      fullName: u.fullName,
      email: u.email,
      password: '',
      mobile: u.mobile === 'N/A' ? '' : u.mobile,
      companyName: u.companyName === 'N/A' ? '' : u.companyName,
      validTill: u.validTill,
      role: u.role,
      loginType: u.loginType,
      status: u.status,
      smsCredits: u.smsCredits,
      permissions: u.permissions?.length ? [...u.permissions] : [...BASIC_SMS_PERMISSIONS],
    });
    setModalOpen(true);
    setError(null);
  };

  const togglePermission = (perm: PermissionKey) => {
    setForm((prev) => {
      const exists = prev.permissions.includes(perm);
      const next = exists
        ? prev.permissions.filter((p) => p !== perm)
        : [...prev.permissions, perm];
      return { ...prev, permissions: next };
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      if (editingUser) {
        await api.updateAdminUser(editingUser.id, {
          fullName: form.fullName,
          email: form.email,
          mobile: form.mobile || 'N/A',
          companyName: form.companyName || 'N/A',
          validTill: form.validTill,
          role: form.role,
          loginType: form.loginType,
          status: form.status,
          smsCredits: form.smsCredits,
          permissions:
            form.role === 'SuperAdmin' ? [...ALL_PERMISSIONS] : form.permissions,
          newPassword: form.password.trim() || undefined,
        });
        setNotice(`Updated account "${editingUser.username}" successfully.`);
      } else {
        await api.createAdminUser({
          username: form.username,
          fullName: form.fullName,
          email: form.email,
          password: form.password,
          mobile: form.mobile || 'N/A',
          companyName: form.companyName || 'N/A',
          validTill: form.validTill,
          role: form.role,
          loginType: form.loginType,
          status: form.status,
          smsCredits: form.smsCredits,
          permissions:
            form.role === 'SuperAdmin' ? [...ALL_PERMISSIONS] : form.permissions,
        });
        setNotice(`Created ${form.role} account "${form.username}" successfully.`);
      }

      setModalOpen(false);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save user account.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u: PublicUser) => {
    setError(null);
    setNotice(null);
    try {
      await api.deleteAdminUser(u.id);
      setNotice(`Deleted account "${u.username}".`);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user.');
    }
  };

  const filtered = users.filter((u) => {
    if (roleFilter !== 'All' && u.role !== roleFilter) return false;
    const q = search.trim().toLowerCase();
    if (
      q &&
      !u.username.toLowerCase().includes(q) &&
      !u.fullName.toLowerCase().includes(q) &&
      !u.email.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Users, Sub-Users &amp; Permissions
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Create Admin or Sub-User accounts, choose Portal Login Type, and assign granular module permissions.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
        >
          <UserPlus className="h-4 w-4" />
          <span>Create User / Sub-User</span>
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

      {/* Search & Role Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search username, name or email..."
            className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-xs text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'SuperAdmin', 'Admin', 'SubUser'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                roleFilter === r
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {r === 'SubUser' ? 'Sub-Users' : r}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:bg-slate-800/80 dark:text-slate-300">
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3">Role &amp; Login Type</th>
                <th className="px-4 py-3">Permissions</th>
                <th className="px-4 py-3 text-right">SMS Credits</th>
                <th className="px-4 py-3">Last Login / Logout</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Loading user accounts...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    No matching user accounts found.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {u.fullName}
                      </div>
                      <div className="font-mono text-[11px] text-blue-600 dark:text-blue-400">
                        @{u.username}
                      </div>
                      <div className="text-[11px] text-slate-500">{u.email}</div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-800 dark:text-slate-100">
                        {u.role}
                      </div>
                      <div className="mt-0.5 inline-block rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {u.loginType}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="font-mono font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                        {u.role === 'SuperAdmin'
                          ? `${ALL_PERMISSIONS.length} / ${ALL_PERMISSIONS.length} (Full)`
                          : `${u.permissions.length} / ${ALL_PERMISSIONS.length} modules`}
                      </div>
                      <div className="mt-0.5 max-w-[220px] truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {u.permissions.join(', ')}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                      {u.smsCredits.toLocaleString()}
                    </td>

                    <td className="px-4 py-3.5 font-mono text-[11px] text-slate-600 tabular-nums dark:text-slate-400">
                      <div>
                        In: {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}
                      </div>
                      <div>
                        Out:{' '}
                        {u.lastLogoutAt ? new Date(u.lastLogoutAt).toLocaleString() : '—'}
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          u.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                            : 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-blue-600 transition-colors hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400"
                          title="Edit permissions & settings"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        {u.id !== currentUser.id && (
                          <button
                            type="button"
                            onClick={() => void handleDelete(u)}
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-red-600 transition-colors hover:bg-red-50 dark:border-slate-700 dark:bg-slate-800 dark:text-red-400"
                            title="Delete user"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Account Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-blue-600" />
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {editingUser
                    ? `Edit Account · @${editingUser.username}`
                    : 'Create User / Sub-User Account'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                {!editingUser && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Username *
                    </label>
                    <input
                      type="text"
                      required
                      value={form.username}
                      onChange={(e) => setForm({ ...form, username: e.target.value })}
                      placeholder="e.g. ops.ananya"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="e.g. Ananya Desai"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="ananya@company.com"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    {editingUser ? 'Reset Password (optional)' : 'Password *'}
                  </label>
                  <input
                    type="password"
                    required={!editingUser}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder={editingUser ? 'Leave blank to keep current' : 'Min 6 characters'}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Role
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="SubUser">SubUser (Permission Controlled)</option>
                    <option value="Admin">Admin (Organization User)</option>
                    <option value="SuperAdmin">SuperAdmin (Full Console)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Login Type (Subdomain Access)
                  </label>
                  <select
                    value={form.loginType}
                    onChange={(e) =>
                      setForm({ ...form, loginType: e.target.value as LoginType })
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="UserPortal">UserPortal (www.domain only)</option>
                    <option value="AdminConsole">AdminConsole (admin.domain only)</option>
                    <option value="Both">Both Portals (www + admin)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Account Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as AccountStatus })
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended (Revoke Access)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    SMS Credits
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.smsCredits}
                    onChange={(e) =>
                      setForm({ ...form, smsCredits: Number(e.target.value) || 0 })
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 font-mono text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Valid Till
                  </label>
                  <input
                    type="text"
                    value={form.validTill}
                    onChange={(e) => setForm({ ...form, validTill: e.target.value })}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              {/* Granular Module Permissions */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-white">
                      Module Permissions
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Sub-Users only see and execute the modules selected below.
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setForm({ ...form, permissions: [...ALL_PERMISSIONS] })
                      }
                      className="rounded-md bg-blue-100 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-200 dark:bg-blue-950 dark:text-blue-300"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({ ...form, permissions: [...BASIC_SMS_PERMISSIONS] })
                      }
                      className="rounded-md bg-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300"
                    >
                      Basic SMS
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({ ...form, permissions: ['dashboard', 'reports'] })
                      }
                      className="rounded-md bg-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300"
                    >
                      Reports Only
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {ALL_PERMISSIONS.map((perm) => {
                    const checked =
                      form.role === 'SuperAdmin' || form.permissions.includes(perm);
                    const meta = PERMISSION_META[perm];
                    return (
                      <button
                        key={perm}
                        type="button"
                        disabled={form.role === 'SuperAdmin'}
                        onClick={() => togglePermission(perm)}
                        className={`flex items-start gap-2.5 rounded-lg border p-2.5 text-left transition-colors ${
                          checked
                            ? 'border-blue-500 bg-blue-50/70 dark:border-blue-700 dark:bg-blue-950/40'
                            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            checked
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-950'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold text-slate-900 dark:text-white">
                            {meta.label}
                          </span>
                          <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                            {meta.description}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {saving
                      ? 'Saving...'
                      : editingUser
                      ? 'Save Account Changes'
                      : 'Create Account'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
