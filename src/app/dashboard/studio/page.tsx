'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { PageHeader } from '@/components/page-header';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { getBrowserBackend } from '@/lib/database/backend';
import { VIBES, MOODS, PURPOSES, TEMPLATES } from '@/lib/tools/presets';
import type {
  VibeId,
  MoodId,
  PurposeId,
  TemplateId,
} from '@/lib/tools/presets';
import {
  IconFacebook,
  IconInstagram,
  IconLinkedIn,
  IconMarketplace,
  IconPinterest,
  IconSnapchat,
  IconTikTok,
  IconX,
  IconYouTube,
} from '@/components/icons';
import {
  Sparkles,
  Upload,
  ChevronDown,
  Type,
  X,
  Check,
  Image as ImageIcon,
  Download,
  Loader2,
  Copy,
  ClipboardCheck,
  ExternalLink,
  FolderOpen,
  Heart,
} from 'lucide-react';
import { downloadImage, downloadAllAsZip } from '@/lib/storage/download';
import { PixelLoader } from '@/components/pixel-loader';

const PLATFORM_ICONS: Record<
  string,
  React.FC<React.SVGProps<SVGSVGElement>>
> = {
  Facebook: IconFacebook,
  Instagram: IconInstagram,
  LinkedIn: IconLinkedIn,
  Pinterest: IconPinterest,
  Snapchat: IconSnapchat,
  TikTok: IconTikTok,
  X: IconX,
  YouTube: IconYouTube,
};

/** Social media platforms (have their own icons). Anything else gets Marketplace icon. */
function getPlatformIcon(
  platform: string,
): React.FC<React.SVGProps<SVGSVGElement>> {
  return PLATFORM_ICONS[platform] ?? IconMarketplace;
}

