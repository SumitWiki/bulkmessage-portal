import { X } from 'lucide-react';

interface TermsModalProps {
  companyName: string;
  open: boolean;
  onClose: () => void;
  onAccept: () => void;
}

export function TermsModal({
  companyName,
  open,
  onClose,
  onAccept,
}: TermsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2
              id="terms-modal-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              Terms & Conditions
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {companyName} Messaging & Cloud Workspace Policy
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close terms dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 max-h-64 space-y-3 overflow-y-auto pr-1 text-sm leading-relaxed text-slate-600">
          <p>
            1. <strong>Authorized Messaging Use:</strong> All Bulk SMS, RCS, and
            WhatsApp Business campaigns dispatched through this portal must comply
            with recipient opt-in consent and applicable carrier regulations.
          </p>
          <p>
            2. <strong>Account Security:</strong> Keep your workspace credentials
            confidential. Session tokens are signed by the backend server and stored
            for your active session.
          </p>
          <p>
            3. <strong>Data Persistence:</strong> Campaign records, WhatsApp logs,
            cloud project milestones, and brand settings are saved in your local
            backend database.
          </p>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            Close
          </button>
          <button
            type="button"
            onClick={() => {
              onAccept();
              onClose();
            }}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            Accept & Continue
          </button>
        </div>
      </div>
    </div>
  );
}
