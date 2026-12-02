import { SmsComposerView } from '../../components/SmsComposerView';
import type { PageRouteKey } from '../../types';

interface PageProps {
  onCreditsRefresh: () => void;
  onNavigate: (route: PageRouteKey) => void;
}

export function RcsPage({ onCreditsRefresh, onNavigate }: PageProps) {
  return (
    <SmsComposerView
      variant="rcs"
      onCreditsRefresh={onCreditsRefresh}
      onNavigate={onNavigate}
    />
  );
}
