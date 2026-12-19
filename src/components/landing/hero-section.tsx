import Link from 'next/link';
import { ArrowRight, Cloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InlineGitHub } from '@/components/icons/inline-stacks';

export function HeroSection() {
  return (
    <section className="relative min-h-[85svh] overflow-hidden pt-16 sm:min-h-[90vh] sm:pt-24">
      {/* Background gradient mesh - keep hardcoded, these ARE the brand gradient */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-0 h-[600px] w-[900px] -translate-x-1/2 -translate-y-1/4 rounded-full bg-gradient-to-br from-gradient-teal/15 via-gradient-blue/10 to-gradient-purple/15 blur-[100px]" />
        <div className="absolute bottom-0 left-0 h-[300px] w-[500px] rounded-full bg-gradient-pink/8 blur-[80px]" />
        <div className="absolute bottom-1/4 right-0 h-[250px] w-[400px] rounded-full bg-gradient-blue/8 blur-[80px]" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-12 sm:px-6 sm:pb-20 sm:pt-20">
        {/* Badge */}
        <div className="mb-8 flex justify-center sm:mb-14">
          <Link
            href="https://builder.aws.com/content/3NgBnvx1KcEs3tcEyjSdkXSw86l/monica-zero-effort-ai-product-photography"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center rounded-full border border-landing-border bg-landing-glass backdrop-blur-sm transition-colors hover:border-brand/30"
          >
            <span className="flex items-center gap-2 px-4 py-1.5 text-[13px] text-muted-foreground transition-colors group-hover:text-foreground">
              <span className="inline-block size-2 bg-brand" />
              Read how we built Monica
            </span>
            <span className="flex items-center self-stretch rounded-r-full bg-brand/10 px-3 text-brand transition-colors group-hover:bg-brand/20">
              <ArrowRight size={12} />
            </span>
          </Link>
        </div>

        {/* Headline */}
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl md:text-6xl lg:text-7xl">
            Pick your vibes.
            <br />
            Set the mood.
            <br />
            <span className="bg-gradient-to-r from-gradient-teal via-gradient-blue to-gradient-purple bg-clip-text text-transparent">
              Share instantly.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-3xl text-base leading-relaxed text-muted-foreground sm:mt-6 sm:text-lg">
            Monica turns product photos into scroll-stopping social media
            content. Agentic prompt engineering, AI captions, and 75
            platform-ready sizes with zero configuration.
          </p>

          {/* CTA */}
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
      </div>

      {/* Bottom fade */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
}
