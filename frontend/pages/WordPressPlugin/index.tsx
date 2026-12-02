import { Home } from 'lucide-react';
import { DeveloperToolsView } from '../../components/DeveloperToolsView';
import { ROUTE_PATHS } from '../../routes';
import type { PageRouteKey } from '../../types';

interface PageProps {
  onCreditsRefresh: () => void;
  onNavigate: (route: PageRouteKey) => void;
}

export function WordPressPluginPage({ onCreditsRefresh, onNavigate }: PageProps) {
  return (
    <div className="space-y-4">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs">
        <a
          href={ROUTE_PATHS.Dashboard}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('Dashboard');
          }}
          className="inline-flex items-center gap-1 text-slate-500 hover:text-blue-600 dark:text-slate-400"
        >
          <Home className="h-3.5 w-3.5" />
          <span>Home</span>
        </a>
        <span className="text-slate-400">&gt;</span>
        <span className="font-semibold text-blue-600 dark:text-blue-400">
          WordPress Plugin
        </span>
      </nav>
      <DeveloperToolsView section="wordpress" onCreditsRefresh={onCreditsRefresh} />
    </div>
  );
}
