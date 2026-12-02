import { useState, type FormEvent } from 'react';
import { api } from '../services/api';
import type { BrandConfig, PublicUser } from '../types';

interface SettingsViewProps {
  brand: BrandConfig;
  user: PublicUser;
  onBrandUpdated: (brand: BrandConfig) => void;
  onUserUpdated: (user: PublicUser) => void;
}

export function SettingsView({
  brand,
  user,
  onBrandUpdated,
  onUserUpdated,
}: SettingsViewProps) {
  // Brand form
  const [companyName, setCompanyName] = useState(brand.companyName);
  const [subtitle, setSubtitle] = useState(brand.subtitle);
  const [headline, setHeadline] = useState(brand.headline);
  const [clientsCount, setClientsCount] = useState(brand.clientsCount);
  const [projectsCount, setProjectsCount] = useState(brand.projectsCount);
  const [serviceLabels, setServiceLabels] = useState<string[]>(
    brand.services.map((s) => s.label)
  );
  const [brandSaving, setBrandSaving] = useState(false);
  const [brandNotice, setBrandNotice] = useState<string | null>(null);

  // Profile form
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSaveBrand = async (e: FormEvent) => {
    e.preventDefault();
    setBrandSaving(true);
    setBrandNotice(null);
    setError(null);
    try {
      const updated = await api.updateBrand({
        companyName,
        subtitle,
        headline,
        clientsCount,
        projectsCount,
        services: brand.services.map((srv, idx) => ({
          ...srv,
          label: serviceLabels[idx] ?? srv.label,
        })),
      });
      onBrandUpdated(updated);
      setBrandNotice(
        'Company brand updated. The login showcase and sidebar now reflect your changes.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update brand.');
    } finally {
      setBrandSaving(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileNotice(null);
    setError(null);
    try {
      const res = await api.updateProfile({
        fullName,
        email,
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      });
      onUserUpdated(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setProfileNotice('Account details saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Custom Brand Showcase Editor */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Login & Brand Customization
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Customize the company name, tagline, and services shown on your login page and sidebar.
          </p>

          {brandNotice && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
              {brandNotice}
            </div>
          )}

          <form onSubmit={handleSaveBrand} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                  Company Name
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                  Subtitle
                </label>
                <input
                  type="text"
                  required
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                Login Showcase Headline
              </label>
              <input
                type="text"
                required
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                Service Pillars (3 Items)
              </label>
              {serviceLabels.map((lbl, idx) => (
                <input
                  key={idx}
                  type="text"
                  required
                  value={lbl}
                  onChange={(e) =>
                    setServiceLabels((prev) =>
                      prev.map((item, i) => (i === idx ? e.target.value : item))
                    )
                  }
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                  Clients Metric
                </label>
                <input
                  type="text"
                  required
                  value={clientsCount}
                  onChange={(e) => setClientsCount(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                  Projects Metric
                </label>
                <input
                  type="text"
                  required
                  value={projectsCount}
                  onChange={(e) => setProjectsCount(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm tabular-nums focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={brandSaving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {brandSaving ? 'Saving Brand...' : 'Save Brand Settings'}
            </button>
          </form>
        </section>

        {/* Operator Account & Password */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Account & Security
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Signed in as <span className="font-mono font-medium">@{user.username}</span> ({user.role})
          </p>

          {profileNotice && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
              {profileNotice}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Change Password (Optional)
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current Password"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New Password (6+ chars)"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="rounded-lg border border-slate-200 bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:border-slate-700 dark:bg-blue-600 dark:hover:bg-blue-700"
            >
              {profileSaving ? 'Updating...' : 'Save Account'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
