import Link from 'next/link';
import Image from 'next/image';
import { Cloud, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  InlineAWSAmplify,
  InlineAmazonBedrock,
  InlineAWSS3,
  InlineAmazonSQS,
  InlineAWSLambda,
  InlineAmazonEventBridge,
  InlineAWSCloudFormation,
  InlineGitHub,
  InlineGitLab,
  InlineProductHunt,
} from '@/components/icons/inline-stacks';

/* ─── Tech Stack ─── */

const AWS_SERVICES = [
  {
    Icon: InlineAWSAmplify,
    name: 'AWS Amplify Gen 3',
    role: 'Hosting, Auth, Database',
    description:
      'Global hosting with managed Postgres 17 and Google OAuth via Cognito. Auto-deploy from Git on every push.',
  },
  {
    Icon: InlineAmazonBedrock,
    name: 'Amazon Bedrock',
    role: 'Prompt Engineering + Captions',
    description:
      'Translates vibes and moods into optimized photography prompts. Platform-aware captions with purpose-driven CTAs.',
  },
  {
    Icon: InlineAWSS3,
    name: 'Amazon S3',
    role: 'Permanent Storage',
    description:
      'Every generated image is permanently stored. Private presigned URLs for dashboard access. Public proxy URLs for shared images.',
  },
  {
    Icon: InlineAmazonSQS,
    name: 'Amazon SQS',
    role: 'Reliable Task Queue',
    description:
      'FIFO queue with dead letter queue for generation tasks. If the browser closes mid-generation, the message still gets processed.',
  },
  {
    Icon: InlineAWSLambda,
    name: 'AWS Lambda',
    role: 'Background Workers',
    description:
      'SQS consumer processes generation messages. Cron function sweeps orphaned tasks. Both are thin forwarders to the Next.js API.',
  },
  {
    Icon: InlineAmazonEventBridge,
    name: 'Amazon EventBridge',
    role: 'Cron Safety Net',
    description:
      'Triggers the cron Lambda every minute to sweep pending generations. The ultimate safety net when all other paths fail.',
  },
  {
    Icon: InlineAWSCloudFormation,
    name: 'AWS CloudFormation',
    role: 'Infrastructure as Code',
    description:
      'SQS, Lambda, EventBridge, and IAM roles deploy from a single YAML template. One command to provision the entire queue stack.',
  },
] as const;

