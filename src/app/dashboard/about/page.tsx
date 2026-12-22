'use client';

import { PageHeader } from '@/components/page-header';
import { Separator } from '@/components/ui/separator';
import {
  InlineAWSAmplify,
  InlineAmazonBedrock,
  InlineAWSS3,
  InlineAmazonSQS,
  InlineAWSLambda,
  InlineAmazonEventBridge,
  InlineAWSCloudFormation,
  InlineRunwayLight,
} from '@/components/icons/inline-stacks';
import {
  Heart,
  Sparkles,
  ExternalLink,
  FileText,
  Hammer,
  House,
  GitFork,
  Rocket,
  Shield,
  Video,
  Zap,
} from 'lucide-react';

const VERSION = '0.1.0';
const BUILD_DATE = '2026-12-15';

const TECH_STACK = [
  {
    Icon: InlineAWSAmplify,
    name: 'AWS Amplify Gen 3',
    role: 'Hosting · Auth · Database',
  },
  {
    Icon: InlineAWSLambda,
    name: 'AWS Lambda',
    role: 'Background Workers',
  },
  {
    Icon: InlineAmazonBedrock,
    name: 'Amazon Bedrock',
    role: 'Nova 2 Lite · Prompts · Captions',
  },
  {
    Icon: InlineAmazonEventBridge,
    name: 'Amazon EventBridge',
    role: '1-min Cron Safety Net',
  },
  {
    Icon: InlineAWSS3,
    name: 'Amazon S3',
    role: 'Permanent Image Storage',
  },
  {
    Icon: InlineAWSCloudFormation,
    name: 'AWS CloudFormation',
    role: 'Infrastructure as Code',
  },
  {
    Icon: InlineAmazonSQS,
    name: 'Amazon SQS',
    role: 'FIFO Task Queue + DLQ',
  },
  {
    Icon: InlineRunwayLight,
    name: 'Runway',
    role: 'Frontier Image Generation',
  },
] as const;

const LINKS = [
  {
    label: 'Home',
    href: '/',
    icon: House,
  },
  {
    label: 'About',
    href: 'https://builder.aws.com/content/3NgBnvx1KcEs3tcEyjSdkXSw86l/monica-zero-effort-ai-product-photography',
    icon: Hammer,
  },
  {
    label: 'Demo',
    href: 'https://youtu.be',
    icon: Video,
  },
  {
    label: 'Source Code',
    href: 'https://github.com/akira-connect/monica',
    icon: GitFork,
  },
  {
    label: 'Changelog',
    href: 'https://github.com/akira-connect/monica/blob/main/CHANGELOG.md',
    icon: FileText,
  },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-full flex-col">
      <div className="flex min-w-0 flex-1 flex-col gap-6 lg:flex-row">
        {/* LEFT: Story + Mission */}
        <div className="flex w-full min-w-0 flex-col lg:w-1/2 lg:shrink-0">
          <PageHeader
            title="About Monica"
            description="Zero-effort AI product photography."
          />

          {/* Version badge */}
          <div className="mb-6 flex items-center gap-3">
            <span className="border border-brand/30 bg-brand/5 px-3 py-1 text-xs font-medium text-brand">
              v{VERSION}
            </span>
            <span className="text-[11px] text-muted-foreground">
              Built {BUILD_DATE}
            </span>
          </div>

          {/* Mission */}
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 grid size-8 shrink-0 place-items-center border border-border bg-card">
                <Rocket size={14} className="text-v-blue" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-foreground">
                  Free for your business
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  This version is fully free. We use our own AWS and Runway
                  infrastructure so you can launch your product photography
                  instantly; no setup, no credit card, no configuration.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-0.5 grid size-8 shrink-0 place-items-center border border-border bg-card">
                <Sparkles size={14} className="text-v-purple" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-foreground">
                  From ugly photos to professional shots
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Monica orchestrates everything: agentic prompt engineering via
                  Amazon Nova, frontier image generation via Runway,
                  platform-aware sizing across 75 social media and marketplace
                  templates, and AI-powered captions. You pick a vibe and mood.
                  Monica handles the rest.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-0.5 grid size-8 shrink-0 place-items-center border border-border bg-card">
                <Shield size={14} className="text-v-teal" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-foreground">
                  Enterprise-grade reliability
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Five independent systems race to complete your generation. If
                  you close the browser, switch tabs, or lose connection, your
                  images still arrive. Backed by SQS, Lambda, and EventBridge
                  cron as the ultimate safety net.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-0.5 grid size-8 shrink-0 place-items-center border border-border bg-card">
                <Zap size={14} className="text-v-amber" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-foreground">
                  20 free generations
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Each account gets 20 image generations on the free tier. That
                  is enough to photograph an entire product line across
                  Instagram, TikTok, Pinterest, and more; all at zero cost.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="mt-0.5 grid size-8 shrink-0 place-items-center border border-border bg-card">
                <Heart size={14} className="text-v-green" />
              </div>
              <div>
                <h3 className="text-sm font-medium text-foreground">
                  Built for small business owners
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Whether you sell candles on Etsy, run a Shopee store, or
                  manage a brand&apos;s social media, Monica turns your product
                  into scroll-stopping content for every platform, instantly.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Tech Stack - 2 column grid */}
        <div className="flex w-full min-w-0 flex-col border-t border-border pt-5 lg:w-1/2 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <PageHeader
            title="Tech Stack"
            description="Seven AWS services + Runway."
          />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {TECH_STACK.map(({ Icon, name, role }) => (
              <div
                key={name}
                className="flex items-center gap-3 border border-border bg-card px-3 py-2.5 transition-colors hover:border-border/80"
              >
                <div className="grid size-9 shrink-0 place-items-center border border-border bg-muted">
                  <Icon className="size-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-foreground">{name}</p>
                  <p className="text-[11px] text-muted-foreground">{role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FOOTER: Links - full width, left-aligned */}
      <Separator className="mt-8 mb-4" />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:gap-x-6">
        {LINKS.map(({ label, href, icon: Icon }) => (
          <a
            key={href}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <Icon size={12} />
            {label}
            <ExternalLink size={9} className="text-muted-foreground/40" />
          </a>
        ))}
      </div>
    </div>
  );
}
