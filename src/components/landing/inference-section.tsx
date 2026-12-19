import { InlineRunwayLight } from '@/components/icons/inline-stacks';

export function InferenceSection() {
  return (
    <section className="relative overflow-x-clip py-16 sm:py-20 lg:py-28">
      <div className="pointer-events-none absolute left-0 top-1/2 h-[350px] w-[500px] -translate-y-1/2 rounded-full bg-v-blue/5 blur-[100px]" />

      <div className="relative mx-auto max-w-6xl px-6">
        <div className="mb-12 text-center sm:mb-20">
          <p className="text-[13px] font-medium uppercase tracking-widest text-v-green">
            Inference Provider
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
            <span className="bg-gradient-to-r from-gradient-teal via-gradient-blue to-gradient-purple bg-clip-text text-transparent">
              Powered by
            </span>{' '}
            Runway.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
            Frontier model auto-routing with text-to-image and image-to-image
            generation across all 75 social media and marketplace sizes.
          </p>
        </div>

        <div className="mx-auto max-w-2xl">
          <div className="group rounded-xl border border-landing-border bg-landing-card p-6 transition-colors hover:border-landing-border-hover">
            <div className="mb-5 grid size-14 place-items-center border border-border bg-muted">
              <InlineRunwayLight className="size-9" />
            </div>
            <h3 className="text-sm font-semibold text-foreground">Runway</h3>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-brand">
              Generative Media
            </p>
            <p className="mt-3 text-[13px] leading-relaxed text-text-muted">
              Powered by frontier model auto-routing across Google Nano Banana 3
              and OpenAI Image 2.6 Sunburst. Supports text-to-image and
              image-to-image with ratio-aware generation. The correct aspect
              ratio and resolution are set automatically from the selected
              platform size, no manual configuration needed.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
