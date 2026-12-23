import {
  ImagePlay,
  Lock,
  MessageSquare,
  Layers,
  Upload,
  BarChart3,
  Download,
  ShieldCheck,
  Zap,
} from 'lucide-react';

const FEATURES = [
  {
    icon: ImagePlay,
    title: '75 Platform Sizes',
    description:
      '40 social media and 35 marketplace templates with auto-set ratios. Every major platform covered in one click. No manual resizing needed.',
    color: 'text-v-green',
  },
  {
    icon: MessageSquare,
    title: 'AI Captions',
    description:
      'Platform-aware captions with purpose-driven CTAs and hashtags. Different tone per platform, generated automatically. Powered by Amazon Nova.',
    color: 'text-v-blue',
  },
  {
    icon: Lock,
    title: 'Lock/Unlock Access',
    description:
      'Every image gets a stable private link on first share, plus a public link controlled by lock/unlock. Regenerate the private link anytime like an API key. Lock the public link to revoke access instantly.',
    color: 'text-v-purple',
  },
  {
    icon: Layers,
    title: 'Up to 4 Variations',
    description:
      'Generate multiple creative interpretations from one prompt. Product mode keeps the subject consistent. Explore mode experiments freely.',
    color: 'text-v-blue',
  },
  {
    icon: Upload,
    title: 'Text + Image Input',
    description:
      'Describe your product or upload a reference photo. The scene is restyled with your chosen vibe and mood while keeping the subject intact.',
    color: 'text-v-purple',
  },
  {
    icon: BarChart3,
    title: 'Generation Analytics',
    description:
      'Track usage across platforms, vibes, moods, and purposes. Real token counts per generation from Bedrock. Click tracking on shared images.',
    color: 'text-v-green',
  },
  {
    icon: Download,
    title: 'Permanent Storage',
    description:
      'Every generated image is stored permanently in S3. No CDN expiry, no broken links. Download anytime or share with permanent URLs.',
    color: 'text-v-purple',
  },
  {
    icon: ShieldCheck,
    title: 'GDPR Compliant',
    description:
      'Full data export as JSON. Account deletion with cascade wipe. Aggregate analytics preserved in a standalone tombstone table with zero PII.',
    color: 'text-v-green',
  },
  {
    icon: Zap,
    title: 'Zero Configuration',
    description:
      'No model selection, no ratio picking, no resolution settings. Frontier models are auto-routed and all prompt engineering is handled for you.',
    color: 'text-v-blue',
  },
] as const;

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="relative overflow-x-clip py-16 sm:py-20 lg:py-28"
    >
      {/* Subtle glow */}
      <div className="pointer-events-none absolute right-0 top-0 h-[400px] w-[500px] rounded-full bg-brand/5 blur-[100px]" />

      <div className="relative mx-auto max-w-6xl px-6">
        <div className="mb-12 text-center sm:mb-20">
          <p className="text-[13px] font-medium uppercase tracking-widest text-v-blue">
            Features
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
            Everything a{' '}
            <span className="bg-gradient-to-r from-gradient-teal via-gradient-blue to-gradient-purple bg-clip-text text-transparent">
              seller needs.
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
            From solo sellers running product shoots to marketing teams
            generating campaign assets across multiple platforms at once.
          </p>
        </div>

        <div className="grid gap-px overflow-hidden rounded-lg border border-landing-border bg-landing-glass sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, description, color }) => (
            <div
              key={title}
              className="group relative bg-background/40 p-6 transition-colors hover:bg-landing-card-hover"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-landing-border bg-landing-glass">
                <Icon
                  size={18}
                  className={`${color} transition-opacity group-hover:opacity-80`}
                />
              </div>
              <h3 className="mb-2 text-sm font-semibold text-foreground">
                {title}
              </h3>
              <p className="text-[13px] leading-relaxed text-text-muted">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
