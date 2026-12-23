'use client';

import { useState, useEffect, useCallback } from 'react';
import { PageHeader } from '@/components/page-header';
import {
  Loader2,
  BarChart3,
  BadgeCheck,
  HeartPlus,
  LockOpen,
  MousePointerClick,
  Blend,
  ChartLine,
  MessagesSquare,
  PencilRuler,
  Rocket,
  Star,
  Crosshair,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardAction,
} from '@/components/ui/card';
import { getBrowserBackend } from '@/lib/database/backend';
import { VIBES, MOODS, PURPOSES } from '@/lib/tools/presets';

interface Stats {
  totalGenerations: number;
  totalFavorites: number;
  totalShared: number;
  totalClicked: number;
  totalReferences: number;
  platformBreakdown: Record<string, number>;
  vibeBreakdown: Record<string, number>;
  moodBreakdown: Record<string, number>;
  purposeBreakdown: Record<string, number>;
  ratioBreakdown: Record<string, number>;
  sizeBreakdown: Record<string, number>;
  recentActivity: { date: string; count: number }[];
}

function idToLabel(
  id: string,
  list: readonly { id: string; label: string }[],
): string {
  return list.find((item) => item.id === id)?.label ?? id;
}

/** Sort a record by value descending, return top N entries */
function topEntries(
  record: Record<string, number>,
  limit = 10,
): [string, number][] {
  return Object.entries(record)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}