export function TechStackSection() {
  return (
    <section className="relative overflow-x-clip py-16 sm:py-20 lg:py-28">
      <div className="pointer-events-none absolute right-0 bottom-0 h-[350px] w-[500px] rounded-full bg-v-purple/5 blur-[100px]" />

      <div className="relative mx-auto max-w-6xl px-6">
        <div className="mb-12 text-center sm:mb-20">
          <p className="text-[13px] font-medium uppercase tracking-widest text-v-blue">
            Infrastructure
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
            <span className="bg-gradient-to-r from-gradient-teal via-gradient-blue to-gradient-purple bg-clip-text text-transparent">
              Built on
            </span>{' '}
            AWS infrastructure.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
            Seven AWS services for hosting, auth, database, storage, AI,
            queuing, and infrastructure-as-code. All on the free tier.
          </p>
        </div>

        {/* AWS services - 3 columns, last item centered */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {AWS_SERVICES.map(({ Icon, name, role, description }) => (
            <div
              key={name}
              className="group rounded-xl border border-landing-border bg-landing-card p-6 transition-colors hover:border-landing-border-hover last:sm:col-start-1 last:lg:col-start-2"
            >
              <div className="mb-5 grid size-14 place-items-center border border-border bg-muted">
                <Icon className="size-9" />
              </div>
              <h3 className="text-sm font-semibold text-foreground">{name}</h3>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-brand">
                {role}
              </p>
              <p className="mt-3 text-[13px] leading-relaxed text-text-muted">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Pricing ─── */

export function PricingSection() {
  return (
    <section id="pricing" className="relative py-16 sm:py-20 lg:py-28">
      <div className="relative mx-auto max-w-6xl px-6">
        <div className="mb-12 text-center sm:mb-20">
          <p className="text-[13px] font-medium uppercase tracking-widest text-v-blue">
            Pricing
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
            Pricing that{' '}
            <span className="bg-gradient-to-r from-gradient-teal via-gradient-blue to-gradient-purple bg-clip-text text-transparent">
              scales with you.
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
            Open source and fully self-hostable on your own AWS account. Or skip
            the setup and let us handle everything on managed cloud with Starter
            or Pro.
          </p>
        </div>

        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-3">
          {/* Open Source */}
          <div className="rounded-xl border border-landing-border bg-landing-card p-6 sm:p-8">
            <h3 className="text-sm font-semibold text-foreground">
              Open Source
            </h3>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-4xl font-bold text-foreground">$0</span>
              <span className="text-text-muted">/forever</span>
            </div>
            <p className="mt-3 text-[13px] text-text-muted">
              Deploy on your own AWS account
            </p>
            <Button
              asChild
              className="mt-6 w-full gap-1.5 border border-landing-border bg-landing-glass text-v-green hover:border-v-green/30 hover:bg-v-green/5"
              variant="outline"
            >
              <Link
                href="https://github.com/akira-connect/monica"
                target="_blank"
                rel="noopener noreferrer"
              >
                View source code
              </Link>
            </Button>
            <ul className="mt-6 space-y-3">
              {[
                'Unlimited generations',
                'Permanent image storage',
                'Lock/unlock image sharing',
                'Agentic prompt engineering',
                'AI captions per platform',
                'Generation analytics',
                '40 social media sizes',
                '35 marketplace sizes',
                '80+ vibes and moods options',
                'Up to 4 restyle variations',
                'Bring your own API keys',
                'Deploy to Amplify free tier',
                'Full source code access',
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2.5 text-[13px] text-muted-foreground"
                >
                  <Check size={14} className="shrink-0 text-v-green" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Starter */}
          <div className="relative rounded-xl border border-brand/30 bg-brand/[0.03] p-6 sm:p-8">
            <div className="absolute -top-3 right-6">
              <span className="rounded-full bg-brand px-3 py-1 text-[11px] font-semibold text-background">
                Recommended
              </span>
            </div>
            <h3 className="text-sm font-semibold text-foreground">Starter</h3>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-4xl font-bold text-foreground">$0</span>
              <span className="text-text-muted">/month</span>
            </div>
            <p className="mt-3 text-[13px] text-text-muted">
              Try managed cloud instantly
            </p>
            <Button
              asChild
              className="mt-6 w-full gap-1.5 bg-brand text-background shadow-lg shadow-brand/25 hover:bg-brand/90"
            >
              <Link href="/cloud">Get started free</Link>
            </Button>
            <ul className="mt-6 space-y-3">
              {[
                '20 generations',
                '7-day image storage',
                'Lock/unlock image sharing',
                'Agentic prompt engineering',
                'AI captions per platform',
                'Generation analytics',
                '40 social media sizes',
                '35 marketplace sizes',
                '80+ vibes and moods options',
                'Up to 4 restyle variations',
                'We handle infra for you',
                'No credit card required',
                'Sign in with Google',
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2.5 text-[13px] text-muted-foreground"
                >
                  <Check size={14} className="shrink-0 text-brand" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Pro */}
          <div className="relative rounded-xl border border-v-blue/30 bg-v-blue/[0.03] p-6 sm:p-8">
            <div className="absolute -top-3 right-6">
              <span className="rounded-full bg-v-blue px-3 py-1 text-[11px] font-semibold text-background">
                Coming soon
              </span>
            </div>
            <h3 className="text-sm font-semibold text-foreground">Pro</h3>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-4xl font-bold text-foreground">$12</span>
              <span className="text-text-muted">/month</span>
            </div>
            <p className="mt-3 text-[13px] text-text-muted">
              For creators and teams
            </p>
            <Button
              disabled
              className="mt-6 w-full gap-1.5 bg-v-blue/50 text-background cursor-not-allowed"
            >
              Coming soon
            </Button>
            <ul className="mt-6 space-y-3">
              {[
                '100 generations',
                'Permanent image storage',
                'Lock/unlock image sharing',
                'Agentic prompt engineering',
                'AI captions per platform',
                'Generation analytics',
                '40 social media sizes',
                '35 marketplace sizes',
                '80+ vibes and moods options',
                'Up to 4 restyle variations',
                'We handle infra for you',
                'Credit pack add-ons',
                'Multi-user team management',
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2.5 text-[13px] text-muted-foreground"
                >
                  <Check size={14} className="shrink-0 text-v-blue" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── CTA ─── */

export function CTASection() {
  return (
    <section className="relative overflow-x-clip py-16 sm:py-20 lg:py-28">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 h-[400px] w-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-gradient-teal/10 via-gradient-blue/5 to-gradient-purple/10 blur-[100px]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-6 text-center">
        <p className="text-[13px] font-medium uppercase tracking-widest text-v-green">
          Get started
        </p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
          Start creating in{' '}
          <span className="bg-gradient-to-r from-gradient-teal via-gradient-blue to-gradient-purple bg-clip-text text-transparent">
            20 seconds.
          </span>
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
          Sign in with Google, pick a vibe, and generate your first product
          photo. No credit card. No configuration.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:mt-20 sm:flex-row">
          <Button
            asChild
            size="lg"
            className="w-full max-w-xs gap-2 bg-brand px-8 text-sm font-medium text-background shadow-lg shadow-brand/25 hover:bg-brand/90 sm:w-auto"
          >
            <Link href="/cloud">
              <Cloud size={16} />
              Get started free
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            className="w-full max-w-xs gap-2 bg-v-white px-8 text-sm font-medium text-background hover:bg-v-white/90 sm:w-auto"
          >
            <Link
              href="https://github.com/akira-connect/monica"
              target="_blank"
              rel="noopener noreferrer"
            >
              <InlineGitHub className="size-4" />
              Open source
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

/* ─── Footer ─── */

const FOOTER_LINK_GROUPS = [
  {
    title: 'Product',
    links: [
      {
        label: 'About',
        href: 'https://builder.aws.com/content/3NgBnvx1KcEs3tcEyjSdkXSw86l/monica-zero-effort-ai-product-photography',
      },
      { label: 'Managed Cloud', href: '/cloud' },
      { label: 'Demo', href: 'https://youtu.be' },
    ],
  },
  {
    title: 'Project',
    links: [
      {
        label: 'README',
        href: 'https://github.com/akira-connect/monica/blob/main/README.md',
      },
      {
        label: 'Changelog',
        href: 'https://github.com/akira-connect/monica/blob/main/CHANGELOG.md',
      },
    ],
  },
  {
    title: 'Community',
    links: [
      {
        label: 'Code of conduct',
        href: 'https://github.com/akira-connect/monica/blob/main/CODE_OF_CONDUCT.md',
      },
      {
        label: 'Contributing',
        href: 'https://github.com/akira-connect/monica/blob/main/CONTRIBUTING.md',
      },
    ],
  },
  {
    title: 'Legal',
    links: [
      {
        label: 'Security policy',
        href: 'https://github.com/akira-connect/monica/blob/main/SECURITY.md',
      },
      {
        label: 'Apache-2.0 license',
        href: 'https://github.com/akira-connect/monica/blob/main/LICENSE',
      },
      {
        label: 'License inventory',
        href: 'https://github.com/akira-connect/monica/blob/main/LICENSES.md',
      },
    ],
  },
] as const;

export function FooterSection() {
  return (
    <footer className="mt-16 px-4 sm:mt-24 sm:px-6 lg:mt-28 lg:px-8">
      {/* Top row: brand + repo cards */}
      <div className="grid border border-landing-border lg:grid-cols-4">
        {/* Brand */}
        <div className="p-6 md:p-8">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <Image src="/icon.png" alt="Monica" width={28} height={28} />
            <span className="text-base font-semibold tracking-tight text-foreground">
              Monica
            </span>
          </Link>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">
            Zero-effort AI product photography with agentic prompt engineering
            and captions, social media and marketplace-ready sizes, image access
            control, and frontier model auto-routing.
          </p>
        </div>

        {/* GitHub */}
        <Link
          href="https://github.com/akira-connect/monica"
          target="_blank"
          rel="noopener noreferrer"
          className="group flex min-h-40 flex-col gap-5 border-t border-landing-border p-6 text-foreground transition hover:bg-landing-card-hover md:p-8 lg:border-l lg:border-t-0"
        >
          <span className="flex items-center justify-between gap-4">
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Source Code
            </span>
            <InlineGitHub className="size-5 text-foreground" />
          </span>
          <span>
            <span className="text-lg font-semibold tracking-tight">
              GitHub repository
            </span>
            <span className="mt-3 block text-sm leading-6 text-muted-foreground">
              Clone, fork, or star the repo. Contributions and issues are
              welcome, check the contributing guide to get started.
            </span>
          </span>
        </Link>

        {/* GitLab */}
        <Link
          href="https://gitlab.com/ariesrandy-labs4/monica/-/pipelines?ref=main"
          target="_blank"
          rel="noopener noreferrer"
          className="group flex min-h-40 flex-col gap-5 border-t border-landing-border p-6 text-foreground transition hover:bg-landing-card-hover md:p-8 lg:border-l lg:border-t-0"
        >
          <span className="flex items-center justify-between gap-4">
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              CI/CD Pipeline
            </span>
            <InlineGitLab className="size-5" />
          </span>
          <span>
            <span className="text-lg font-semibold tracking-tight">
              GitLab pipeline
            </span>
            <span className="mt-3 block text-sm leading-6 text-muted-foreground">
              SAST, dependency scanning, secret detection, and Gitleaks run on
              every push to keep the codebase secure and clean.
            </span>
          </span>
        </Link>

        {/* Product Hunt */}
        <Link
          href="https://www.producthunt.com/products/monica-6"
          target="_blank"
          rel="noopener noreferrer"
          className="group flex min-h-40 flex-col gap-5 border-t border-landing-border p-6 text-foreground transition hover:bg-landing-card-hover md:p-8 lg:border-l lg:border-t-0"
        >
          <span className="flex items-center justify-between gap-4">
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Discover Monica
            </span>
            <InlineProductHunt className="size-5" />
          </span>
          <span>
            <span className="text-lg font-semibold tracking-tight">
              Product Hunt
            </span>
            <span className="mt-3 block text-sm leading-6 text-muted-foreground">
              Upvote, follow, and leave a review. Your support helps more
              creators discover zero-effort product photography.
            </span>
          </span>
        </Link>
      </div>

      {/* Bottom row: link groups */}
      <div className="grid border border-t-0 border-landing-border md:grid-cols-4">
        {FOOTER_LINK_GROUPS.map((group, index) => (
          <div
            key={group.title}
            className={`border-landing-border p-6 md:border-l md:border-t-0 md:p-8 md:first:border-l-0 ${
              index === 0 ? '' : 'border-t'
            }`}
          >
            <h2 className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">
              {group.title}
            </h2>
            <nav className="mt-5 grid gap-3" aria-label={group.title}>
              {group.links.map((link) => (
                <Link
                  key={`${group.title}-${link.label}`}
                  href={link.href}
                  target={link.href.startsWith('http') ? '_blank' : undefined}
                  rel={
                    link.href.startsWith('http')
                      ? 'noopener noreferrer'
                      : undefined
                  }
                  className="text-sm text-foreground transition hover:text-brand"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        ))}
      </div>

      {/* Bottom spacing */}
      <div className="h-8" />
    </footer>
  );
}
