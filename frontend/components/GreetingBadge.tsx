import { CloudSun, MoonStar, Sun, Sunset } from 'lucide-react';
import type { GreetingPeriod } from '../types';

interface GreetingBadgeProps {
  period: GreetingPeriod;
  size?: 'lg' | 'sm';
}

const BADGE_STYLES: Record<
  GreetingPeriod,
  { bg: string; shadow: string; Icon: typeof Sun }
> = {
  morning: {
    bg: 'bg-gradient-to-br from-sky-500 to-blue-600',
    shadow: 'shadow-md shadow-sky-500/25',
    Icon: Sun,
  },
  afternoon: {
    bg: 'bg-gradient-to-br from-blue-500 to-blue-600',
    shadow: 'shadow-md shadow-blue-600/25',
    Icon: CloudSun,
  },
  evening: {
    bg: 'bg-gradient-to-br from-indigo-500 to-blue-700',
    shadow: 'shadow-md shadow-indigo-600/25',
    Icon: Sunset,
  },
  night: {
    bg: 'bg-gradient-to-br from-slate-800 to-indigo-950',
    shadow: 'shadow-md shadow-slate-900/25',
    Icon: MoonStar,
  },
};

export function GreetingBadge({ period, size = 'lg' }: GreetingBadgeProps) {
  const { bg, shadow, Icon } = BADGE_STYLES[period];
  const dimensions = size === 'lg' ? 'h-12 w-12 rounded-2xl' : 'h-8 w-8 rounded-lg';
  const iconSize = size === 'lg' ? 'h-6 w-6' : 'h-4 w-4';

  return (
    <div
      className={`flex shrink-0 items-center justify-center text-white transition-all duration-300 ${dimensions} ${bg} ${shadow}`}
      aria-hidden="true"
    >
      <Icon className={iconSize} strokeWidth={2.1} />
    </div>
  );
}
