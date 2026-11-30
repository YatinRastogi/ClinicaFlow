export const LogoMark = ({ size = 36, light = false }: { size?: number; light?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill={light ? '#FBF7F0' : '#0F5757'} />
    <path
      d="M4 17h6l3-7 4 13 3-9 2 3h6"
      fill="none"
      stroke={light ? '#0F5757' : '#FBF7F0'}
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const Wordmark = ({ light = false, size = 'md' }: { light?: boolean; size?: 'md' | 'lg' }) => (
  <div className="flex items-center gap-2.5">
    <LogoMark size={size === 'lg' ? 42 : 34} light={light} />
    <span
      className={`font-display font-semibold tracking-tight ${size === 'lg' ? 'text-3xl' : 'text-[22px]'} ${
        light ? 'text-paper' : 'text-ink'
      }`}
    >
      Clinica<span className={light ? 'text-[#f2b49f]' : 'text-clay'}>Flow</span>
    </span>
  </div>
);