export default function StatisticsPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(async () => {
    const backend = getBrowserBackend();
    if (!backend) {
      setLoading(false);
      return;
    }

    try {
      // Fetch all generations
      const { data: generations } = await backend
        .from('generations')
        .select(
          'platform, format, ratio, width, height, vibes, moods, purpose, model, favorite, share_token, click_count, has_reference, s3_key, image_url, created_at',
        )
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      const items = (generations ?? []) as {
        platform: string;
        format: string;
        ratio: string;
        width: number;
        height: number;
        vibes: string[];
        moods: string[];
        purpose: string;
        model: string;
        favorite: boolean;
        share_token: string | null;
        click_count: number;
        has_reference: boolean;
        s3_key: string;
        image_url: string;
        created_at: string;
      }[];

      const platformBreakdown: Record<string, number> = {};
      const vibeBreakdown: Record<string, number> = {};
      const moodBreakdown: Record<string, number> = {};
      const purposeBreakdown: Record<string, number> = {};
      const ratioBreakdown: Record<string, number> = {};
      const sizeBreakdown: Record<string, number> = {};
      const dateMap: Record<string, number> = {};

      let totalFavorites = 0;
      let totalShared = 0;
      let totalClicked = 0;
      let totalReferences = 0;

      for (const item of items) {
        // Platform
        const pKey = item.platform || 'Unknown';
        platformBreakdown[pKey] = (platformBreakdown[pKey] || 0) + 1;

        // Vibes
        for (const v of item.vibes || []) {
          const label = idToLabel(v, VIBES);
          vibeBreakdown[label] = (vibeBreakdown[label] || 0) + 1;
        }

        // Moods
        for (const m of item.moods || []) {
          const label = idToLabel(m, MOODS);
          moodBreakdown[label] = (moodBreakdown[label] || 0) + 1;
        }

        // Purpose
        if (item.purpose) {
          const label = idToLabel(item.purpose, PURPOSES);
          purposeBreakdown[label] = (purposeBreakdown[label] || 0) + 1;
        }

        // Ratio
        if (item.ratio) {
          ratioBreakdown[item.ratio] = (ratioBreakdown[item.ratio] || 0) + 1;
        }

        // Social Media Size (Platform - Format · ratio · width×height)
        if (item.platform && item.format) {
          const sizeKey = `${item.platform} — ${item.format} · ${item.ratio} · ${item.width}×${item.height}`;
          sizeBreakdown[sizeKey] = (sizeBreakdown[sizeKey] || 0) + 1;
        }

        // Favorites, Shares, real click count, and references used
        if (item.favorite) totalFavorites++;
        if (item.share_token) totalShared++;
        totalClicked += item.click_count || 0;
        if (item.has_reference && item.s3_key) totalReferences++;

        // Daily activity - track real clicks per day
        if (item.click_count > 0) {
          const day = item.created_at?.slice(0, 10);
          if (day) {
            dateMap[day] = (dateMap[day] || 0) + item.click_count;
          }
        }
      }

      // Build recent activity (last 7 days)
      const recentActivity: { date: string; count: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        recentActivity.push({ date: key, count: dateMap[key] || 0 });
      }

      setStats({
        totalGenerations: items.length,
        totalFavorites,
        totalShared,
        totalClicked,
        totalReferences: totalReferences,
        platformBreakdown,
        vibeBreakdown,
        moodBreakdown,
        purposeBreakdown,
        ratioBreakdown,
        sizeBreakdown,
        recentActivity,
      });
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (loading) {
    return (
      <div>
        <PageHeader
          title="Statistics"
          description="Your generation analytics and content insights."
        />
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 size={24} className="animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!stats || stats.totalGenerations === 0) {
    return (
      <div>
        <PageHeader
          title="Statistics"
          description="Your generation analytics and content insights."
        />
        <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
          <BarChart3 size={32} className="mb-3 text-muted-foreground" />
          <h3 className="text-sm font-medium text-foreground">No data yet</h3>
          <p className="mt-1 max-w-[240px] text-xs text-muted-foreground">
            Generate images in Studio to see your analytics here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Statistics"
        description="Your generation analytics and content insights."
      />

      {/* Overview Cards */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <StatCard
          icon={BadgeCheck}
          label="Successful Generations"
          value={stats.totalGenerations}
          color="text-v-green"
          bgColor="bg-v-green/10"
        />
        <StatCard
          icon={HeartPlus}
          label="Favorites"
          value={stats.totalFavorites}
          color="text-v-amber"
          bgColor="bg-v-amber/10"
        />
        <StatCard
          icon={LockOpen}
          label="Unlocked"
          value={stats.totalShared}
          color="text-v-blue"
          bgColor="bg-v-blue/10"
        />
        <StatCard
          icon={MousePointerClick}
          label="Clicked"
          value={stats.totalClicked}
          color="text-v-red"
          bgColor="bg-v-red/10"
        />
        <StatCard
          icon={Blend}
          label="References Used"
          value={stats.totalReferences}
          color="text-v-teal"
          bgColor="bg-v-teal/10"
        />
      </div>

      {/* Activity Chart (last 7 days) */}
      <Card className="mb-6 gap-4 py-4">
        <CardHeader className="pb-0">
          <CardTitle className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
            <ChartLine className="h-3.5 w-3.5" />
            Last 7 Days - Clicks
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-2">
            {stats.recentActivity.map((day) => {
              const max = Math.max(
                ...stats.recentActivity.map((d) => d.count),
                1,
              );
              const height = Math.max((day.count / max) * 120, 4);
              const dayLabel = new Date(
                day.date + 'T00:00:00',
              ).toLocaleDateString('en-US', { weekday: 'short' });
              return (
                <div
                  key={day.date}
                  className="flex flex-1 flex-col items-center gap-1"
                >
                  <span className="text-[10px] font-medium tabular-nums text-muted-foreground">
                    {day.count || ''}
                  </span>
                  <div
                    className="w-full bg-primary transition-all"
                    style={{ height: `${height}px` }}
                  />
                  <span className="text-[10px] text-muted-foreground">
                    {dayLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Breakdowns - 2 column grid */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <BreakdownCard
          icon={MessagesSquare}
          title="Top 10 Platforms"
          entries={topEntries(stats.platformBreakdown)}
          total={stats.totalGenerations}
          color="text-muted-foreground"
        />
        <BreakdownCard
          icon={PencilRuler}
          title="Top 10 Social Media Sizes"
          entries={topEntries(stats.sizeBreakdown)}
          total={stats.totalGenerations}
          color="text-muted-foreground"
        />
        <BreakdownCard
          icon={Rocket}
          title="Top 10 Vibes"
          entries={topEntries(stats.vibeBreakdown)}
          total={stats.totalGenerations}
          color="text-muted-foreground"
        />
        <BreakdownCard
          icon={Star}
          title="Top 10 Moods"
          entries={topEntries(stats.moodBreakdown)}
          total={stats.totalGenerations}
          color="text-muted-foreground"
        />
      </div>

      {/* Purposes - full width */}
      <div className="grid grid-cols-1 gap-3">
        <BreakdownCard
          icon={Crosshair}
          title="Top 10 Purposes"
          entries={topEntries(stats.purposeBreakdown)}
          total={stats.totalGenerations}
          color="text-muted-foreground"
        />
      </div>
    </div>
  );
}

/* ── Stat Card ──────────────────────────────────────────── */

function StatCard({
  icon: Icon,
  label,
  value,
  color,
  bgColor,
}: {
  icon: React.FC<{ size?: number; className?: string }>;
  label: string;
  value: number;
  color: string;
  bgColor: string;
}) {
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="pb-0">
        <CardTitle className="text-sm font-normal text-muted-foreground">
          {label}
        </CardTitle>
        <CardAction>
          <div
            className={`flex h-7 w-7 items-center justify-center ${bgColor}`}
          >
            <Icon size={14} className={color} />
          </div>
        </CardAction>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-semibold tabular-nums leading-none tracking-tight text-foreground">
          {value.toLocaleString()}
        </div>
      </CardContent>
    </Card>
  );
}

/* ── Breakdown Card ─────────────────────────────────────── */

function BreakdownCard({
  icon: Icon,
  title,
  entries,
  total,
}: {
  icon: React.FC<{ size?: number; className?: string }>;
  title: string;
  entries: [string, number][];
  total: number;
  color: string;
}) {
  return (
    <Card className="gap-4 py-4">
      <CardHeader className="pb-0">
        <CardTitle className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
          <Icon size={14} />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={`empty-${i}`} className="space-y-1">
                <div className="h-3 w-24 bg-secondary" />
                <div className="h-1.5 w-full bg-secondary" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            {entries.map(([name, count]) => {
              const pct = total > 0 ? (count / total) * 100 : 0;
              return (
                <div key={name}>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[12px] font-medium text-foreground">
                      {name}
                    </span>
                    <span className="text-[12px] tabular-nums text-muted-foreground">
                      {count}{' '}
                      <span className="text-muted-foreground/60">
                        ({Math.round(pct)}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-secondary">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
