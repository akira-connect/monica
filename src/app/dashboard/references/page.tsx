'use client';

import { useState, useEffect, useCallback } from 'react';
import { PageHeader } from '@/components/page-header';
import { cn } from '@/lib/utils';
import { DeleteDialog } from '@/components/delete-dialog';
import { ImageWithLoader } from '@/components/image-with-loader';
import {
  Upload,
  Trash2,
  FolderOpen,
  Loader2,
  ExternalLink,
  Download,
  Image as ImageIcon,
  Wand2,
  HardDrive,
} from 'lucide-react';

interface Reference {
  id: string;
  name: string;
  s3_key: string;
  content_type: string;
  size_bytes: number;
  source: string;
  created_at: string;
  downloadUrl: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB per file
const MAX_TOTAL_SIZE = 200 * 1024 * 1024; // 200MB total
const MAX_BATCH = 30;
const ACCEPTED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/bmp',
  'image/tiff',
  'image/svg+xml',
  'image/avif',
  'image/heic',
  'image/heif',
];
const ACCEPT_STRING =
  'image/png,image/jpeg,image/webp,image/gif,image/bmp,image/tiff,image/svg+xml,image/avif,image/heic,image/heif';

export default function ReferencesPage() {
  const [items, setItems] = useState<Reference[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteDialogId, setDeleteDialogId] = useState<string | null>(null);

  const fetchReferences = useCallback(async () => {
    try {
      const res = await fetch('/api/references');
      if (!res.ok) {
        if (res.status === 401) return;
        throw new Error('Failed to load');
      }
      const data = await res.json();
      setItems(data.items || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReferences();
  }, [fetchReferences]);

  const handleUpload = async (files: FileList | File[]) => {
    setUploading(true);
    setError(null);

    let fileArray = Array.from(files);

    // Batch limit
    if (fileArray.length > MAX_BATCH) {
      setError(`Max ${MAX_BATCH} files at once. Selecting first ${MAX_BATCH}.`);
      fileArray = fileArray.slice(0, MAX_BATCH);
    }

    // Total size check
    const currentTotal = items.reduce((sum, r) => sum + r.size_bytes, 0);
    const batchTotal = fileArray.reduce((sum, f) => sum + f.size, 0);
    if (currentTotal + batchTotal > MAX_TOTAL_SIZE) {
      setError(
        `Total storage limit is ${formatBytes(MAX_TOTAL_SIZE)}. Current: ${formatBytes(currentTotal)}.`,
      );
      setUploading(false);
      return;
    }

    // Filter invalid types
    const invalid = fileArray.filter((f) => !ACCEPTED_TYPES.includes(f.type));
    if (invalid.length > 0) {
      setError(
        `Unsupported: ${invalid.map((f) => f.name).join(', ')}. Use PNG, JPG, WebP, GIF, BMP, TIFF, SVG, AVIF, or HEIC.`,
      );
      fileArray = fileArray.filter((f) => ACCEPTED_TYPES.includes(f.type));
    }

    for (const file of fileArray) {
      try {
        if (file.size > MAX_FILE_SIZE) {
          throw new Error(`${file.name} is too large (max 20MB)`);
        }
        const res = await fetch('/api/references', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: file.name,
            contentType: file.type || 'image/png',
            sizeBytes: file.size,
            source: 'upload',
          }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(
            (data as { error?: string }).error ||
              `Upload failed (${res.status})`,
          );
        }

        const { uploadUrl } = await res.json();

        const uploadRes = await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type || 'image/png' },
          body: file,
        });

        if (!uploadRes.ok) throw new Error('S3 upload failed');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed');
      }
    }

    await fetchReferences();
    setUploading(false);
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await fetch(`/api/references?id=${id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((r) => r.id !== id));
    } catch {
      setError('Failed to delete');
    } finally {
      setDeletingId(null);
    }
  };

  const downloadImage = async (url: string, filename: string) => {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(url, '_blank');
    }
  };

  const sourceTotal = items.reduce(
    (acc, r) => {
      if (r.source === 'studio') acc.studio++;
      else acc.upload++;
      return acc;
    },
    { upload: 0, studio: 0 },
  );

  if (loading) {
    return (
      <div>
        <PageHeader
          title="References"
          description="Your reference images. Upload here or use them in Studio."
        />
        {/* Skeleton stats bar */}
        <div className="mb-4 flex items-center gap-4">
          <span className="text-xs text-muted-foreground">0 files</span>
          <span className="text-xs text-muted-foreground">·</span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <HardDrive size={10} /> 0 uploaded
          </span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Wand2 size={10} /> 0 from Studio
          </span>
          <span className="text-xs text-muted-foreground">·</span>
          <span className="text-xs text-muted-foreground">0 B total</span>
        </div>
        {/* Skeleton upload zone */}
        <div className="mb-6 flex min-h-[140px] flex-col items-center justify-center border-2 border-dashed border-border bg-card py-10 opacity-40">
          <Upload size={24} className="mb-2 text-muted-foreground" />
          <span className="text-sm font-medium text-muted-foreground">
            Drop files here or click to upload
          </span>
          <span className="mt-1 text-xs text-muted-foreground">
            PNG, JPG, WebP, GIF, BMP, TIFF, SVG, AVIF, HEIC · Max 20MB each · Up
            to 30 at once
          </span>
        </div>
        {/* Loading spinner in content area */}
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 size={24} className="animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="References"
        description="Your reference images. Upload here or use them in Studio."
      />

      {/* Stats bar - always visible */}
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 sm:gap-x-4">
        <span className="text-xs text-muted-foreground">
          {items.length} {items.length === 1 ? 'file' : 'files'}
        </span>
        <span className="text-xs text-muted-foreground">·</span>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <HardDrive size={10} /> {sourceTotal.upload} uploaded
        </span>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <Wand2 size={10} /> {sourceTotal.studio} from Studio
        </span>
        <span className="text-xs text-muted-foreground">·</span>
        <span className="text-xs text-muted-foreground">
          {formatBytes(items.reduce((sum, r) => sum + r.size_bytes, 0))} total
        </span>
      </div>

      {/* Upload Zone */}
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length > 0) {
            handleUpload(e.dataTransfer.files);
          }
        }}
        className={cn(
          'mb-6 flex min-h-[140px] cursor-pointer flex-col items-center justify-center border-2 border-dashed py-10 transition-colors',
          uploading && 'pointer-events-none opacity-60',
          dragOver
            ? 'border-primary bg-primary/5'
            : 'border-border bg-card hover:border-border-light',
        )}
      >
        {uploading ? (
          <>
            <Loader2 size={24} className="mb-2 animate-spin text-primary" />
            <span className="text-sm font-medium text-primary">Uploading…</span>
          </>
        ) : (
          <>
            <Upload
              size={24}
              className={cn(
                'mb-2',
                dragOver ? 'text-primary' : 'text-muted-foreground',
              )}
            />
            <span className="px-4 text-center text-sm font-medium text-muted-foreground">
              Drop files here or click to upload
            </span>
            <span className="mt-1 px-4 text-center text-xs text-muted-foreground">
              PNG, JPG, WebP, GIF, BMP, TIFF, SVG, AVIF, HEIC · Max 20MB each ·
              Up to 30 at once
            </span>
          </>
        )}
        <input
          type="file"
          accept={ACCEPT_STRING}
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              handleUpload(e.target.files);
              e.target.value = '';
            }
          }}
        />
      </label>

      {/* Error */}
      {error && (
        <div className="mb-4 border border-v-red/20 bg-v-red/5 px-4 py-2.5 text-sm text-v-red">
          {error}
          <button
            onClick={() => setError(null)}
            className="ml-3 text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* File Grid */}
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center border border-dashed border-border py-20">
          <div className="mb-3 flex h-14 w-14 items-center justify-center bg-card">
            <FolderOpen size={20} className="text-muted-foreground" />
          </div>
          <h3 className="text-sm font-medium text-foreground">
            No reference photos yet
          </h3>
          <p className="mt-1 max-w-[280px] text-center text-xs text-muted-foreground">
            Upload reference images, or use the Upload section in Studio,
            they'll appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {items.map((ref) => (
            <ReferenceCard
              key={ref.id}
              ref_={ref}
              deletingId={deletingId}
              onDelete={() => setDeleteDialogId(ref.id)}
              onDownload={() => downloadImage(ref.downloadUrl, ref.name)}
            />
          ))}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <DeleteDialog
        open={!!deleteDialogId}
        onOpenChange={() => setDeleteDialogId(null)}
        title="Delete Reference"
        description="This will permanently delete this reference image. This action cannot be undone."
        deleting={!!deletingId}
        onConfirm={async () => {
          if (deleteDialogId) {
            await handleDelete(deleteDialogId);
            setDeleteDialogId(null);
          }
        }}
      />
    </div>
  );
}

function ReferenceCard({
  ref_,
  deletingId,
  onDelete,
  onDownload,
}: {
  ref_: Reference;
  deletingId: string | null;
  onDelete: () => void;
  onDownload: () => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const hasUrl = !!ref_.downloadUrl;
  const isBroken = !hasUrl || loadError;

  return (
    <div className="group relative flex flex-col border border-border bg-card transition-colors hover:border-border-light">
      {/* Thumbnail */}
      <div className="relative aspect-square overflow-hidden bg-black/5">
        {isBroken ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2">
            <ImageIcon size={28} className="text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground">
              Image unavailable
            </span>
            <button
              onClick={onDelete}
              disabled={deletingId === ref_.id}
              className="flex items-center gap-1 border border-v-red/30 bg-v-red/10 px-3 py-1 text-[11px] font-medium text-v-red transition-all hover:bg-v-red/20"
            >
              {deletingId === ref_.id ? (
                <Loader2 size={11} className="animate-spin" />
              ) : (
                <Trash2 size={11} />
              )}
              Delete
            </button>
          </div>
        ) : (
          <ImageWithLoader
            src={ref_.downloadUrl}
            alt={ref_.name}
            className="h-full w-full object-cover"
            loading="lazy"
            loadingLabel="Loading…"
            onLoaded={() => setLoaded(true)}
            onError={() => setLoadError(true)}
          />
        )}

        {/* Hover overlay - only when image is loaded */}
        {loaded && (
          <div className="absolute inset-0 flex items-end justify-end gap-1.5 bg-black/0 p-2 opacity-0 transition-all group-hover:bg-black/30 group-hover:opacity-100">
            <a
              href={ref_.downloadUrl}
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
              disabled={deletingId === ref_.id}
              className="flex h-7 w-7 items-center justify-center bg-black/60 text-white transition-colors hover:bg-v-red/80"
              aria-label="Delete"
            >
              {deletingId === ref_.id ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Trash2 size={12} />
              )}
            </button>
          </div>
        )}

        {/* Source badge */}
        <span
          className={cn(
            'absolute left-1.5 top-1.5 flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-semibold',
            ref_.source === 'studio'
              ? 'bg-primary/90 text-black'
              : 'bg-v-blue/90 text-black',
          )}
        >
          {ref_.source === 'studio' ? (
            <>
              <Wand2 size={8} /> Studio
            </>
          ) : (
            <>
              <HardDrive size={8} /> Upload
            </>
          )}
        </span>
      </div>

      {/* Info */}
      <div className="flex flex-col gap-0.5 px-2.5 py-2">
        <span
          className="truncate text-xs font-medium text-foreground"
          title={ref_.name}
        >
          {ref_.name}
        </span>
        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
          <span>{formatBytes(ref_.size_bytes)}</span>
          <span>·</span>
          <span>{formatDate(ref_.created_at)}</span>
        </div>
      </div>
    </div>
  );
}
