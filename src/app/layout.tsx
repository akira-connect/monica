import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { AuthCodeExchanger } from '@/components/auth-code-exchanger';
import { TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

const title = 'Monica';
const description =
  'Zero-effort AI product photography with agentic prompt engineering and captions, social media and marketplace-ready sizes, image access control, and frontier model auto-routing.';
const socialImageUrl = 'https://cdn.babysea.live/assets/oss/monica-card.png';

export const metadata: Metadata = {
  metadataBase: new URL('https://monica.babysea.live'),
  applicationName: title,
  title: {
    default: `${title}: Zero-Effort AI Product Photography`,
    template: `%s | ${title}`,
  },
  description,
  keywords: [
    'monica',
    'ai-product-photography',
    'social-media',
    'marketplace',
    'aws-amplify',
    'amazon-bedrock',
    'generative-ai',
    'open-source',
  ],
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/favicon/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    shortcut: '/favicon/favicon.ico',
    apple: '/favicon/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    title,
    statusBarStyle: 'black-translucent',
  },
  openGraph: {
    title: `${title}: Zero-Effort AI Product Photography`,
    description,
    images: [
      {
        alt: title,
        height: 630,
        url: socialImageUrl,
        width: 1200,
      },
    ],
    siteName: title,
    type: 'website',
    url: '/',
  },
  robots: {
    follow: true,
    index: true,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${title}: Zero-Effort AI Product Photography`,
    description,
    images: [socialImageUrl],
  },
  other: {
    'msapplication-TileColor': '#000000',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`dark ${GeistSans.variable} ${GeistMono.variable}`}
    >
      <head>
        <link
          rel="alternate"
          type="text/plain"
          href="https://monica.babysea.live/llms.txt"
          title="LLM Context"
        />
        <link
          rel="alternate"
          type="application/json"
          href="https://monica.babysea.live/agent-capabilities.json"
          title="Agent Capabilities"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'SoftwareApplication',
              name: 'Monica',
              description,
              url: 'https://monica.babysea.live',
              applicationCategory: 'PhotographyApplication',
              operatingSystem: 'Web',
              offers: {
                '@type': 'Offer',
                price: '0',
                priceCurrency: 'USD',
                description: 'Free tier: 20 AI-generated product photos',
              },
              author: {
                '@type': 'Organization',
                name: 'BabySea, Inc.',
                url: 'https://babysea.ai',
              },
              license: 'https://www.apache.org/licenses/LICENSE-2.0',
              codeRepository: 'https://github.com/akira-connect/monica',
              programmingLanguage: ['TypeScript', 'SQL'],
              runtimePlatform: 'AWS Amplify Gen 3',
              keywords:
                'ai product photography, social media, marketplace, aws amplify, amazon bedrock, generative ai, open source',
            }),
          }}
        />
      </head>
      <body className="font-sans antialiased">
        <TooltipProvider>
          <AuthCodeExchanger />
          {children}
        </TooltipProvider>
      </body>
    </html>
  );
}
