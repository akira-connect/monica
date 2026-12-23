'use client';

import { useState, useEffect, useCallback } from 'react';
import { PageHeader } from '@/components/page-header';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Download,
  ExternalLink,
  Heart,
  Copy,
  ClipboardCheck,
  Sparkles,
  Loader2,
  StickyNote,
  Trash2,
  Share2,
  Lock,
  LockOpen,
  X,
} from 'lucide-react';
import { getBrowserBackend } from '@/lib/database/backend';
import { VIBES, MOODS, PURPOSES } from '@/lib/tools/presets';
import { ShareModal } from '@/components/share-modal';
import { DeleteDialog } from '@/components/delete-dialog';
import { downloadImage } from '@/lib/storage/download';
import { ImageWithLoader } from '@/components/image-with-loader';

interface Generation {
  id: string;
  user_prompt: string;
  llm_prompt: string;
  vibes: string[];
  moods: string[];
  purpose: string;
  platform: string;
  format: string;
  ratio: string;
  width: number;
  height: number;
  model: string;
  variation_mode: string;
  variation_index: number;
  s3_key: string;
  image_url: string;
  favorite: boolean;
  notes: string;
  status: string;
  error: string;
  share_token: string | null;
  created_at: string;
}

const NOTE_SLOTS = [
  'Notes/Captions 1',
  'Notes/Captions 2',
  'Notes/Captions 3',
  'Notes/Captions 4',
  'Notes/Captions 5',
  'Notes/Captions 6',
  'Notes/Captions 7',
  'Notes/Captions 8',
  'Notes/Captions 9',
  'Notes/Captions 10',
  'Notes/Captions 11',
  'Notes/Captions 12',
] as const;

type NotesMap = Record<string, string>;

function parseNotes(raw: string): NotesMap {
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    // Legacy: single text note → put it in slot 1
    return raw ? { 'Note 1': raw } : {};
  }
}

function filledCount(raw: string): number {
  const map = parseNotes(raw);
  return Object.values(map).filter((v) => v.trim()).length;
}

