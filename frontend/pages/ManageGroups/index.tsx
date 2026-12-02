import { Home } from 'lucide-react';
import { ManageGroupsView } from '../../components/ManageGroupsView';
import { ROUTE_PATHS } from '../../routes';
import type { PageRouteKey } from '../../types';

interface PageProps {
  onNavigate: (route: PageRouteKey) => void;
}

export function ManageGroupsPage({ onNavigate }: PageProps) {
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
          Manage Groups
        </span>
      </nav>
      <ManageGroupsView />
    </div>
  );
}