export default function StudioPage() {
  // ── Restore persisted form state from sessionStorage ──
  const saved = (() => {
    try {
      const raw = sessionStorage.getItem('monica:studio');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const [prompt, setPrompt] = useState(saved?.prompt ?? '');
  const [promptOpen, setPromptOpen] = useState(saved?.promptOpen ?? false);
  const [uploadOpen, setUploadOpen] = useState(saved?.uploadOpen ?? false);
  const [selectedVibes, setSelectedVibes] = useState<VibeId[]>(
    saved?.vibes ?? [],
  );
  const [selectedMoods, setSelectedMoods] = useState<MoodId[]>(
    saved?.moods ?? [],
  );
  const [selectedPurpose, setSelectedPurpose] = useState<PurposeId | null>(
    saved?.purpose ?? null,
  );
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId | null>(
    saved?.template ?? null,
  );
  const [uploadedImage, setUploadedImage] = useState<string | null>(
    saved?.refImage ?? null,
  );
  const [refPickerOpen, setRefPickerOpen] = useState(false);
  const [refItems, setRefItems] = useState<
    { id: string; name: string; s3_key: string; downloadUrl: string }[]
  >([]);
  const [refLoading, setRefLoading] = useState(false);
  const [refImageLoading, setRefImageLoading] = useState(false);
  const [variations, setVariations] = useState<number>(saved?.variations ?? 1);
  const [variationMode, setVariationMode] = useState<'product' | 'explore'>(
    saved?.variationMode ?? 'product',
  );

  const [generatedResults, setGeneratedResults] = useState<string[]>([]);
  const [generatedPrompts, setGeneratedPrompts] = useState<string[]>([]);
  const [generatedIds, setGeneratedIds] = useState<(string | null)[]>([]);
  const [generatedMeta, setGeneratedMeta] = useState<
    {
      platform: string;
      format: string;
      ratio: string;
      width: number;
      height: number;
    }[]
  >([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [resultsLoading, setResultsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quotaReached, setQuotaReached] = useState(false);

  // ── Persist form state to sessionStorage ──
  useEffect(() => {
    try {
      // Reference images are stored as data URLs (converted on upload)
      // or S3 presigned URLs (from references picker). Both are persistable.
      const data = {
        prompt,
        promptOpen,
        uploadOpen,
        vibes: selectedVibes,
        moods: selectedMoods,
        purpose: selectedPurpose,
        template: selectedTemplate,
        refImage: uploadedImage,
        variations,
        variationMode,
      };
      sessionStorage.setItem('monica:studio', JSON.stringify(data));
    } catch {
      // storage full or unavailable - non-critical
    }
  }, [
    prompt,
    promptOpen,
    uploadOpen,
    selectedVibes,
    selectedMoods,
    selectedPurpose,
    selectedTemplate,
    uploadedImage,
    variations,
    variationMode,
  ]);

  // Check quota on mount
  useEffect(() => {
    const checkQuota = async () => {
      const backend = getBrowserBackend();
      if (!backend) return;
      try {
        const { count } = await backend
          .from('generations')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'succeeded');
        if ((count ?? 0) >= 20) {
          setQuotaReached(true);
        }
      } catch {
        // silent
      }
    };
    checkQuota();
  }, []);

  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [favorites, setFavorites] = useState<boolean[]>([]);

  const toggleFavorite = async (index: number) => {
    const id = generatedIds[index];
    if (!id) return;
    const current = favorites[index] ?? false;
    setFavorites((prev) => {
      const next = [...prev];
      next[index] = !current;
      return next;
    });
    const backend = getBrowserBackend();
    if (backend) {
      await backend
        .from('generations')
        .update({ favorite: !current })
        .eq('id', id);
    }
  };

  // Dropdowns
  const [templateOpen, setTemplateOpen] = useState(false);

  // Track active polling to avoid duplicate polls and enable cleanup on unmount
  const activePolls = useRef<Set<string>>(new Set());
  const unmounted = useRef(false);

  useEffect(() => {
    return () => {
      unmounted.current = true;
    };
  }, []);

  /**
   * Poll a single generation via the unified poll-and-advance endpoint.
   * Loops every 3s until the task is terminal (succeeded/failed/cancelled)
   * or the component unmounts.
   */
  const pollGeneration = useCallback(async (genId: string, index: number) => {
    if (activePolls.current.has(genId)) return; // already polling
    activePolls.current.add(genId);

    try {
      for (let attempt = 0; attempt < 40; attempt++) {
        if (unmounted.current) return;

        try {
          const res = await fetch(
            `/api/generate/poll?id=${encodeURIComponent(genId)}`,
          );
          const data = await res.json();

          if (unmounted.current) return;

          if (data.status === 'succeeded' && data.url) {
            setGeneratedResults((prev) => {
              const next = [...prev];
              next[index] = data.url;
              return next;
            });
            return; // done
          }

          if (data.status === 'failed' || data.status === 'cancelled') {
            setError(
              (prev) =>
                (prev ? prev + '; ' : '') + (data.error || 'Generation failed'),
            );
            return;
          }

          // Still pending - wait 3s and retry
        } catch {
          // Network hiccup - retry on next iteration
        }

        await new Promise((r) => setTimeout(r, 3000));
      }

      // Timed out after ~120s
      setError(
        (prev) => (prev ? prev + '; ' : '') + 'Generation timed out, try again',
      );
    } finally {
      activePolls.current.delete(genId);
    }
  }, []);

  /**
   * Load latest generation batch on mount.
   * If any rows have status='pending', resume polling them automatically.
   * This is the key recovery mechanism
   * flow_runs persistence that resumes polling on page load.
   */
  const loadLatestGenerations = useCallback(async () => {
    const backend = getBrowserBackend();
    if (!backend) return;
    try {
      // Check for pending/processing generations first (recovery path)
      const { data: pending } = await backend
        .from('generations')
        .select(
          'id, llm_prompt, platform, format, ratio, width, height, favorite, status, created_at',
        )
        .in('status', ['pending', 'processing'])
        .order('created_at', { ascending: true });

      if (pending?.length) {
        // We have in-progress tasks - show them and resume polling
        const prompts = pending.map(
          (g: { llm_prompt: string }) => g.llm_prompt,
        );
        const ids = pending.map((g: { id: string }) => g.id);
        const meta = pending.map(
          (g: {
            platform: string;
            format: string;
            ratio: string;
            width: number;
            height: number;
          }) => ({
            platform: g.platform,
            format: g.format,
            ratio: g.ratio,
            width: g.width,
            height: g.height,
          }),
        );
        // Show placeholder results for pending items
        setGeneratedResults(pending.map(() => ''));
        setGeneratedPrompts(prompts);
        setGeneratedIds(ids);
        setGeneratedMeta(meta);
        setFavorites(pending.map(() => false));
        setIsGenerating(true);
        setResultsLoading(false);

        // Resume polling each pending generation
        await Promise.all(
          pending.map((g: { id: string }, i: number) =>
            pollGeneration(g.id, i),
          ),
        );
        // Polling done - mark generating as false
        if (!unmounted.current) setIsGenerating(false);
        return;
      }

      // No pending - load the latest succeeded batch (original behaviour)
      const { data: latest } = await backend
        .from('generations')
        .select('created_at')
        .eq('status', 'succeeded')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(1);

      // Also check legacy rows (status='') that were created before migration
      const { data: latestLegacy } = await backend
        .from('generations')
        .select('created_at')
        .eq('status', '')
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(1);

      // Pick the most recent between new-status and legacy rows
      const latestRow = [...(latest || []), ...(latestLegacy || [])].sort(
        (a, b) =>
          new Date((b as { created_at: string }).created_at).getTime() -
          new Date((a as { created_at: string }).created_at).getTime(),
      )[0] as { created_at: string } | undefined;

      if (!latestRow) return;

      // Load all generations from the same batch (same minute)
      const batchMinute = latestRow.created_at.slice(0, 16);
      const { data } = await backend
        .from('generations')
        .select(
          'id, s3_key, image_url, llm_prompt, platform, format, ratio, width, height, favorite, status, created_at',
        )
        .gte('created_at', `${batchMinute}:00`)
        .lte('created_at', `${batchMinute}:59.999999`)
        .in('status', ['succeeded', '']) // succeeded + legacy rows
        .is('deleted_at', null)
        .order('created_at', { ascending: true });
      if (data?.length) {
        const urls = data.map((g: { s3_key: string; image_url: string }) =>
          g.s3_key
            ? `/api/image?key=${encodeURIComponent(g.s3_key)}`
            : g.image_url,
        );
        const prompts = data.map((g: { llm_prompt: string }) => g.llm_prompt);
        const ids = data.map((g: { id: string }) => g.id);
        const meta = data.map(
          (g: {
            platform: string;
            format: string;
            ratio: string;
            width: number;
            height: number;
          }) => ({
            platform: g.platform,
            format: g.format,
            ratio: g.ratio,
            width: g.width,
            height: g.height,
          }),
        );
        const favs = data.map((g: { favorite: boolean }) => !!g.favorite);
        setGeneratedResults(urls);
        setGeneratedPrompts(prompts);
        setGeneratedIds(ids);
        setGeneratedMeta(meta);
        setFavorites(favs);
      }
    } catch {
      // silent - first visit or not signed in
    } finally {
      setResultsLoading(false);
    }
  }, [pollGeneration]);

  useEffect(() => {
    loadLatestGenerations();
  }, [loadLatestGenerations]);

  // Visibility change handler:
  // When a hidden tab becomes visible, immediately re-check for pending
  // tasks and resume polling. This handles the case where the user
  // switches tabs during generation and comes back.
  useEffect(() => {
    const handleVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        activePolls.current.size === 0
      ) {
        loadLatestGenerations();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibility);
  }, [loadLatestGenerations]);

  // Queue kicker (Sherin's GenerationQueueKicker pattern):
  // POST /api/generate/process every 10s while generating.
  // This ensures the server-side worker keeps running even if cron
  // hasn't fired yet. Prevents the case where a user stays on the
  // page but polling alone doesn't advance the task (e.g. because
  // another worker has a stale lease).
  useEffect(() => {
    if (!isGenerating) return;
    let kickInFlight = false;
    const interval = setInterval(async () => {
      if (kickInFlight || unmounted.current) return;
      kickInFlight = true;
      try {
        await fetch('/api/generate/process', { method: 'POST' });
      } catch {
        // silent - kicker is best-effort
      } finally {
        kickInFlight = false;
      }
    }, 10_000);
    // Fire immediately on mount too
    fetch('/api/generate/process', { method: 'POST' }).catch(() => {});
    return () => clearInterval(interval);
  }, [isGenerating]);

  const toggleVibe = (id: VibeId) => {
    setSelectedVibes((prev) => {
      if (prev.includes(id)) return prev.filter((v) => v !== id);
      if (prev.length >= 2) return [prev[1], id]; // max 2, replace oldest
      return [...prev, id];
    });
  };

  const toggleMood = (id: MoodId) => {
    setSelectedMoods((prev) => {
      if (prev.includes(id)) return prev.filter((m) => m !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const canGenerate =
    selectedVibes.length > 0 &&
    selectedMoods.length > 0 &&
    selectedPurpose !== null &&
    selectedTemplate !== null;

  const selectedTemplateData = TEMPLATES.find((t) => t.id === selectedTemplate);

  // Save uploaded image to References (S3 + DB) in background
  const _saveToReferences = async (file: File) => {
    try {
      const res = await fetch('/api/references', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: file.name,
          contentType: file.type || 'image/png',
          sizeBytes: file.size,
          source: 'studio',
        }),
      });
      if (!res.ok) return;
      const { uploadUrl } = await res.json();
      await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type || 'image/png' },
        body: file,
      });
    } catch {
      // Silent - reference save is best-effort
    }
  };

  // Fetch references for the picker (filter to supported image types)
  const STUDIO_SUPPORTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

  const openRefPicker = async () => {
    setRefPickerOpen(true);
    setRefLoading(true);
    try {
      const res = await fetch('/api/references');
      if (res.ok) {
        const data = await res.json();
        // Only show references with supported formats and valid download URLs
        const supported = (data.items || []).filter(
          (r: { content_type: string; downloadUrl: string }) =>
            STUDIO_SUPPORTED_TYPES.includes(r.content_type) && !!r.downloadUrl,
        );
        setRefItems(supported);
      }
    } catch {
      // silent
    } finally {
      setRefLoading(false);
    }
  };

  // Auto-detect mode based on inputs
  const _detectedMode = uploadedImage ? 'image-to-image' : 'text-to-image';

  // Convert a blob URL to a base64 data URI so the server can forward it to Runway
  const blobToDataUrl = async (blobUrl: string): Promise<string> => {
    const res = await fetch(blobUrl);
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleGenerate = async () => {
    if (!canGenerate || !selectedTemplateData) return;

    setIsGenerating(true);
    setError(null);
    setGeneratedPrompts([]);
    setGeneratedResults([]);
    setGeneratedIds([]);
    setGeneratedMeta([]);
    setFavorites([]);

    try {
      // The uploaded image is already a data URL (converted on upload) or
      // an S3 presigned URL (from references picker). For S3 URLs, convert
      // to data URL so the server can forward it to Runway.
      let imageDataUrl: string | undefined;
      if (uploadedImage) {
        if (uploadedImage.startsWith('data:')) {
          imageDataUrl = uploadedImage;
        } else {
          imageDataUrl = await blobToDataUrl(uploadedImage);
        }
      }

      // Phase 1: Build prompts + kick off Runway tasks + persist to DB
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim() || undefined,
          vibes: selectedVibes,
          moods: selectedMoods,
          purpose: selectedPurpose ?? undefined,
          platform: selectedTemplateData.platform,
          format: selectedTemplateData.format,
          ratio: selectedTemplateData.ratio,
          width: selectedTemplateData.width,
          height: selectedTemplateData.height,
          hasImage: !!uploadedImage,
          imageDataUrl,
          variations,
          variationMode,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(
          (data as { error?: string }).error || `Server error (${res.status})`,
        );
      }

      const data = await res.json();
      if (data.error) throw new Error(data.error);

      // Show prompts immediately
      if (data.prompts) setGeneratedPrompts(data.prompts);

      // The API now returns `generations` (persisted rows) instead of `tasks`
      const generations = data.generations as {
        id: string;
        taskId: string;
        index: number;
        model: string;
      }[];
      if (!generations?.length) {
        throw new Error('No generation tasks were created');
      }

      // Set up placeholder results and IDs
      const sortedGens = [...generations].sort((a, b) => a.index - b.index);
      setGeneratedResults(sortedGens.map(() => ''));
      setGeneratedIds(sortedGens.map((g) => g.id || null));
      setGeneratedMeta(
        sortedGens.map(() => ({
          platform: selectedTemplateData.platform,
          format: selectedTemplateData.format,
          ratio: selectedTemplateData.ratio,
          width: selectedTemplateData.width,
          height: selectedTemplateData.height,
        })),
      );
      setFavorites(sortedGens.map(() => false));

      // Phase 2: Poll each generation via the unified poll-and-advance endpoint
      // Even if the user navigates away, the DB rows persist and polling
      // resumes on next mount via loadLatestGenerations().
      await Promise.all(sortedGens.map((gen, i) => pollGeneration(gen.id, i)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex min-h-full min-w-0 flex-col gap-6 lg:flex-row">
      {/* LEFT: Setup Panel - 50% */}
      <div
        className={cn(
          'flex w-full min-w-0 flex-col lg:w-1/2 lg:shrink-0',
          isGenerating && 'pointer-events-none opacity-60',
        )}
      >
        <PageHeader
          title="Studio"
          description="Create product photos. Zero effort."
        />

        {/* Prompt - collapsible (optional) */}
        <div className="mb-2">
          <button
            onClick={() => setPromptOpen(!promptOpen)}
            className="flex w-full items-center justify-between border border-border bg-card px-3 py-2.5 text-xs text-muted-foreground transition-colors hover:border-border-light"
          >
            <span className="flex items-center gap-2">
              <Type size={14} />
              {prompt.trim()
                ? 'Prompt added'
                : 'Describe your product or scene (optional)'}
            </span>
            <ChevronDown
              size={14}
              className={cn(
                'text-muted-foreground transition-transform',
                promptOpen && 'rotate-180',
              )}
            />
          </button>
          {promptOpen && (
            <div className="border border-t-0 border-border bg-card p-3">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Optional: describe your product or scene..."
                rows={3}
                className="w-full resize-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              {prompt.trim() && (
                <button
                  onClick={() => setPrompt('')}
                  className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground transition-colors hover:text-muted-foreground"
                >
                  <X size={10} />
                  Clear prompt
                </button>
              )}
            </div>
          )}
        </div>

        {/* Upload - collapsible */}
        <div className="mb-3">
          <button
            onClick={() => setUploadOpen(!uploadOpen)}
            className="flex w-full items-center justify-between border border-border bg-card px-3 py-2.5 text-xs text-muted-foreground transition-colors hover:border-border-light"
          >
            <span className="flex items-center gap-2">
              <ImageIcon size={14} />
              {uploadedImage
                ? 'Image uploaded'
                : 'Upload a product photo (optional)'}
            </span>
            <ChevronDown
              size={14}
              className={cn(
                'text-muted-foreground transition-transform',
                uploadOpen && 'rotate-180',
              )}
            />
          </button>
          {uploadOpen && (
            <div className="border border-t-0 border-border bg-card p-3">
              {uploadedImage ? (
                <div className="relative">
                  <img
                    src={uploadedImage}
                    alt="Uploaded"
                    className="pointer-events-none max-h-40 w-full select-none object-contain"
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                  />
                  <button
                    onClick={() => {
                      setUploadedImage(null);
                    }}
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center bg-black/60 text-white transition-colors hover:bg-black/80"
                    aria-label="Remove image"
                  >
                    <X size={12} />
                  </button>
                </div>
              ) : refImageLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 size={16} className="animate-spin text-primary" />
                  <span className="ml-2 text-xs text-muted-foreground">
                    Loading image…
                  </span>
                </div>
              ) : refPickerOpen ? (
                /* Reference picker grid */
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">
                      Pick from References (PNG, JPG, WebP only)
                    </span>
                    <button
                      onClick={() => setRefPickerOpen(false)}
                      className="text-[10px] text-muted-foreground hover:text-muted-foreground"
                    >
                      ← Back to upload
                    </button>
                  </div>
                  {refLoading ? (
                    <div className="flex items-center justify-center py-6">
                      <Loader2
                        size={16}
                        className="animate-spin text-primary"
                      />
                    </div>
                  ) : refItems.length === 0 ? (
                    <p className="py-6 text-center text-xs text-muted-foreground">
                      No references yet. Upload photos in the References page
                      first.
                    </p>
                  ) : (
                    <div className="grid max-h-[200px] grid-cols-4 gap-1.5 overflow-y-auto">
                      {refItems.map((ref) => (
                        <button
                          key={ref.id}
                          onClick={() => {
                            // Fetch via same-origin /api/image proxy to avoid
                            // CORS issues with S3 presigned URLs, then convert
                            // to data URL for sessionStorage persistence.
                            setRefImageLoading(true);
                            setRefPickerOpen(false);
                            const proxyUrl = `/api/image?key=${encodeURIComponent(ref.s3_key)}`;
                            fetch(proxyUrl)
                              .then((r) => r.blob())
                              .then((blob) => {
                                const reader = new FileReader();
                                reader.onloadend = () => {
                                  setUploadedImage(reader.result as string);
                                  setRefImageLoading(false);
                                };
                                reader.readAsDataURL(blob);
                              })
                              .catch(() => {
                                // Fallback to presigned URL if proxy fails
                                setUploadedImage(ref.downloadUrl);
                                setRefImageLoading(false);
                              });
                          }}
                          className="group relative aspect-square overflow-hidden border border-border transition-colors hover:border-primary"
                        >
                          <img
                            src={ref.downloadUrl}
                            alt={ref.name}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-1 py-0.5 text-[8px] text-white">
                            {ref.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                /* Upload + Pick buttons */
                <div className="flex flex-col gap-2">
                  <label className="flex cursor-pointer flex-col items-center justify-center border-2 border-dashed border-border py-6 transition-colors hover:border-primary/50">
                    <Upload
                      size={18}
                      className="mb-1.5 text-muted-foreground"
                    />
                    <span className="text-xs font-medium text-muted-foreground">
                      Drop a photo or click to upload
                    </span>
                    <span className="mt-0.5 text-[10px] text-muted-foreground">
                      PNG, JPG, WebP only · Max 5MB
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          if (file.size > 5 * 1024 * 1024) {
                            setError('Image must be under 5MB for generation');
                            return;
                          }
                          // Convert to data URL immediately so it persists in sessionStorage
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setUploadedImage(reader.result as string);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                  <button
                    onClick={openRefPicker}
                    className="flex items-center justify-center gap-1.5 border border-border py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-border-light hover:text-foreground"
                  >
                    <FolderOpen size={14} />
                    Pick from References
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Social Media Size - dropdown, single select (required) */}
        <Section
          title="Social Media Size"
          subtitle="Ratio & resolution are automatic (required)"
        >
          <Dropdown
            open={templateOpen}
            onToggle={() => setTemplateOpen(!templateOpen)}
            label={
              selectedTemplate ? (
                <span className="flex items-center gap-2">
                  {(() => {
                    const Icon = getPlatformIcon(
                      selectedTemplateData!.platform,
                    );
                    return <Icon className="!h-3.5 !w-3.5" />;
                  })()}
                  {selectedTemplateData!.platform} —{' '}
                  {selectedTemplateData!.format}
                </span>
              ) : (
                'Select platform size (required)'
              )
            }
          >
            {TEMPLATES.map((t) => {
              const Icon = getPlatformIcon(t.platform);
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setSelectedTemplate(t.id);
                    setTemplateOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-secondary',
                    selectedTemplate === t.id
                      ? 'text-primary'
                      : 'text-muted-foreground',
                  )}
                >
                  <Icon className="!h-3.5 !w-3.5 shrink-0" />
                  <span className="flex-1">
                    {t.platform} — {t.format}
                  </span>
                  <span className="text-muted-foreground">
                    {t.ratio} · {t.width}×{t.height}
                  </span>
                </button>
              );
            })}
          </Dropdown>
        </Section>

        {/* Vibes - grid, max 2, 5 cols */}
        <Section title="Vibes" subtitle="Pick up to 2 (required)">
          <div className="grid grid-cols-3 gap-1 min-[400px]:grid-cols-5">
            {VIBES.map((vibe) => (
              <button
                key={vibe.id}
                onClick={() => toggleVibe(vibe.id)}
                className={cn(
                  'flex items-center justify-center gap-1 border py-1 text-[11px] font-medium transition-all',
                  selectedVibes.includes(vibe.id)
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border text-muted-foreground hover:border-border-light hover:text-foreground',
                )}
              >
                {selectedVibes.includes(vibe.id) && <Check size={10} />}
                {vibe.label}
              </button>
            ))}
          </div>
        </Section>

        {/* Moods - grid, max 2, 5 cols */}
        <Section title="Moods" subtitle="Pick up to 2 (required)">
          <div className="grid grid-cols-3 gap-1 min-[400px]:grid-cols-5">
            {MOODS.map((mood) => (
              <button
                key={mood.id}
                onClick={() => toggleMood(mood.id)}
                className={cn(
                  'flex items-center justify-center gap-1 border py-1 text-[11px] font-medium transition-all',
                  selectedMoods.includes(mood.id)
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border text-muted-foreground hover:border-border-light hover:text-foreground',
                )}
              >
                {selectedMoods.includes(mood.id) && <Check size={10} />}
                {mood.label}
              </button>
            ))}
          </div>
        </Section>

        {/* Purpose - button grid, single select, 5 cols */}
        <Section title="Purpose" subtitle="What's the content for? (required)">
          <div className="grid grid-cols-3 gap-1 min-[400px]:grid-cols-5">
            {PURPOSES.map((p) => (
              <button
                key={p.id}
                onClick={() =>
                  setSelectedPurpose(selectedPurpose === p.id ? null : p.id)
                }
                className={cn(
                  'flex items-center justify-center gap-1 border py-1 text-[11px] font-medium transition-all',
                  selectedPurpose === p.id
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border text-muted-foreground hover:border-border-light hover:text-foreground',
                )}
              >
                {selectedPurpose === p.id && <Check size={10} />}
                {p.label}
              </button>
            ))}
          </div>
        </Section>

        {/* Variations - 4 buttons, single select, single row */}
        <Section
          title="Variations"
          subtitle="Number of images to generate (required, default 1)"
        >
          <div className="grid grid-cols-4 gap-1">
            {[1, 2, 3, 4].map((n) => (
              <button
                key={n}
                onClick={() => setVariations(n)}
                className={cn(
                  'flex items-center justify-center gap-1.5 border py-1 text-xs font-medium transition-all',
                  variations === n
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border text-muted-foreground hover:border-border-light hover:text-foreground',
                )}
              >
                {variations === n && <Check size={12} />}
                {n}
              </button>
            ))}
          </div>
        </Section>

        {/* Modes - 2 buttons, single row */}
        <Section
          title="Modes"
          subtitle="How variations differ (required, default 'Product Focus')"
        >
          <div className="grid grid-cols-2 gap-1">
            <button
              onClick={() => setVariationMode('product')}
              className={cn(
                'flex items-center justify-center gap-1.5 border py-1.5 text-xs font-medium transition-all',
                variationMode === 'product'
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border text-muted-foreground hover:border-border-light',
              )}
            >
              {variationMode === 'product' && <Check size={12} />}
              Product Focus
            </button>
            <button
              onClick={() => setVariationMode('explore')}
              className={cn(
                'flex items-center justify-center gap-1.5 border py-1.5 text-xs font-medium transition-all',
                variationMode === 'explore'
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border text-muted-foreground hover:border-border-light',
              )}
            >
              {variationMode === 'explore' && <Check size={12} />}
              Free Explore
            </button>
          </div>
          <p className="mt-1.5 text-[10px] text-muted-foreground">
            {variationMode === 'product'
              ? 'Same product, different scenes & atmospheres'
              : 'Totally different: products, scenes, everything'}
          </p>
        </Section>

        {/* Generate Button */}
        <Button
          onClick={handleGenerate}
          disabled={!canGenerate || isGenerating || quotaReached}
          size="lg"
          className={cn(
            'mt-3 w-full gap-2 py-3 text-sm font-semibold',
            canGenerate && !isGenerating && !quotaReached
              ? 'shadow-lg shadow-primary/25 active:scale-[0.98]'
              : '',
          )}
        >
          {quotaReached ? (
            'Quota reached (20/20)'
          ) : isGenerating ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Generating…
            </>
          ) : (
            <>
              <Sparkles size={16} />
              Generate
              {selectedTemplate && ` · ${selectedTemplateData!.platform}`}
              {variations > 1 && ` × ${variations}`}
            </>
          )}
        </Button>

        {/* Quota message */}
        {quotaReached && (
          <p className="mt-2 text-xs text-v-amber">
            Free tier limit reached. You&apos;ve generated 20/20 images.
          </p>
        )}

        {/* Error */}
        {error && <p className="mt-2 text-xs text-v-red">{error}</p>}
      </div>

      {/* RIGHT: Results Panel - 50% */}
      <div className="flex w-full min-w-0 flex-col border-t border-border pt-5 lg:w-1/2 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
        <PageHeader
          title="Results"
          description={`Your images will appear here. ${generatedResults.length} generated.`}
        />

        {resultsLoading ? (
          /* Loading State */
          <div className="flex flex-1 flex-col items-center justify-center">
            <Loader2 size={24} className="animate-spin text-primary" />
            <p className="mt-3 text-xs text-muted-foreground">
              Loading results…
            </p>
          </div>
        ) : generatedResults.length === 0 && isGenerating ? (
          /* Generating State - pixel block animation before results appear */
          <div className="flex flex-1 flex-col items-center justify-center border border-border bg-black">
            <PixelLoader />
          </div>
        ) : generatedResults.length === 0 ? (
          /* Empty State */
          <div className="flex flex-1 flex-col items-center justify-center border border-dashed border-border">
            <div className="mb-3 flex h-14 w-14 items-center justify-center bg-card">
              <Sparkles size={20} className="text-muted-foreground" />
            </div>
            <h3 className="text-sm font-medium text-foreground">
              Ready to create
            </h3>
            <p className="mt-1 max-w-[240px] text-center text-xs text-muted-foreground">
              Pick a vibe and size, then hit Generate. Results appear here
              instantly.
            </p>
          </div>
        ) : (
          /* Results List - vertical stack, each row = image + prompt */
          <>
            {/* Action bar */}
            <div className="mb-3 flex items-center gap-2">
              <button
                onClick={() => {
                  downloadAllAsZip(
                    generatedResults.map((url, i) => ({
                      url,
                      filename: `monica-${i + 1}.png`,
                    })),
                  );
                }}
                className="flex items-center gap-1.5 border border-border px-3 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-border-light hover:text-foreground"
              >
                <Download size={12} />
                Download All Images
              </button>
              <button
                onClick={() => {
                  const allPrompts = generatedPrompts
                    .map((p, i) => `#${i + 1}\n${p}`)
                    .join('\n\n');
                  navigator.clipboard.writeText(allPrompts);
                  setCopiedIndex(-1);
                  setTimeout(() => setCopiedIndex(null), 2000);
                }}
                className="flex items-center gap-1.5 border border-border px-3 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-border-light hover:text-foreground"
              >
                {copiedIndex === -1 ? (
                  <>
                    <ClipboardCheck size={12} /> Copied All
                  </>
                ) : (
                  <>
                    <Copy size={12} /> Copy All Prompts
                  </>
                )}
              </button>
            </div>

            <div className="space-y-3">
              {generatedResults.map((url, i) => {
                const hasImage = !!url;
                return (
                  <div
                    key={i}
                    className="flex flex-col gap-3 border border-border bg-card sm:flex-row"
                  >
                    {/* Image */}
                    <div className="group relative h-56 w-full shrink-0 bg-black sm:h-auto sm:min-h-[280px] sm:w-[30%]">
                      {hasImage ? (
                        <img
                          src={url}
                          alt={`Result ${i + 1}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full min-h-[280px] w-full flex-col items-center justify-center gap-2">
                          <Loader2
                            size={20}
                            className="animate-spin text-muted-foreground"
                          />
                          <span className="text-[10px] text-muted-foreground">
                            Generating…
                          </span>
                        </div>
                      )}
                      {/* Hover overlay with actions - only when image exists */}
                      {hasImage && (
                        <div className="absolute inset-0 flex items-end justify-end gap-1.5 bg-black/0 p-2 opacity-0 transition-all group-hover:bg-black/20 group-hover:opacity-100">
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex h-7 w-7 items-center justify-center bg-black/60 text-white transition-colors hover:bg-black/80"
                            aria-label="Open in new tab"
                          >
                            <ExternalLink size={12} />
                          </a>
                          <button
                            onClick={() =>
                              downloadImage(url, `monica-${i + 1}.png`)
                            }
                            className="flex h-7 w-7 items-center justify-center bg-black/60 text-white transition-colors hover:bg-black/80"
                            aria-label="Download"
                          >
                            <Download size={12} />
                          </button>
                        </div>
                      )}
                      {/* Variation label */}
                      <span className="absolute left-1.5 top-1.5 flex h-7 w-7 items-center justify-center bg-black/50 text-[10px] font-medium text-white">
                        #{i + 1}
                      </span>
                    </div>
                    {/* Prompt */}
                    <div className="relative flex min-w-0 flex-1 flex-col justify-between py-2.5 pr-3 sm:pr-3">
                      <div>
                        <div className="mb-2.5 flex items-center justify-between">
                          <h4 className="text-[12px] font-medium uppercase tracking-wider text-muted-foreground">
                            Prompt
                          </h4>
                          {generatedPrompts[i] && (
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(
                                  generatedPrompts[i],
                                );
                                setCopiedIndex(i);
                                setTimeout(() => setCopiedIndex(null), 2000);
                              }}
                              className="flex items-center gap-1 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
                            >
                              {copiedIndex === i ? (
                                <>
                                  <ClipboardCheck size={11} /> Copied
                                </>
                              ) : (
                                <>
                                  <Copy size={11} /> Copy prompt
                                </>
                              )}
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] leading-relaxed text-muted-foreground">
                          {generatedPrompts[i] || '—'}
                        </p>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
                        <span>
                          {generatedMeta[i]?.platform ??
                            selectedTemplateData?.platform}{' '}
                          —{' '}
                          {generatedMeta[i]?.format ??
                            selectedTemplateData?.format}{' '}
                          ·{' '}
                          {generatedMeta[i]?.ratio ??
                            selectedTemplateData?.ratio}{' '}
                          ·{' '}
                          {generatedMeta[i]?.width ??
                            selectedTemplateData?.width}
                          ×
                          {generatedMeta[i]?.height ??
                            selectedTemplateData?.height}
                        </span>
                        {generatedIds[i] && (
                          <button
                            onClick={() => toggleFavorite(i)}
                            className="flex h-6 w-6 items-center justify-center text-muted-foreground transition-colors hover:text-v-amber"
                            aria-label={
                              favorites[i] ? 'Unfavorite' : 'Favorite'
                            }
                          >
                            <Heart
                              size={12}
                              fill={favorites[i] ? 'currentColor' : 'none'}
                              className={favorites[i] ? 'text-v-amber' : ''}
                            />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ── Shared Components ── */

function Section({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-2.5">
      <div className="mb-1.5">
        <h3 className="text-xs font-medium text-foreground">{title}</h3>
        <p className="text-[10px] text-muted-foreground">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

function Dropdown({
  open,
  onToggle,
  label,
  children,
}: {
  open: boolean;
  onToggle: () => void;
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        onToggle();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open, onToggle]);

  return (
    <div className="relative" ref={dropdownRef}>
      <Button
        variant="outline"
        onClick={onToggle}
        className="flex w-full items-center justify-between px-3 py-2.5 text-xs text-muted-foreground"
      >
        {label}
        <ChevronDown
          size={14}
          className={cn(
            'text-muted-foreground transition-transform',
            open && 'rotate-180',
          )}
        />
      </Button>
      {open && (
        <div className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto border border-border bg-popover shadow-lg">
          {children}
        </div>
      )}
    </div>
  );
}
