import { useEffect, useState } from 'react';
import type { GreetingPeriod } from '../types';

export interface TimeGreetingState {
  period: GreetingPeriod;
  greeting: string;
  shortGreeting: string;
  periodLabel: string;
  formattedTime: string;
  formattedDate: string;
}

function computeGreeting(now: Date): TimeGreetingState {
  const hour = now.getHours();

  let period: GreetingPeriod;
  let greeting: string;
  let shortGreeting: string;
  let periodLabel: string;

  if (hour >= 5 && hour < 12) {
    period = 'morning';
    greeting = 'Good Morning!';
    shortGreeting = 'Good Morning';
    periodLabel = 'Morning Session';
  } else if (hour >= 12 && hour < 17) {
    period = 'afternoon';
    greeting = 'Good Afternoon!';
    shortGreeting = 'Good Afternoon';
    periodLabel = 'Afternoon Session';
  } else if (hour >= 17 && hour < 21) {
    period = 'evening';
    greeting = 'Good Evening!';
    shortGreeting = 'Good Evening';
    periodLabel = 'Evening Session';
  } else {
    period = 'night';
    greeting = 'Good Night!';
    shortGreeting = 'Good Night';
    periodLabel = 'Night Session';
  }

  const formattedTime = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const formattedDate = now.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return {
    period,
    greeting,
    shortGreeting,
    periodLabel,
    formattedTime,
    formattedDate,
  };
}

export function useTimeGreeting(): TimeGreetingState {
  const [state, setState] = useState<TimeGreetingState>(() => computeGreeting(new Date()));

  useEffect(() => {
    const sync = () => setState(computeGreeting(new Date()));
    sync();
    const timer = window.setInterval(sync, 15_000);
    return () => window.clearInterval(timer);
  }, []);

  return state;
}
