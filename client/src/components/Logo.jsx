export function Logo({ size = 'md', dark = false }) {
  const iconSize = size === 'lg' ? 'h-12 w-12' : size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  const textSize = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg';
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} flex items-center justify-center rounded-xl bg-gradient-to-br from-[#F37021] via-[#E9B949] to-[#7C4321] p-[2px] shadow-glow`}
      >
        <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-[#31180B]">
          <svg viewBox="0 0 40 40" className="h-3/4 w-3/4" fill="none">
            <path d="M8 22C8 14 13.5 9 20 9C26.5 9 32 14 32 22H8Z" fill="#E9B949" />
            <path d="M12 21C12 16.5 15.5 13 20 13C24.5 13 28 16.5 28 21" stroke="#31180B" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="20" cy="7" r="2.2" fill="#F37021" />
            <rect x="7" y="24" width="26" height="5" rx="2.5" fill="#F37021" />
            <path d="M10 31H30" stroke="#F6D57A" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </div>
      </div>
      <div className="leading-tight">
        <div className={`font-display font-extrabold tracking-wide ${textSize} ${dark ? 'text-[#FFF8EE]' : 'text-[#31180B]'}`}>
          SHIVAM <span className="text-[#F37021]">BAKERY</span>
        </div>
        <div className={`text-[10px] font-bold uppercase tracking-[0.22em] ${dark ? 'text-[#F6D57A]' : 'text-[#B07D16]'}`}>
          Fresh • Warm • Artisan
        </div>
      </div>
    </div>
  );
}
