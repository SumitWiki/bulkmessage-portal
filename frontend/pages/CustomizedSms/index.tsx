import { SmsComposerView } from '../../components/SmsComposerView';
import type { PageRouteKey } from '../../types';

interface PageProps {
  onCreditsRefresh: () => void;
  onNavigate: (route: PageRouteKey) => void;
}

export function CustomizedSmsPage({ onCreditsRefresh, onNavigate }: PageProps) {
  return (
    <SmsComposerView
      variant="customized-sms"
      onCreditsRefresh={onCreditsRefresh}
      onNavigate={onNavigate}
    />
  );
}
