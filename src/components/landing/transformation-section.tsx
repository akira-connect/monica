import { ArrowRight, Camera, Sparkles } from 'lucide-react';

const BEFORE = [
  'Flat lighting, phone camera quality',
  'Plain white background',
  'No consistent brand aesthetic',
  'Manual resizing for every platform',
  'Hours spent on editing tools',
] as const;

const AFTER = [
  'Studio-quality lighting and composition',
  'Vibe-driven scenes that sell',
  'Consistent brand mood across platforms',
  '75 sizes generated automatically',
  'Done in 10 seconds, not 10 minutes',
] as const;

export function TransformationSection() {
  return (
    <section className="relative py-16 sm:py-20 lg:py-28">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-12 text-center sm:mb-20">
          <p className="text-[13px] font-medium uppercase tracking-widest text-v-blue">
            Before & After
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
            From phone{' '}
            <span className="bg-gradient-to-r from-gradient-teal via-gradient-blue to-gradient-purple bg-clip-text text-transparent">
              snap to pro
            </span>{' '}
            campaign.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
            Agentic prompt engineering, frontier image models, and
            platform-aware sizing working together so you can focus on your
            product instead of your photo editor.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Before */}
          <div className="rounded-xl border border-landing-border bg-landing-card p-5 sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-v-blue/10">
                <Camera size={16} className="text-v-blue" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">
                Without Monica
              </h3>
            </div>
            <ul className="space-y-3.5">
              {BEFORE.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-sm text-text-muted"
                >
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-v-blue/50" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* After */}
          <div className="rounded-xl border border-brand/20 bg-brand/[0.03] p-5 sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/10">
                <Sparkles size={16} className="text-brand" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">
                With Monica
              </h3>
            </div>
            <ul className="space-y-3.5">
              {AFTER.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-sm text-text-secondary"
                >
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-brand" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Tagline */}
        <div className="mt-10 flex flex-col items-center justify-center gap-2 text-center sm:flex-row sm:gap-3">
          <p className="text-base text-text-muted sm:text-xl">
            You make the product
          </p>
          <ArrowRight size={20} className="rotate-90 text-brand sm:rotate-0" />
          <p className="text-2xl font-semibold text-brand sm:text-4xl">
            Monica makes it sell
          </p>
        </div>
      </div>
    </section>
  );
}
