interface BrandLogoProps {
  companyName: string;
  subtitle: string;
  variant?: 'light' | 'dark';
}

export function BrandLogo({
  companyName,
  subtitle,
  variant = 'light',
}: BrandLogoProps) {
  const isLight = variant === 'light';

  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
          isLight
            ? 'bg-white/15 ring-1 ring-white/25'
            : 'bg-blue-600 text-white shadow-xs'
        }`}
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className="h-6 w-6"
          aria-hidden="true"
        >
          <path
            d="M10 24.5C6.96243 24.5 4.5 22.0376 4.5 19C4.5 16.2248 6.55533 13.9296 9.22666 13.5535C10.1818 9.78483 13.5973 7 17.6667 7C22.4531 7 26.3333 10.8802 26.3333 15.6667C26.3333 15.8939 26.3246 16.119 26.3074 16.3418C29.2108 16.9296 31.3958 19.4961 31.3958 22.5729C31.3958 26.0793 28.5533 28.9219 25.0469 28.9219H11.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            className="text-white"
          />
          <circle
            cx="15.5"
            cy="20.5"
            r="2.2"
            fill="currentColor"
            className="text-white"
          />
          <circle
            cx="22"
            cy="20.5"
            r="2.2"
            fill="currentColor"
            className="text-blue-200"
          />
        </svg>
      </div>
      <div className="min-w-0">
        <div
          className={`font-display text-xl sm:text-2xl font-bold tracking-tight leading-none truncate ${
            isLight ? 'text-white' : 'text-slate-900 dark:text-white'
          }`}
        >
          {companyName}
        </div>
        <div
          className={`mt-1 text-[10px] font-semibold tracking-[0.22em] uppercase truncate ${
            isLight ? 'text-blue-100/90' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {subtitle}
        </div>
      </div>
    </div>
  );
}
