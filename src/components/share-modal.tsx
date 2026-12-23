'use client';

import { useState, useEffect } from 'react';
import {
  X,
  Link2,
  Check,
  Copy,
  Loader2,
  Shapes,
  Share2,
  Lock,
  LockOpen,
  Globe,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/toast';
import {
  IconFacebook,
  IconInstagram,
  IconLinkedIn,
  IconPinterest,
  IconSnapchat,
  IconTikTok,
  IconX,
  IconYouTube,
} from '@/components/icons';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from '@/components/ui/tooltip';

interface ShareModalProps {
  /** DB generation id - required for creating share links */
  generationId: string;
  /** Direct image URL (presigned S3 or Runway CDN) for download */
  imageUrl: string;
  /** Platform name, e.g. "Instagram" */
  platform: string;
  /** Format name, e.g. "Portrait Post" */
  format: string;
  /** Creative brief for AI caption generation */
  vibes: string[];
  moods: string[];
  purpose: string;
  /** Optional user prompt/product description */
  userPrompt?: string;
  /** Whether the image is currently unlocked (has share_token) */
  isUnlocked: boolean;
  /** Toggle lock/unlock - parent handles the API call */
  onToggleLock: () => void;
  /** Called when AI caption is generated - parent can auto-save to notes */
  onCaptionGenerated?: (caption: string) => void;
  /** Callback to close the modal */
  onClose: () => void;
}

type ShareTarget =
  | 'link'
  | 'x'
  | 'facebook'
  | 'linkedin'
  | 'pinterest'
  | 'instagram'
  | 'tiktok'
  | 'snapchat'
  | 'youtube'
  | 'native'
  | 'download';

const SHARE_PLATFORMS: {
  id: ShareTarget;
  label: string;
  icon: React.FC<React.SVGProps<SVGSVGElement>> | typeof X;
  /** true = opens a share URL with the link; false = download + copy flow */
  hasWebShare: boolean;
  color: string;
}[] = [
  {
    id: 'facebook',
    label: 'Facebook',
    icon: IconFacebook,
    hasWebShare: true,
    color: 'hover:border-v-blue',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    icon: IconInstagram,
    hasWebShare: false,
    color: 'hover:border-v-bright-purple',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    icon: IconLinkedIn,
    hasWebShare: true,
    color: 'hover:border-v-blue',
  },
  {
    id: 'pinterest',
    label: 'Pinterest',
    icon: IconPinterest,
    hasWebShare: true,
    color: 'hover:border-v-red',
  },
  {
    id: 'snapchat',
    label: 'Snapchat',
    icon: IconSnapchat,
    hasWebShare: false,
    color: 'hover:border-v-amber',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    icon: IconTikTok,
    hasWebShare: false,
    color: 'hover:border-v-bright-black',
  },
  {
    id: 'x',
    label: 'X',
    icon: IconX,
    hasWebShare: true,
    color: 'hover:border-v-bright-black',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    icon: IconYouTube,
    hasWebShare: false,
    color: 'hover:border-v-red',
  },
];

function buildShareUrl(
  target: ShareTarget,
  shareUrl: string,
  caption: string,
): string {
  const encoded = encodeURIComponent(shareUrl);
  const text = encodeURIComponent(caption);

  switch (target) {
    case 'x':
      return `https://x.com/intent/tweet?text=${text}&url=${encoded}`;
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${encoded}`;
    case 'linkedin':
      return `https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`;
    case 'pinterest':
      return `https://pinterest.com/pin/create/button/?url=${encoded}&description=${text}`;
    default:
      return '';
  }
}

export function ShareModal({
  generationId,
  imageUrl,
  platform,
  format,
  vibes,
  moods,
  purpose,
  userPrompt,
  isUnlocked,
  onToggleLock,
  onCaptionGenerated,
  onClose,
}: ShareModalProps) {
  const { toast } = useToast();
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [publicCopied, setPublicCopied] = useState(false);
  const [captionCopied, setCaptionCopied] = useState(false);
  const [hasNativeShare] = useState(
    () => typeof navigator !== 'undefined' && !!navigator.share,
  );

  // AI caption state
  const [caption, setCaption] = useState('');
  const [captionLoading, setCaptionLoading] = useState(true);
  const [captionQuotaReached, setCaptionQuotaReached] = useState(false);

  const fallbackCaption = `Check out this ${platform} ${format} I created with Monica ✨ #AIPhotography #ProductPhotography`;

  // Create share link on modal open
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetch('/api/share', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ generationId }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && data.url) {
          setShareUrl(data.url);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [generationId]);

  // Generate AI caption on modal open
  useEffect(() => {
    let cancelled = false;
    setCaptionLoading(true);

    fetch('/api/caption', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        platform,
        format,
        vibes,
        moods,
        purpose,
        prompt: userPrompt,
        generationId,
      }),
    })
      .then(async (r) => {
        const data = await r.json();
        if (!cancelled && r.status === 429) {
          setCaptionQuotaReached(true);
          setCaption('');
        } else if (!cancelled && data.caption) {
          setCaption(data.caption);
          onCaptionGenerated?.(data.caption);
        } else if (!cancelled) {
          setCaption(fallbackCaption);
        }
      })
      .catch(() => {
        if (!cancelled) setCaption(fallbackCaption);
      })
      .finally(() => {
        if (!cancelled) setCaptionLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [platform, format, vibes, moods, purpose, userPrompt, fallbackCaption]);

  const activeCaption = caption || fallbackCaption;

  const copyLink = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const regenerateLink = async () => {
    setRegenerating(true);
    try {
      const res = await fetch('/api/share/regenerate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ generationId }),
      });
      const data = await res.json();
      if (data.url) {
        setShareUrl(data.url);
        toast('Private link regenerated. Old link no longer works.');
      }
    } catch {
      // silent
    } finally {
      setRegenerating(false);
    }
  };

  const publicLink =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/image/${generationId}`
      : `/api/image/${generationId}`;

  const copyPublicLink = async () => {
    await navigator.clipboard.writeText(publicLink);
    setPublicCopied(true);
    setTimeout(() => setPublicCopied(false), 2000);
  };

  const copyCaption = async () => {
    await navigator.clipboard.writeText(activeCaption);
    setCaptionCopied(true);
    setTimeout(() => setCaptionCopied(false), 2000);
  };

  const downloadImage = async () => {
    try {
      const res = await fetch(imageUrl);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = `monica-${generationId}.png`;
      a.click();
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(imageUrl, '_blank');
    }
  };

  const handlePlatformClick = async (target: ShareTarget) => {
    const p = SHARE_PLATFORMS.find((pl) => pl.id === target);
    if (!p) return;

    if (p.hasWebShare && isUnlocked) {
      // Open the platform's share dialog with the permanent public link
      const url = buildShareUrl(target, publicLink, activeCaption);
      if (url) {
        window.open(url, '_blank', 'width=600,height=500,noopener,noreferrer');
      }
    } else {
      // Download + copy caption flow for Instagram, TikTok, Snapchat, YouTube
      await downloadImage();
      await navigator.clipboard.writeText(activeCaption);
      toast(
        `Image downloaded & caption copied! Open ${p.label} and paste to share.`,
      );
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share || !isUnlocked) return;
    try {
      await navigator.share({
        title: `${platform} ${format} - Monica`,
        text: activeCaption,
        url: publicLink,
      });
    } catch {
      // User cancelled or not supported
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={true}
        className="max-w-lg gap-0 overflow-hidden border-border bg-card p-0"
      >
        {/* Header */}
        <DialogHeader className="border-b border-border px-4 py-3">
          <DialogTitle className="flex items-center gap-2 text-sm">
            <Share2 size={14} className="text-primary" />
            Share to Social Media
          </DialogTitle>
        </DialogHeader>

        {/* Private Link */}
        <div className="border-b border-border px-4 py-3">
          <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Private Link
          </label>
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="flex w-0 flex-1 items-center gap-2 overflow-hidden border border-input bg-background px-3 py-2 text-xs text-muted-foreground">
              {loading ? (
                <Loader2
                  size={12}
                  className="animate-spin shrink-0 text-muted-foreground"
                />
              ) : (
                <Link2 size={12} className="shrink-0 text-muted-foreground" />
              )}
              <span className="truncate">
                {loading
                  ? 'Creating private link…'
                  : shareUrl || 'Private link unavailable'}
              </span>
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={copyLink}
                  disabled={!shareUrl}
                  aria-label="Copy link"
                >
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {copied ? 'Copied!' : 'Copy link'}
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={regenerateLink}
                  disabled={!shareUrl || regenerating}
                  aria-label="Regenerate private link"
                  className="border-v-purple/30 bg-v-purple/10 text-v-purple hover:bg-v-purple/20"
                >
                  <RefreshCw
                    size={13}
                    className={cn(regenerating && 'animate-spin')}
                  />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                Regenerate link (old link stops working)
              </TooltipContent>
            </Tooltip>
          </div>
          <p className="mt-1 text-[10px] text-muted-foreground">
            For preview only. Regenerate to invalidate old link. Use Public Link
            for social media sharing.
          </p>
        </div>

        {/* Public Link (permanent, lock/unlock) */}
        <div className="border-b border-border px-4 py-3">
          <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Public Link (Permanent)
          </label>
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="flex w-0 flex-1 items-center gap-2 overflow-hidden border border-input bg-background px-3 py-2 text-xs text-muted-foreground">
              <Globe size={12} className="shrink-0 text-muted-foreground" />
              <span className="block truncate">
                {isUnlocked
                  ? publicLink
                  : 'Locked — unlock to get a permanent link'}
              </span>
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={copyPublicLink}
                  disabled={!isUnlocked}
                  aria-label="Copy public link"
                >
                  {publicCopied ? <Check size={13} /> : <Copy size={13} />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {publicCopied ? 'Copied!' : 'Copy public link'}
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={onToggleLock}
                  aria-label={isUnlocked ? 'Lock image' : 'Unlock image'}
                  className={cn(
                    isUnlocked
                      ? 'border-v-blue/30 bg-v-blue/10 text-v-blue hover:bg-v-blue/20'
                      : 'border-v-green/30 bg-v-green/10 text-v-green hover:bg-v-green/20',
                  )}
                >
                  {isUnlocked ? <LockOpen size={13} /> : <Lock size={13} />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                {isUnlocked
                  ? 'Click to lock, revokes public access'
                  : 'Click to unlock, makes image publicly accessible'}
              </TooltipContent>
            </Tooltip>
          </div>
          <p className="mt-1 text-[10px] text-muted-foreground">
            {isUnlocked
              ? 'Anyone with this link can view the image. Social media embeds will work.'
              : 'Image is locked. Unlock to generate a permanent public URL for social media.'}
          </p>
        </div>

        {/* Platform Buttons - 2 columns */}
        <div className="border-b border-border px-4 py-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* One-Click Share */}
            <div>
              <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                One-Click Share
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {SHARE_PLATFORMS.filter((p) => p.hasWebShare).map((p) => {
                  const Icon = p.icon;
                  const disabled = !isUnlocked;
                  return (
                    <Tooltip key={p.id}>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handlePlatformClick(p.id)}
                          disabled={disabled}
                          className={cn(
                            !disabled &&
                              `text-muted-foreground hover:text-foreground ${p.color}`,
                          )}
                        >
                          <Icon className="!h-4 !w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{p.label}</TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">
                Opens share dialog with your link & caption.
              </p>
            </div>

            {/* Download + Paste */}
            <div>
              <label className="mb-1.5 block text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Download + Paste
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {SHARE_PLATFORMS.filter((p) => !p.hasWebShare).map((p) => {
                  const Icon = p.icon;
                  return (
                    <Tooltip key={p.id}>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handlePlatformClick(p.id)}
                          className={cn(
                            `text-muted-foreground hover:text-foreground ${p.color}`,
                          )}
                        >
                          <Icon className="!h-4 !w-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{p.label}</TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
              <p className="mt-1 text-[10px] text-muted-foreground">
                Open app and paste your image & caption.
              </p>
            </div>
          </div>
        </div>

        {/* Caption Preview */}
        <div className="border-b border-border px-4 py-3">
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              {captionQuotaReached
                ? 'Caption [Quota Reached]'
                : 'Caption [AI Generated]'}
            </label>
            {!captionQuotaReached && (
              <Button
                variant="ghost"
                size="xs"
                onClick={copyCaption}
                disabled={captionLoading}
                className="gap-1 text-[10px] text-muted-foreground"
              >
                {captionCopied ? (
                  <>
                    <Check size={11} /> Copied
                  </>
                ) : (
                  <>
                    <Copy size={11} /> Copy caption
                  </>
                )}
              </Button>
            )}
          </div>
          <div className="border border-input bg-background px-3 py-2 text-xs leading-relaxed text-muted-foreground">
            {captionQuotaReached ? (
              <span className="text-v-amber">
                Free tier limit reached (20/20 images). Upgrade to unlock AI
                captions.
              </span>
            ) : captionLoading ? (
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <Loader2 size={11} className="animate-spin" />
                Writing caption with Nova…
              </span>
            ) : (
              activeCaption
            )}
          </div>
        </div>

        {/* Footer actions */}
        <DialogFooter className="px-4 py-3">
          {hasNativeShare && (
            <Button
              onClick={handleNativeShare}
              disabled={!isUnlocked}
              size="sm"
              className="gap-1.5"
            >
              <Shapes size={12} />
              Share…
            </Button>
          )}
          <div className="flex-1" />
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
