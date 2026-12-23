import { Metadata } from 'next';
import { headers } from 'next/headers';
import { getBackend } from '@/lib/database/backend';
import SharePageClient from './client';

interface Props {
  params: Promise<{ token: string }>;
}

const SHARE_COLUMNS =
  'id, platform, format, ratio, width, height, llm_prompt, vibes, moods, purpose, s3_key, image_url';

async function getGeneration(token: string) {
  const backend = getBackend();
  const { data } = await backend
    .from('generations')
    .select(SHARE_COLUMNS)
    .eq('private_share_token', token)
    .is('deleted_at', null)
    .single();
  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { token } = await params;
  const gen = await getGeneration(token);

  if (!gen) {
    return { title: 'Not Found - Monica' };
  }

  const title = `${gen.platform} ${gen.format} - Monica`;
  const description = gen.llm_prompt
    ? gen.llm_prompt.slice(0, 160)
    : 'AI product photography by Monica';

  // Build absolute URL for OG images - social crawlers require full URLs
  const headersList = await headers();
  const host = headersList.get('host') || 'monica.babysea.live';
  const proto = headersList.get('x-forwarded-proto') || 'https';
  const baseUrl = `${proto}://${host}`;
  const imageUrl = `${baseUrl}/api/image/${gen.id}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: imageUrl
        ? [{ url: imageUrl, width: gen.width, height: gen.height }]
        : [],
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: imageUrl ? [imageUrl] : [],
    },
  };
}

export default async function SharePage({ params }: Props) {
  const { token } = await params;
  const gen = await getGeneration(token);

  if (!gen) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="text-lg font-semibold text-foreground">Not Found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This share link has expired or doesn't exist.
          </p>
        </div>
      </div>
    );
  }

  // Use the permanent proxy URL - works as long as image is unlocked
  const imageUrl = `/api/image/${gen.id}`;

  return (
    <SharePageClient
      imageUrl={imageUrl}
      platform={gen.platform}
      format={gen.format}
      ratio={gen.ratio}
      width={gen.width}
      height={gen.height}
      prompt={gen.llm_prompt}
      vibes={gen.vibes || []}
      moods={gen.moods || []}
      purpose={gen.purpose}
    />
  );
}
