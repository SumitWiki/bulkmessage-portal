import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, KeyRound, Play, Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import type { ApiKeyRecord, TwoFactorLog, WordpressConfig } from '../types';

interface DeveloperToolsViewProps {
  section: 'http-api' | 'two-factor' | 'json-api' | 'wordpress';
  onCreditsRefresh: () => void;
}

export function DeveloperToolsView({
  section,
  onCreditsRefresh,
}: DeveloperToolsViewProps) {
  const [keys, setKeys] = useState<ApiKeyRecord[]>([]);
  const [newKeyLabel, setNewKeyLabel] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // HTTP / JSON Live Test State
  const [testTo, setTestTo] = useState('+919820451120');
  const [testSender, setTestSender] = useState('PLSBRG');
  const [testMessage, setTestMessage] = useState('Test API dispatch from PulseBridge portal.');
  const [testOutput, setTestOutput] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  // 2FA State
  const [otpLogs, setOtpLogs] = useState<TwoFactorLog[]>([]);
  const [otpPhone, setOtpPhone] = useState('+919820451120');
  const [otpChannel, setOtpChannel] = useState<'SMS' | 'Voice'>('SMS');
  const [verifyInputs, setVerifyInputs] = useState<Record<string, string>>({});

  // WordPress State
  const [wpConfig, setWpConfig] = useState<WordpressConfig>({
    siteUrl: 'https://shop.pulsebridge.io',
    defaultSenderId: 'PLSBRG',
    notifyOnOrder: true,
    notifyOnSignup: true,
    otpCheckout: false,
    updatedAt: '',
  });
  const [wpNotice, setWpNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    setTestOutput(null);
    setWpNotice(null);

    api.getApiKeys().then(setKeys).catch(() => {});
    if (section === 'two-factor') {
      api.getTwoFactorLogs().then(setOtpLogs).catch(() => {});
    }
    if (section === 'wordpress') {
      api.getWordpressConfig().then(setWpConfig).catch(() => {});
    }
  }, [section]);

  const activeKey =
    keys.find((k) =>
      section === 'json-api'
        ? k.type === 'JSON'
        : section === 'wordpress'
        ? k.type === 'WordPress'
        : k.type === 'HTTP'
    ) ?? keys[0];

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const handleCreateKey = async (e: FormEvent) => {
    e.preventDefault();
    if (!newKeyLabel.trim()) return;
    try {
      const type =
        section === 'json-api'
          ? 'JSON'
          : section === 'wordpress'
          ? 'WordPress'
          : 'HTTP';
      const created = await api.createApiKey({ label: newKeyLabel, type });
      setKeys((prev) => [created, ...prev]);
      setNewKeyLabel('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create API key.');
    }
  };

  const handleDeleteKey = async (id: string) => {
    try {
      await api.deleteApiKey(id);
      setKeys((prev) => prev.filter((k) => k.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete key.');
    }
  };

  const handleRunApiTest = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeKey) {
      setError('Create an API key first.');
      return;
    }
    setTesting(true);
    setError(null);
    try {
      const res =
        section === 'json-api'
          ? await api.testJsonSms({
              apiKey: activeKey.key,
              senderId: testSender,
              messages: [{ to: testTo, text: testMessage }],
            })
          : await api.testHttpSms({
              apiKey: activeKey.key,
              to: testTo,
              senderId: testSender,
              message: testMessage,
            });
      setTestOutput(JSON.stringify(res, null, 2));
      onCreditsRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'API test failed.');
    } finally {
      setTesting(false);
    }
  };

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const created = await api.sendTwoFactorOtp({
        phone: otpPhone,
        channel: otpChannel,
      });
      setOtpLogs((prev) => [created, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP.');
    }
  };

  const handleVerifyOtp = async (id: string) => {
    setError(null);
    try {
      const updated = await api.verifyTwoFactorOtp({
        id,
        code: verifyInputs[id] || '',
      });
      setOtpLogs((prev) => prev.map((l) => (l.id === id ? updated : l)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    }
  };

  const handleSaveWordpress = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setWpNotice(null);
    try {
      const updated = await api.saveWordpressConfig(wpConfig);
      setWpConfig(updated);
      setWpNotice('WordPress plugin settings saved to backend.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save WordPress settings.');
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  if (section === 'two-factor') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Two Factor Authentication (2FA)
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Generate, dispatch, and verify 6-digit OTP sessions via SMS or Voice
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSendOtp}
          className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-12 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="sm:col-span-6">
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
              Recipient Phone
            </label>
            <input
              type="text"
              required
              value={otpPhone}
              onChange={(e) => setOtpPhone(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
              Channel
            </label>
            <select
              value={otpChannel}
              onChange={(e) => setOtpChannel(e.target.value as 'SMS' | 'Voice')}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="SMS">SMS OTP</option>
              <option value="Voice">Voice Call OTP</option>
            </select>
          </div>
          <div className="flex items-end sm:col-span-3">
            <button
              type="submit"
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <KeyRound className="h-4 w-4" />
              <span>Send OTP</span>
            </button>
          </div>
        </form>

        <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Channel</th>
                  <th className="px-5 py-3">Test OTP</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Verify Code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {otpLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-5 py-3.5 font-mono text-xs">{log.phone}</td>
                    <td className="px-5 py-3.5 text-xs">{log.channel}</td>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                      {log.code}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold">
                      <span
                        className={
                          log.status === 'Verified'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {log.status === 'Pending' ? (
                        <div className="inline-flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={6}
                            placeholder="Enter 6 digits"
                            value={verifyInputs[log.id] ?? ''}
                            onChange={(e) =>
                              setVerifyInputs((prev) => ({
                                ...prev,
                                [log.id]: e.target.value,
                              }))
                            }
                            className="h-8 w-28 rounded-md border border-slate-200 px-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
                          />
                          <button
                            type="button"
                            onClick={() => handleVerifyOtp(log.id)}
                            className="rounded-md bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            Verify
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Completed</span>
                      )}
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

  if (section === 'wordpress') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            WordPress Plugin Integration
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Connect WooCommerce order alerts, user signup SMS, and checkout OTP verification
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        )}
        {wpNotice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
            {wpNotice}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSaveWordpress}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                WordPress Site URL
              </label>
              <input
                type="url"
                required
                value={wpConfig.siteUrl}
                onChange={(e) =>
                  setWpConfig((prev) => ({ ...prev, siteUrl: e.target.value }))
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                Default Sender ID
              </label>
              <input
                type="text"
                required
                maxLength={11}
                value={wpConfig.defaultSenderId}
                onChange={(e) =>
                  setWpConfig((prev) => ({
                    ...prev,
                    defaultSenderId: e.target.value.toUpperCase(),
                  }))
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm uppercase dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="space-y-2.5 pt-2 text-sm">
              <label className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={wpConfig.notifyOnOrder}
                  onChange={(e) =>
                    setWpConfig((prev) => ({
                      ...prev,
                      notifyOnOrder: e.target.checked,
                    }))
                  }
                />
                <span>Send SMS on new WooCommerce order</span>
              </label>
              <label className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={wpConfig.notifyOnSignup}
                  onChange={(e) =>
                    setWpConfig((prev) => ({
                      ...prev,
                      notifyOnSignup: e.target.checked,
                    }))
                  }
                />
                <span>Send welcome SMS on WordPress signup</span>
              </label>
              <label className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={wpConfig.otpCheckout}
                  onChange={(e) =>
                    setWpConfig((prev) => ({
                      ...prev,
                      otpCheckout: e.target.checked,
                    }))
                  }
                />
                <span>Require 2FA OTP verification at checkout</span>
              </label>
            </div>

            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Save Plugin Settings
            </button>
          </form>

          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              WordPress Plugin Credentials
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Paste this endpoint and API key into your WordPress plugin settings panel.
            </p>
            <pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 font-mono text-xs text-slate-100">
{`Gateway Endpoint: ${origin}/api/v1/send-sms
WordPress API Key: ${activeKey?.key ?? 'Create a key below'}
Default Sender ID: ${wpConfig.defaultSenderId}`}
            </pre>
          </div>
        </div>
      </div>
    );
  }

  // HTTP API or JSON API
  const isJson = section === 'json-api';
  const httpUrlExample = `${origin}/api/v1/send-sms?apiKey=${activeKey?.key ?? 'YOUR_KEY'}&to=${encodeURIComponent(testTo)}&senderId=${testSender}&message=${encodeURIComponent(testMessage)}`;
  const jsonBodyExample = JSON.stringify(
    {
      apiKey: activeKey?.key ?? 'YOUR_KEY',
      senderId: testSender,
      messages: [{ to: testTo, text: testMessage }],
    },
    null,
    2
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {isJson ? 'JSON API Gateway' : 'HTTP API Gateway'}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {isJson
            ? 'Send structured JSON batch SMS payloads directly to your backend'
            : 'Trigger SMS dispatches via simple HTTP GET or POST requests'}
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Live API Tester */}
        <form
          onSubmit={handleRunApiTest}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Live {isJson ? 'JSON' : 'HTTP'} Request Tester
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                To Number
              </label>
              <input
                type="text"
                required
                value={testTo}
                onChange={(e) => setTestTo(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
                Sender ID
              </label>
              <input
                type="text"
                required
                value={testSender}
                onChange={(e) => setTestSender(e.target.value.toUpperCase())}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm uppercase dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-400">
              Message
            </label>
            <textarea
              rows={2}
              required
              value={testMessage}
              onChange={(e) => setTestMessage(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <button
            type="submit"
            disabled={testing}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Play className="h-4 w-4" />
            <span>{testing ? 'Sending...' : 'Execute Live Test'}</span>
          </button>

          {testOutput && (
            <pre className="overflow-x-auto rounded-lg bg-slate-950 p-3.5 font-mono text-xs text-emerald-400">
              {testOutput}
            </pre>
          )}
        </form>

        {/* Endpoint Docs & Key Manager */}
        <div className="space-y-4 lg:col-span-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                {isJson ? 'POST /api/v1/json-sms' : 'GET /api/v1/send-sms'}
              </h2>
              <button
                type="button"
                onClick={() =>
                  handleCopy('snippet', isJson ? jsonBodyExample : httpUrlExample)
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                {copiedId === 'snippet' ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy Sample
                  </>
                )}
              </button>
            </div>
            <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-950 p-3.5 font-mono text-xs text-slate-100">
              {isJson ? jsonBodyExample : httpUrlExample}
            </pre>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              API Keys
            </h2>
            <form onSubmit={handleCreateKey} className="mt-3 flex gap-2">
              <input
                type="text"
                required
                value={newKeyLabel}
                onChange={(e) => setNewKeyLabel(e.target.value)}
                placeholder="New API key label..."
                className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Generate
              </button>
            </form>

            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {keys.map((k) => (
                <div
                  key={k.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 dark:text-slate-100">
                      {k.label} ({k.type})
                    </div>
                    <div className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {k.key}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(k.id, k.key)}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      aria-label="Copy key"
                    >
                      {copiedId === k.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteKey(k.id)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50"
                      aria-label="Delete key"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
