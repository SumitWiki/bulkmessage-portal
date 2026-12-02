import { useState } from 'react';
import { Home, Plus } from 'lucide-react';
import { CloudProjectsView } from '../../components/CloudProjectsView';
import { ROUTE_PATHS } from '../../routes';
import type { PageRouteKey } from '../../types';

interface PageProps {
  onNavigate: (route: PageRouteKey) => void;
}

export function CloudProjectsPage({ onNavigate }: PageProps) {
  const [createSignal, setCreateSignal] = useState(0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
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
            Cloud Projects
          </span>
        </nav>

        <button
          type="button"
          onClick={() => setCreateSignal((n) => n + 1)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Cloud Project</span>
        </button>
      </div>
      <CloudProjectsView openCreateSignal={createSignal} />
    </div>
  );
}