/** Convert an ID like 'pop-art' to its label 'Pop Art' using presets, with fallback */
function idToLabel(
  id: string,
  list: readonly { id: string; label: string }[],
): string {
  const found = list.find((item) => item.id === id);
  if (found) return found.label;
  // Fallback: title-case the ID (pop-art → Pop Art)
  return id
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export default function ProductionPage() {
  const [items, setItems] = useState<Generation[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Share modal state - store ID, derive item from items so it stays in sync
  const [shareItemId, setShareItemId] = useState<string | null>(null);
  const shareItem = shareItemId
    ? (items.find((i) => i.id === shareItemId) ?? null)
    : null;

  // Note dialog state
  const [noteDialog, setNoteDialog] = useState<{
    itemId: string;
    slot: string;
  } | null>(null);

  // Delete confirmation state
  const [deleteDialogId, setDeleteDialogId] = useState<string | null>(null);
  const [noteDialogText, setNoteDialogText] = useState('');

  const fetchGenerations = useCallback(async () => {
    const backend = getBrowserBackend();
    if (!backend) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await backend
        .from('generations')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });
      if (data) {
        // Group by batch (same created_at minute), sort within batch
        // by variation_index, keep batches ordered newest-first.
        const raw = data as Generation[];
        const batchMap = new Map<string, Generation[]>();
        const batchOrder: string[] = [];
        for (const item of raw) {
          const key = item.created_at?.slice(0, 16) ?? item.id;
          if (!batchMap.has(key)) {
            batchMap.set(key, []);
            batchOrder.push(key);
          }
          batchMap.get(key)!.push(item);
        }
        const sorted: Generation[] = [];
        for (const key of batchOrder) {
          const batch = batchMap.get(key)!;
          batch.sort((a, b) => a.variation_index - b.variation_index);
          sorted.push(...batch);
        }
        setItems(sorted);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGenerations();
  }, [fetchGenerations]);

  const toggleFavorite = async (id: string, current: boolean) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, favorite: !current } : item,
      ),
    );
    const backend = getBrowserBackend();
    if (backend) {
      await backend
        .from('generations')
        .update({ favorite: !current })
        .eq('id', id);
    }
  };

  const deleteGeneration = async (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    const backend = getBrowserBackend();
    if (backend) {
      await backend
        .from('generations')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id);
    }
  };

  const toggleLock = async (id: string, currentToken: string | null) => {
    if (currentToken) {
      // Lock: remove share_token (public link becomes 403)
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, share_token: null } : item,
        ),
      );
      await fetch('/api/share', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ generationId: id }),
      });
    } else {
      // Unlock: create share_token (public link becomes accessible)
      const res = await fetch('/api/share', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ generationId: id }),
      });
      if (res.ok) {
        const data = await res.json();
        setItems((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, share_token: data.token } : item,
          ),
        );
      }
    }
  };

  const updateNotes = (id: string, slot: string, text: string): string => {
    let updatedNotes = '';
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const map = parseNotes(item.notes);
        if (text.trim()) {
          map[slot] = text;
        } else {
          delete map[slot];
        }
        updatedNotes = JSON.stringify(map);
        return { ...item, notes: updatedNotes };
      }),
    );
    return updatedNotes;
  };

  const saveNotesToDb = async (id: string, notes: string) => {
    const backend = getBrowserBackend();
    if (backend) {
      await backend.from('generations').update({ notes }).eq('id', id);
    }
  };

  const openNoteDialog = (itemId: string, slot: string) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    const map = parseNotes(item.notes);
    setNoteDialogText(map[slot] || '');
    setNoteDialog({ itemId, slot });
  };

  const saveNoteDialog = async () => {
    if (!noteDialog) return;
    const updatedNotes = updateNotes(
      noteDialog.itemId,
      noteDialog.slot,
      noteDialogText,
    );
    setNoteDialog(null);
    await saveNotesToDb(noteDialog.itemId, updatedNotes);
  };

  const deleteNoteDialog = async () => {
    if (!noteDialog) return;
    const updatedNotes = updateNotes(noteDialog.itemId, noteDialog.slot, '');
    setNoteDialog(null);
    await saveNotesToDb(noteDialog.itemId, updatedNotes);
  };

  const getImageSrc = (item: Generation) => {
    if (item.s3_key) {
      return `/api/image?key=${encodeURIComponent(item.s3_key)}`;
    }
    return item.image_url;
  };

  if (loading) {
    return (
      <div>
        <PageHeader
          title="Production"
          description="Your generated images. Download or share to social media."
        />
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 size={24} className="animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Production"
        description="Your generated images. Download or share to social media."
      />

      {items.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-3">
          {items.map((item, i) => (
            <div
              key={item.id}
              className="flex flex-col border border-border bg-card xl:flex-row"
            >
              {/* Image - 20% */}
              <ProductionImage
                src={getImageSrc(item)}
                alt={`Generation ${item.id}`}
                label={`#${String(items.length - i).padStart(3, '0')}`}
                hasImage={!!(item.s3_key || item.image_url)}
                status={item.status}
                onDownload={() =>
                  downloadImage(getImageSrc(item), `monica-${item.id}.png`)
                }
                onDelete={() => setDeleteDialogId(item.id)}
              />

              {/* Prompt - 30% */}
              <div className="flex w-full min-w-0 flex-col border-b border-border px-3 py-2.5 xl:w-[30%] xl:border-b-0 xl:border-r">
                <div className="mb-2.5 flex items-center justify-between">
                  <h4 className="text-[12px] font-medium uppercase tracking-wider text-muted-foreground">
                    Prompt
                  </h4>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(item.llm_prompt);
                      setCopiedIndex(i);
                      setTimeout(() => setCopiedIndex(null), 2000);
                    }}
                    className="flex items-center gap-1 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {copiedIndex === i ? (
                      <>
                        <ClipboardCheck size={12} /> Copied
                      </>
                    ) : (
                      <>
                        <Copy size={12} /> Copy prompt
                      </>
                    )}
                  </button>
                </div>
                <p className="break-words text-[12px] leading-relaxed text-muted-foreground">
                  {item.llm_prompt}
                </p>
              </div>

              {/* Actions + Image Data - 25% */}
              <div className="flex w-full min-w-0 flex-col gap-1 border-b border-border px-3 py-2.5 xl:w-[25%] xl:border-b-0 xl:border-r">
                <h4 className="mb-0.5 text-[12px] font-medium uppercase tracking-wider text-muted-foreground">
                  Actions
                </h4>
                {(() => {
                  const hasImage = !!(item.s3_key || item.image_url);
                  return (
                    <>
                      <button
                        onClick={() => setShareItemId(item.id)}
                        disabled={!hasImage}
                        className={cn(
                          'flex items-center justify-center gap-1 border border-primary/30 bg-primary/10 py-1 text-[12px] font-medium text-primary transition-all hover:bg-primary/20',
                          !hasImage && 'pointer-events-none opacity-40',
                        )}
                      >
                        <Share2 size={12} />
                        Share to Social Media
                      </button>
                      <button
                        onClick={() => toggleLock(item.id, item.share_token)}
                        disabled={!hasImage}
                        className={cn(
                          'flex items-center justify-center gap-1 border py-1 text-[12px] font-medium transition-all',
                          !hasImage
                            ? 'pointer-events-none opacity-40 border-v-green/30 bg-v-green/10 text-v-green'
                            : item.share_token
                              ? 'border-v-blue/30 bg-v-blue/10 text-v-blue'
                              : 'border-v-green/30 bg-v-green/10 text-v-green',
                        )}
                        title={
                          !hasImage
                            ? 'Image still generating…'
                            : item.share_token
                              ? 'Image is unlocked, click to lock'
                              : 'Image is locked, click to unlock for sharing'
                        }
                      >
                        {item.share_token ? (
                          <>
                            <LockOpen size={12} /> Status-Unlocked
                          </>
                        ) : (
                          <>
                            <Lock size={12} /> Status-Locked
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => toggleFavorite(item.id, item.favorite)}
                        disabled={!hasImage}
                        className={cn(
                          'flex items-center justify-center gap-1 border py-1 text-[12px] font-medium transition-all',
                          !hasImage
                            ? 'pointer-events-none opacity-40 border-border text-muted-foreground'
                            : item.favorite
                              ? 'border-v-amber/30 bg-v-amber/10 text-v-amber'
                              : 'border-border text-muted-foreground hover:border-border-light hover:text-foreground',
                        )}
                      >
                        <Heart
                          size={12}
                          fill={item.favorite ? 'currentColor' : 'none'}
                        />
                        Favorite
                      </button>
                      <button
                        onClick={() =>
                          downloadImage(
                            getImageSrc(item),
                            `monica-${item.id}.png`,
                          )
                        }
                        disabled={!hasImage}
                        className={cn(
                          'flex items-center justify-center gap-1 border border-border py-1 text-[12px] font-medium text-muted-foreground transition-all hover:border-border-light hover:text-foreground',
                          !hasImage && 'pointer-events-none opacity-40',
                        )}
                      >
                        <Download size={12} /> Download
                      </button>
                      {hasImage ? (
                        <a
                          href={getImageSrc(item)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-1 border border-border py-1 text-[12px] font-medium text-muted-foreground transition-all hover:border-border-light hover:text-foreground"
                        >
                          <ExternalLink size={12} /> Open
                        </a>
                      ) : (
                        <span className="flex items-center justify-center gap-1 border border-border py-1 text-[12px] font-medium text-muted-foreground opacity-40">
                          <ExternalLink size={12} /> Open
                        </span>
                      )}
                    </>
                  );
                })()}

                <h4 className="mb-0.5 mt-2 text-[12px] font-medium uppercase tracking-wider text-muted-foreground">
                  Image Data
                </h4>
                <span className="flex items-center justify-center gap-1 border border-border py-1 text-[12px] font-medium text-muted-foreground">
                  {item.platform} — {item.format}
                </span>
                <span className="flex items-center justify-center gap-1 border border-border py-1 text-[12px] font-medium text-muted-foreground">
                  {item.ratio} · {item.width}×{item.height}
                </span>
                <span className="flex items-center justify-center gap-1 border border-border py-1 text-[12px] font-medium text-muted-foreground">
                  {item.vibes?.length
                    ? [...item.vibes]
                        .map((v) => idToLabel(v, VIBES))
                        .sort((a, b) => a.localeCompare(b))
                        .join(', ')
                    : '—'}
                </span>
                <span className="flex items-center justify-center gap-1 border border-border py-1 text-[12px] font-medium text-muted-foreground">
                  {item.moods?.length
                    ? [...item.moods]
                        .map((m) => idToLabel(m, MOODS))
                        .sort((a, b) => a.localeCompare(b))
                        .join(', ')
                    : '—'}
                </span>
                <span className="flex items-center justify-center gap-1 border border-border py-1 text-[12px] font-medium text-muted-foreground">
                  {item.purpose ? idToLabel(item.purpose, PURPOSES) : '—'}
                </span>
                <span
                  className="flex items-center justify-center gap-1 border border-border py-1 text-[12px] font-medium text-muted-foreground"
                  title={item.id}
                >
                  {(() => {
                    const short = item.id.slice(0, 8);
                    // variation_index > 0 means multi-variation batch
                    // variation_index === 0 could be single or first of batch
                    // Check nearby items with same timestamp minute for batch detection
                    const created = item.created_at?.slice(0, 16);
                    const batch = items.filter(
                      (x) => x.created_at?.slice(0, 16) === created,
                    );
                    const isMulti =
                      batch.length > 1 ||
                      batch.some((x) => x.variation_index > 0);
                    if (!isMulti) return short;
                    return `${short} [${item.variation_index + 1}]`;
                  })()}
                </span>
              </div>

              {/* Notes/Captions - 25% */}
              <div className="grid w-full min-w-0 grid-cols-2 gap-1 px-3 py-2.5 xl:flex xl:w-[25%] xl:flex-col">
                <h4 className="col-span-2 mb-0.5 text-[12px] font-medium uppercase tracking-wider text-muted-foreground xl:col-span-1">
                  Notes/Captions ({filledCount(item.notes)}/12)
                </h4>
                <div className="col-span-2 grid grid-cols-2 gap-1 xl:flex xl:flex-col">
                  {NOTE_SLOTS.map((slot) => {
                    const map = parseNotes(item.notes);
                    const content = map[slot]?.trim() || '';
                    return (
                      <button
                        key={slot}
                        onClick={() => openNoteDialog(item.id, slot)}
                        className={cn(
                          'flex items-center gap-1 overflow-hidden border py-1 px-2 text-[12px] font-medium transition-all',
                          content
                            ? 'border-v-teal/30 bg-v-teal/10 text-v-teal'
                            : 'justify-center border-border text-muted-foreground hover:border-border-light hover:text-foreground',
                        )}
                      >
                        <StickyNote size={12} className="shrink-0" />
                        <span className="truncate">{content || slot}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Share Modal */}
      {shareItem && (
        <ShareModal
          generationId={shareItem.id}
          imageUrl={getImageSrc(shareItem)}
          platform={shareItem.platform}
          format={shareItem.format}
          vibes={shareItem.vibes || []}
          moods={shareItem.moods || []}
          purpose={shareItem.purpose || ''}
          userPrompt={shareItem.user_prompt || undefined}
          isUnlocked={!!shareItem.share_token}
          onToggleLock={() => {
            toggleLock(shareItem.id, shareItem.share_token);
          }}
          onCaptionGenerated={(caption) => {
            // Auto-save AI caption to the first empty note slot
            const map = parseNotes(shareItem.notes);
            const emptySlot = NOTE_SLOTS.find((slot) => !map[slot]?.trim());
            if (emptySlot) {
              const updatedNotes = updateNotes(
                shareItem.id,
                emptySlot,
                caption,
              );
              saveNotesToDb(shareItem.id, updatedNotes);
            }
          }}
          onClose={() => setShareItemId(null)}
        />
      )}

      {/* Note Dialog */}
      <Dialog
        open={!!noteDialog}
        onOpenChange={(open) => {
          if (!open) setNoteDialog(null);
        }}
      >
        <DialogContent className="max-w-md gap-0 border-border bg-card p-0">
          <DialogHeader className="border-b border-border px-4 py-3">
            <DialogTitle className="text-sm">{noteDialog?.slot}</DialogTitle>
          </DialogHeader>
          <div className="p-4">
            <textarea
              value={noteDialogText}
              onChange={(e) => setNoteDialogText(e.target.value)}
              placeholder="Write your post text, caption, or notes here..."
              rows={12}
              className="w-full resize-none border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none"
              autoFocus
            />
          </div>
          <DialogFooter className="border-t border-border px-4 py-3">
            <Button
              variant="destructive"
              size="sm"
              onClick={deleteNoteDialog}
              className="mr-auto gap-1"
            >
              <Trash2 size={11} />
              Delete
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setNoteDialog(null)}
            >
              Cancel
            </Button>
            <Button size="sm" onClick={saveNoteDialog}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <DeleteDialog
        open={!!deleteDialogId}
        onOpenChange={() => setDeleteDialogId(null)}
        title="Delete Image"
        description="This will permanently delete this generated image, its metadata, and any shared links. This action cannot be undone."
        onConfirm={() => {
          if (deleteDialogId) {
            deleteGeneration(deleteDialogId);
            setDeleteDialogId(null);
          }
        }}
      />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center border border-dashed border-border py-20">
      <div className="mb-3 flex h-14 w-14 items-center justify-center bg-card">
        <Sparkles size={20} className="text-muted-foreground" />
      </div>
      <h3 className="text-sm font-medium text-foreground">
        No generations yet
      </h3>
      <p className="mt-1 text-xs text-muted-foreground">
        Head to Studio to create your first product photos
      </p>
    </div>
  );
}

function ProductionImage({
  src,
  alt,
  label,
  hasImage,
  status,
  onDownload,
  onDelete,
}: {
  src: string;
  alt: string;
  label: string;
  hasImage: boolean;
  status: string;
  onDownload: () => void;
  onDelete: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const isFailed = status === 'failed' || status === 'cancelled';

  return (
    <div className="group relative h-56 w-full shrink-0 border-b border-border xl:h-auto xl:min-h-[280px] xl:w-[20%] xl:border-b-0 xl:border-r">
      {hasImage ? (
        <>
          <ImageWithLoader
            src={src}
            alt={alt}
            className="h-full w-full object-cover"
            loadingLabel="Loading…"
            onLoaded={() => setLoaded(true)}
          />
          {loaded && (
            <div className="absolute inset-0 flex items-end justify-end gap-1.5 bg-black/0 p-2 opacity-0 transition-all group-hover:bg-black/20 group-hover:opacity-100">
              <a
                href={src}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-7 w-7 items-center justify-center bg-black/60 text-white transition-colors hover:bg-black/80"
                aria-label="Open in new tab"
              >
                <ExternalLink size={12} />
              </a>
              <button
                onClick={onDownload}
                className="flex h-7 w-7 items-center justify-center bg-black/60 text-white transition-colors hover:bg-black/80"
                aria-label="Download"
              >
                <Download size={12} />
              </button>
              <button
                onClick={onDelete}
                className="flex h-7 w-7 items-center justify-center bg-black/60 text-white transition-colors hover:bg-v-red/80"
                aria-label="Delete"
              >
                <Trash2 size={12} />
              </button>
            </div>
          )}
        </>
      ) : (
        /* No image - failed or still pending */
        <div className="flex h-full min-h-[280px] w-full flex-col items-center justify-center gap-3 bg-black/5">
          {isFailed ? (
            <>
              <X size={24} className="text-v-red" />
              <span className="text-[11px] font-medium text-v-red">
                Generation failed
              </span>
            </>
          ) : (
            <>
              <Loader2
                size={20}
                className="animate-spin text-muted-foreground"
              />
              <span className="text-[10px] text-muted-foreground">
                Generating…
              </span>
            </>
          )}
          {isFailed && (
            <button
              onClick={onDelete}
              className="flex items-center gap-1 border border-v-red/30 bg-v-red/10 px-3 py-1 text-[11px] font-medium text-v-red transition-all hover:bg-v-red/20"
            >
              <Trash2 size={11} />
              Delete
            </button>
          )}
        </div>
      )}
      <span className="absolute left-1.5 top-1.5 flex h-7 items-center justify-center bg-black/50 px-2 text-[12px] font-medium text-white">
        {label}
      </span>
    </div>
  );
}
