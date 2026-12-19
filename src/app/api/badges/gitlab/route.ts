import { NextResponse } from 'next/server';
import { getPipelineBadge } from '@/lib/tools/gitlab-badges';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    return NextResponse.json(await getPipelineBadge(), {
      headers: { 'cache-control': 'public, max-age=60, s-maxage=300' },
    });
  } catch (error) {
    console.error('[badges] GitLab pipeline status request failed.', error);
    return NextResponse.json(
      {
        schemaVersion: 1,
        label: 'GitLabCI',
        message: 'unavailable',
        color: 'e05d44',
        isError: true,
      },
      { headers: { 'cache-control': 'no-store' } },
    );
  }
}
