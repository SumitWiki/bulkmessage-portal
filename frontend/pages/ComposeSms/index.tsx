import { SmsComposerView } from '../../components/SmsComposerView';
import type { PageRouteKey } from '../../types';

interface PageProps {
  onCreditsRefresh: () => void;
  onNavigate: (route: PageRouteKey) => void;
}

export function ComposeSmsPage({ onCreditsRefresh, onNavigate }: PageProps) {
  return (
    <SmsComposerView
      variant="compose-sms"
      onCreditsRefresh={onCreditsRefresh}
      onNavigate={onNavigate}
    />
  );
}
