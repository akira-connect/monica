'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Cloud, Menu, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';

const NAV_LINKS = [
  {
    label: 'About',
    href: 'https://builder.aws.com/content/3NgBnvx1KcEs3tcEyjSdkXSw86l/monica-zero-effort-ai-product-photography',
  },
  { label: 'Demo', href: 'https://youtu.be/xxxxx' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'Pricing', href: '#pricing' },
] as const;

export function NavBar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 z-50 w-full transition-all duration-300 ${
        scrolled
          ? 'border-b border-landing-border bg-background/70 backdrop-blur-xl'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2.5 sm:px-6 sm:py-4">
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/icon.png" alt="Monica" width={28} height={28} />
          <span className="text-[15px] font-semibold tracking-tight text-foreground">
            Monica
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              target={href.startsWith('http') ? '_blank' : undefined}
              rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
              className="px-3.5 py-1.5 text-[13px] text-muted-foreground transition-colors hover:text-brand"
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Button
            asChild
            size="lg"
            className="gap-2 bg-brand px-8 text-sm font-medium text-background shadow-lg shadow-brand/25 hover:bg-brand/90"
          >
            <Link href="/cloud">
              <Cloud size={16} />
              Managed Cloud
            </Link>
          </Button>
        </div>

        {/* Mobile toggle */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="relative z-50 grid size-11 place-items-center rounded-md transition-colors hover:bg-landing-card-hover md:hidden"
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
          aria-controls="monica-mobile-navigation"
        >
          {mobileOpen ? (
            <X size={20} className="text-foreground" />
          ) : (
            <Menu size={20} className="text-foreground" />
          )}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div
          id="monica-mobile-navigation"
          className="border-t border-landing-border bg-background/95 px-4 pb-6 pt-4 backdrop-blur-xl sm:px-6 md:hidden"
        >
          <nav className="flex flex-col gap-4">
            {NAV_LINKS.map(({ label, href }) => (
              <Link
                key={href}
                href={href}
                target={href.startsWith('http') ? '_blank' : undefined}
                rel={
                  href.startsWith('http') ? 'noopener noreferrer' : undefined
                }
                onClick={() => setMobileOpen(false)}
                className="text-sm text-muted-foreground transition-colors hover:text-brand"
              >
                {label}
              </Link>
            ))}
            <div className="mt-2 flex flex-col gap-2">
              <Button
                asChild
                size="sm"
                className="w-full gap-1.5 bg-brand px-6 text-sm font-medium text-background shadow-lg shadow-brand/25 hover:bg-brand/90"
              >
                <Link href="/cloud">
                  <Cloud size={14} />
                  Managed Cloud
                </Link>
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
