import { Palette, Sun, Share2 } from 'lucide-react';
import {
  InlineAmazonNova,
  InlineRunwayLight,
  InlineAWSS3,
} from '@/components/icons/inline-stacks';
import type { ComponentType } from 'react';

const STEPS: readonly {
  step: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  title: string;
  description: string;
  glowColor: string;
  poweredBy: readonly {
    Icon: ComponentType<{ className?: string }>;
    label: string;
  }[];
}[] = [
  {
    step: '01',
    icon: Palette,
    title: 'Pick your vibes',
    description:
      'Choose from 40 aesthetic directions; minimal, cozy, bold, luxe, playful, and more. Each vibe shapes the lighting, textures, and color palette.',
    glowColor: 'bg-v-purple/20',
    poweredBy: [
      { Icon: InlineAmazonNova, label: 'Nova' },
      { Icon: InlineRunwayLight, label: 'Runway' },
    ],
  },
  {
    step: '02',
    icon: Sun,
    title: 'Set the mood',
    description:
      'Layer an emotional tone; warm, cool, energetic, calm, dramatic. Monica combines your vibe and mood into an optimized photography prompt.',
    glowColor: 'bg-v-amber/20',
    poweredBy: [
      { Icon: InlineAmazonNova, label: 'Nova' },
      { Icon: InlineRunwayLight, label: 'Runway' },
    ],
  },
  {
    step: '03',
    icon: Share2,
    title: 'Share instantly',
    description:
      'Pick a platform size, generate up to 4 variations, and share with one click. AI captions adapt per platform with different tone.',
    glowColor: 'bg-v-teal/20',
    poweredBy: [
      { Icon: InlineAmazonNova, label: 'Nova' },
      { Icon: InlineRunwayLight, label: 'Runway' },
      { Icon: InlineAWSS3, label: 'AWS S3' },
    ],
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="relative overflow-x-clip py-16 sm:py-20 lg:py-28"
    >
      <div className="pointer-events-none absolute left-0 top-1/2 h-[400px] w-[500px] -translate-y-1/2 rounded-full bg-v-purple/5 blur-[100px]" />

      <div className="relative mx-auto max-w-6xl px-6">
        <div className="mb-12 text-center sm:mb-20">
          <p className="text-[13px] font-medium uppercase tracking-widest text-v-green">
            How it works
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
            Three choices.{' '}
            <span className="bg-gradient-to-r from-gradient-teal via-gradient-blue to-gradient-purple bg-clip-text text-transparent">
              That&apos;s it.
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
            No model selection. No ratio picking. No resolution settings. Just
            pick your direction and let the pipeline handle everything else.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {STEPS.map(
            ({
              step,
              icon: Icon,
              title,
              description,
              glowColor,
              poweredBy,
            }) => (
              <div
                key={step}
                className="group relative overflow-hidden rounded-xl border border-landing-border bg-landing-card p-5 transition-colors hover:border-landing-border-hover sm:p-8"
              >
                {/* Card gradient glow */}
                <div
                  className={`pointer-events-none absolute -top-20 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full ${glowColor} opacity-0 blur-[60px] transition-opacity group-hover:opacity-100`}
                />

                <div className="relative">
                  <div className="mb-6 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-landing-border bg-landing-glass">
                      <Icon size={18} className="text-muted-foreground" />
                    </div>
                    <span className="text-[13px] font-medium tabular-nums text-landing-dim">
                      Step {step}
                    </span>
                  </div>
                  <h3 className="mb-3 text-lg font-semibold text-foreground">
                    {title}
                  </h3>
                  <p className="text-sm leading-relaxed text-text-muted">
                    {description}
                  </p>
                  {/* Service badges */}
                  <div className="mt-5 flex items-center gap-2">
                    {poweredBy.map(({ Icon: PIcon, label }) => (
                      <div
                        key={label}
                        className="flex items-center gap-1.5 border border-border bg-muted px-2 py-1"
                      >
                        <PIcon className="size-4" />
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ),
          )}
        </div>
      </div>
    </section>
  );
}
