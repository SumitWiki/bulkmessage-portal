import { useEffect, useState } from 'react';
import { Check, Copy, Eye, Info, KeyRound, RefreshCw, X } from 'lucide-react';
import { api } from '../services/api';
import type { ApiKeyRecord } from '../types';

interface ApiKeyModalProps {
  open: boolean;
  onClose: () => void;
}

export function ApiKeyModal({ open, onClose }: ApiKeyModalProps) {
  const [primaryKey, setPrimaryKey] = useState<ApiKeyRecord | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setRevealed(false);
      setError(null);
      return;
    }
    api
      .getApiKeys()
      .then((list) => setPrimaryKey(list[0] ?? null))
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const handleGenerateNew = async () => {
    setLoading(true);
    setError(null);
    try {
      const updated = await api.rotatePrimaryApiKey();
      setPrimaryKey(updated);
      setRevealed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate key.');
    } finally {
      setLoading(false);
    }
  };

  const handleViewExisting = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.getApiKeys();
      setPrimaryKey(list[0] ?? null);
      setRevealed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load existing key.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!primaryKey) return;
    navigator.clipboard?.writeText(primaryKey.key);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 px-4 pt-16 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-key-modal-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-slate-600 dark:text-slate-300" />
            <h2
              id="api-key-modal-title"
              className="font-display text-base font-bold text-slate-800 dark:text-white"
            >
              API Key Management
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-2.5 rounded-lg border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm text-cyan-800 dark:border-cyan-900/60 dark:bg-cyan-950/40 dark:text-cyan-200">
            <Info className="h-4 w-4 shrink-0" />
            <span>
              <strong>Note:</strong> Generating a new key will replace your existing key
              if one exists.
            </span>
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={loading}
              onClick={handleGenerateNew}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-blue-700 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Generate New Key</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleViewExisting}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-cyan-700 disabled:opacity-60"
            >
              <Eye className="h-4 w-4" />
              <span>View Existing Key</span>
            </button>
          </div>

          {revealed && primaryKey && (
            <div className="mt-5 flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-950">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Active Primary API Key
                </div>
                <div className="mt-0.5 truncate font-mono text-sm font-semibold text-slate-900 dark:text-emerald-400">
                  {primaryKey.key}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-200 px-6 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
