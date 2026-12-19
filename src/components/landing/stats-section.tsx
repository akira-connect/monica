const STATS = [
  { value: '40+', label: 'Social Media Sizes' },
  { value: '35+', label: 'Marketplace Sizes' },
  { value: '40+', label: 'Vibes' },
  { value: '30+', label: 'Moods' },
  { value: '20+', label: 'Purposes' },
] as const;

export function StatsSection() {
  return (
    <section className="relative py-14 sm:py-20 lg:py-28">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-10 lg:grid-cols-5">
          {STATS.map(({ value, label }) => (
            <div
              key={label}
              className={`text-center ${label === 'Purposes' ? 'col-span-2 sm:col-span-1 sm:col-start-2 lg:col-start-auto' : ''}`}
            >
              <div className="bg-gradient-to-r from-gradient-teal via-gradient-blue to-gradient-purple bg-clip-text text-4xl font-bold tabular-nums text-transparent sm:text-5xl md:text-6xl">
                {value}
              </div>
              <div className="mt-2 text-[13px] text-text-muted">{label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
