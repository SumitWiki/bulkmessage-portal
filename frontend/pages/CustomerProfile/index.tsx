import { useState, type FormEvent } from 'react';
import { Check, Home, LayoutGrid, Pencil, X } from 'lucide-react';
import { ROUTE_PATHS } from '../../routes';
import { api } from '../../services/api';
import type { PageRouteKey, PublicUser } from '../../types';

interface CustomerProfilePageProps {
  user: PublicUser;
  onUserUpdated: (user: PublicUser) => void;
  onNavigate: (route: PageRouteKey) => void;
}

export function CustomerProfilePage({
  user,
  onUserUpdated,
  onNavigate,
}: CustomerProfilePageProps) {
  const [editingField, setEditingField] = useState<'mobile' | 'email' | null>(null);
  const [mobileInput, setMobileInput] = useState(user.mobile || '');
  const [emailInput, setEmailInput] = useState(user.email || '');

  const [editingOther, setEditingOther] = useState(false);
  const [companyName, setCompanyName] = useState(user.companyName || '');
  const [contactNo, setContactNo] = useState(user.contactNo || '');
  const [address, setAddress] = useState(user.address || '');
  const [gstNo, setGstNo] = useState(user.gstNo || '');

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSaveInline = async (field: 'mobile' | 'email') => {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.updateProfile(
        field === 'mobile' ? { mobile: mobileInput } : { email: emailInput }
      );
      onUserUpdated(res.user);
      setEditingField(null);
      setNotice(`${field === 'mobile' ? 'Mobile number' : 'Email address'} updated.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update field.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOther = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await api.updateProfile({
        companyName: companyName.trim() || 'N/A',
        contactNo: contactNo.trim() || 'N/A',
        address: address.trim() || 'N/A',
        gstNo: gstNo.trim() || 'N/A',
      });
      onUserUpdated(res.user);
      setEditingOther(false);
      setNotice('Other details saved successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update company details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Breadcrumb Bar matching image_08779b75.png */}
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
          <span className="text-slate-600 dark:text-slate-300">Customer Profile</span>
        </nav>

        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
          Customer Profile
        </span>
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

      {/* Main Profile Card matching image_08779b75.png */}
      <section className="overflow-hidden rounded-xl border border-slate-200 border-t-4 border-t-blue-800 bg-white shadow-2xs dark:border-slate-800 dark:border-t-blue-600 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-3.5 dark:border-slate-800">
          <LayoutGrid className="h-4 w-4 text-slate-700 dark:text-slate-300" />
          <h1 className="font-display text-sm font-bold text-slate-800 dark:text-white">
            Customer Profile
          </h1>
        </div>

        <div className="p-6">
          <h2 className="font-display text-2xl font-normal text-slate-800 dark:text-white">
            {user.username}
          </h2>
          <div className="mt-2 h-px w-full max-w-xl bg-slate-200 dark:bg-slate-800" />

          <div className="mt-6 grid gap-8 lg:grid-cols-2">
            {/* Personal Details */}
            <div>
              <h3 className="font-display text-lg font-medium text-slate-800 dark:text-slate-100">
                Personal Details
              </h3>
              <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
                <table className="w-full text-left text-sm">
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    <tr className="bg-slate-50/60 dark:bg-slate-800/40">
                      <th className="w-40 px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                        Name
                      </th>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                        {user.fullName}
                      </td>
                    </tr>
                    <tr>
                      <th className="w-40 px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                        Mobile
                      </th>
                      <td className="px-4 py-3">
                        {editingField === 'mobile' ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={mobileInput}
                              onChange={(e) => setMobileInput(e.target.value)}
                              className="h-8 flex-1 rounded-md border border-blue-400 px-2.5 font-mono text-xs focus:outline-none dark:border-blue-600 dark:bg-slate-950"
                            />
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleSaveInline('mobile')}
                              className="rounded-md bg-blue-600 p-1.5 text-white hover:bg-blue-700"
                              aria-label="Save mobile"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingField(null);
                                setMobileInput(user.mobile || '');
                              }}
                              className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                              aria-label="Cancel"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-slate-700 tabular-nums dark:text-slate-300">
                              {user.mobile || 'N/A'}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setMobileInput(user.mobile || '');
                                setEditingField('mobile');
                              }}
                              className="rounded-md p-1.5 text-blue-600 transition-colors hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950"
                              aria-label="Edit Mobile"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <th className="w-40 px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                        Email
                      </th>
                      <td className="px-4 py-3">
                        {editingField === 'email' ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="email"
                              value={emailInput}
                              onChange={(e) => setEmailInput(e.target.value)}
                              className="h-8 flex-1 rounded-md border border-blue-400 px-2.5 text-xs focus:outline-none dark:border-blue-600 dark:bg-slate-950"
                            />
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleSaveInline('email')}
                              className="rounded-md bg-blue-600 p-1.5 text-white hover:bg-blue-700"
                              aria-label="Save email"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingField(null);
                                setEmailInput(user.email || '');
                              }}
                              className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                              aria-label="Cancel"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-700 dark:text-slate-300">
                              {user.email}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEmailInput(user.email || '');
                                setEditingField('email');
                              }}
                              className="rounded-md p-1.5 text-blue-600 transition-colors hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950"
                              aria-label="Edit Email"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <th className="w-40 px-4 py-3 font-medium text-slate-700 dark:text-slate-300">
                        Valid Till
                      </th>
                      <td className="px-4 py-3 font-mono text-slate-700 tabular-nums dark:text-slate-300">
                        {user.validTill || '10 Oct 2027'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Other Details */}
            <div>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-medium text-slate-800 dark:text-slate-100">
                  Other Details
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setCompanyName(user.companyName === 'N/A' ? '' : user.companyName);
                    setContactNo(user.contactNo === 'N/A' ? '' : user.contactNo);
                    setAddress(user.address === 'N/A' ? '' : user.address);
                    setGstNo(user.gstNo === 'N/A' ? '' : user.gstNo);
                    setEditingOther((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1 rounded-md p-1.5 text-sky-600 transition-colors hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950"
                  aria-label="Edit Other Details"
                  title="Edit Other Details"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>

              {editingOther ? (
                <form
                  onSubmit={handleSaveOther}
                  className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-700 dark:bg-slate-950/60"
                >
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                        Company Name
                      </label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Finlebiz Pvt Ltd"
                        className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                        Contact No
                      </label>
                      <input
                        type="text"
                        value={contactNo}
                        onChange={(e) => setContactNo(e.target.value)}
                        placeholder="+91 98204 51120"
                        className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Address
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Tower B, Cyber Hub, Gurugram"
                      className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                      GST No
                    </label>
                    <input
                      type="text"
                      value={gstNo}
                      onChange={(e) => setGstNo(e.target.value.toUpperCase())}
                      placeholder="07AAACA1234A1Z5"
                      className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs uppercase dark:border-slate-700 dark:bg-slate-900"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingOther(false)}
                      className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {saving ? 'Saving...' : 'Save Details'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
                  <table className="w-full text-left text-sm">
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                      <tr className="bg-slate-50/60 dark:bg-slate-800/40">
                        <th className="w-40 px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                          Company Name
                        </th>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                          {user.companyName || 'N/A'}
                        </td>
                      </tr>
                      <tr>
                        <th className="w-40 px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                          Contact No
                        </th>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                          {user.contactNo || 'N/A'}
                        </td>
                      </tr>
                      <tr className="bg-slate-50/60 dark:bg-slate-800/40">
                        <th className="w-40 px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                          Address
                        </th>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                          {user.address || 'N/A'}
                        </td>
                      </tr>
                      <tr>
                        <th className="w-40 px-4 py-3 font-semibold text-slate-800 dark:text-slate-200">
                          GST No
                        </th>
                        <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">
                          {user.gstNo || 'N/A'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
