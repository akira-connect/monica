'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  Wand2,
  Images,
  FolderOpen,
  BarChart3,
  User,
  LogOut,
  Info,
} from 'lucide-react';
import { useProfile } from '@/components/auth-provider';
import { getBrowserBackend } from '@/lib/database/backend';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from '@/components/ui/tooltip';

const NAV_ITEMS = [
  { href: '/dashboard/studio', label: 'Studio', icon: Wand2 },
  { href: '/dashboard/production', label: 'Production', icon: Images },
  { href: '/dashboard/references', label: 'References', icon: FolderOpen },
  { href: '/dashboard/statistics', label: 'Statistics', icon: BarChart3 },
  { href: '/dashboard/profile', label: 'Profile', icon: User },
  { href: '/dashboard/about', label: 'About', icon: Info },
] as const;

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useProfile();

  const handleSignOut = async () => {
    const backend = getBrowserBackend();
    if (backend) {
      await backend.auth.signOut();
    }
    router.replace('/cloud');
  };

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-[220px] flex-col border-r border-border bg-background">
      {/* Logo */}
      <div className="flex h-14 items-center gap-2.5 px-5">
        <Image src="/icon.png" alt="Monica" width={28} height={28} />
        <span className="text-[15px] font-semibold tracking-tight text-foreground">
          Monica
        </span>
      </div>

      {/* Nav */}
      <nav className="flex flex-1 flex-col gap-0.5 px-3 pt-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Button
              key={href}
              variant="ghost"
              size="sm"
              asChild
              className={cn(
                'justify-start gap-2.5 px-3 py-2 text-[13px] font-medium',
                active
                  ? 'bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary'
                  : 'text-muted-foreground hover:bg-card hover:text-foreground',
              )}
            >
              <Link href={href}>
                <Icon
                  size={16}
                  className={cn(
                    active ? 'text-primary' : 'text-muted-foreground',
                  )}
                />
                {label}
              </Link>
            </Button>
          );
        })}
      </nav>

      {/* Bottom */}
      <Separator />
      <div className="px-4 py-3">
        <div className="flex items-center gap-2.5">
          {user?.image ? (
            <img
              src={user.image}
              alt=""
              className="h-7 w-7 object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="flex h-7 w-7 items-center justify-center bg-primary/20 text-[10px] font-bold text-primary">
              {(user?.name ?? user?.email ?? 'G')[0].toUpperCase()}
            </div>
          )}
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-xs font-medium text-foreground">
              {user?.name || user?.email || 'Guest User'}
            </span>
            <span className="truncate text-[10px] text-muted-foreground">
              {user?.email || 'Not signed in'}
            </span>
          </div>
          {user && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  className="shrink-0 text-muted-foreground hover:text-foreground"
                >
                  <LogOut size={13} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Sign out</TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>
    </aside>
  );
}
