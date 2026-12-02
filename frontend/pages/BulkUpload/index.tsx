import { SmsComposerView } from '../../components/SmsComposerView';
import type { PageRouteKey } from '../../types';

interface PageProps {
  onCreditsRefresh: () => void;
  onNavigate: (route: PageRouteKey) => void;
}

export function BulkUploadPage({ onCreditsRefresh, onNavigate }: PageProps) {
  return (
    <SmsComposerView
      variant="bulk-sms"
      onCreditsRefresh={onCreditsRefresh}
      onNavigate={onNavigate}
    />
  );
}
