'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/page-header';
import { useProfile } from '@/components/auth-provider';
import {
  Camera,
  ShieldCheck,
  Loader2,
  Trash2,
  Save,
  ImagePlay,
  Bot,
  BotMessageSquare,
  Download,
} from 'lucide-react';
import { InlineGoogle } from '@/components/icons/inline-oauth';
import { useToast } from '@/components/toast';
import { Button } from '@/components/ui/button';
import { DeleteDialog } from '@/components/delete-dialog';
import { Separator } from '@/components/ui/separator';
import { getBrowserBackend } from '@/lib/database/backend';
import { QUOTA } from '@/lib/credits/quota';

export default function ProfilePage() {
  const { user, updateProfile } = useProfile();
  const router = useRouter();
  const { toast } = useToast();

  // Name
  const [name, setName] = useState(user?.name || '');
  const [savedName, setSavedName] = useState(user?.name || '');

  // Photo
  const [photoUrl, setPhotoUrl] = useState(user?.image || '');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  /** Tracks whether the user has explicitly saved name/photo this session.
   *  When true, the mount fetch won't overwrite the optimistic context update. */
  const userEditedRef = useRef(false);

  // Loading profile from DB
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Quota
  const [quotaLoading, setQuotaLoading] = useState(true);
  const [generationCount, setGenerationCount] = useState(0);
  const [promptTokens, setPromptTokens] = useState(0);
  const [captionTokens, setCaptionTokens] = useState(0);

  // Fetch profile from DB on mount to get persisted avatar_url & name.
  // Skip context updates if the user has already edited this session
  // (prevents flicker from stale DB data overwriting optimistic updates).
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/profile', { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status}`);
        return r.json();
      })
      .then((data) => {
        if (data.avatar_url) {
          setPhotoUrl(data.avatar_url);
          if (!userEditedRef.current) {
            updateProfile({ image: data.avatar_url });
          }
        }
        if (data.name) {
          setName(data.name);
          setSavedName(data.name);
          if (!userEditedRef.current) {
            updateProfile({ name: data.name });
          }
        }
      })
      .catch((e) => {
        if (e.name !== 'AbortError') console.error('Profile fetch failed:', e);
      });
    return () => controller.abort();
  }, []);

  // Fetch quota counts
  useEffect(() => {
    const loadQuota = async () => {
      const backend = getBrowserBackend();
      if (!backend) {
        setQuotaLoading(false);
        return;
      }
      try {
        // Count successful generations (s3_key != '')
        const { count: genCount } = await backend
          .from('generations')
          .select('id', { count: 'exact', head: true })
          .neq('s3_key', '');
        setGenerationCount(genCount ?? 0);

        // Sum real token usage from all generations
        const { data: tokenData } = await backend
          .from('generations')
          .select(
            'prompt_input_tokens, prompt_output_tokens, caption_input_tokens, caption_output_tokens',
          )
          .neq('s3_key', '');

        if (tokenData) {
          let pTokens = 0;
          let cTokens = 0;
          for (const row of tokenData as {
            prompt_input_tokens: number;
            prompt_output_tokens: number;
            caption_input_tokens: number;
            caption_output_tokens: number;
          }[]) {
            pTokens +=
              (row.prompt_input_tokens ?? 0) + (row.prompt_output_tokens ?? 0);
            cTokens +=
              (row.caption_input_tokens ?? 0) +
              (row.caption_output_tokens ?? 0);
          }
          setPromptTokens(pTokens);
          setCaptionTokens(cTokens);
        }
      } catch {
        // silent
      } finally {
        setQuotaLoading(false);
      }
    };
    loadQuota();
  }, []);

  const handlePhotoChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      // Show local preview immediately
      const localUrl = URL.createObjectURL(file);
      setPhotoUrl(localUrl);
      setUploading(true);

      try {
        // 1. Get presigned upload URL from our API
        const res = await fetch('/api/profile/photo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contentType: file.type }),
        });
        if (!res.ok) throw new Error('Failed to get upload URL');
        const { uploadUrl, s3Key } = await res.json();
        if (!uploadUrl) throw new Error('No upload URL');

        // 2. Upload directly to S3 via presigned PUT
        await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type },
          body: file,
        });

        // 3. Save the S3 key to the profile in DB
        await fetch('/api/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ avatarUrl: s3Key }),
        });

        // 4. Fetch a fresh presigned download URL
        const profileRes = await fetch('/api/profile');
        if (profileRes.ok) {
          const profile = await profileRes.json();
          if (profile.avatar_url) {
            setPhotoUrl(profile.avatar_url);
            userEditedRef.current = true;
            updateProfile({ image: profile.avatar_url });
            toast('Photo updated');
          }
        }
      } catch (err) {
        console.error('Photo upload failed:', err);
        setPhotoUrl(user?.image || '');
        toast('Photo upload failed', 'error');
      } finally {
        URL.revokeObjectURL(localUrl);
        setUploading(false);
      }
    },
    [user?.image, updateProfile],
  );

  const saveName = async () => {
    if (name.trim() === savedName) return;
    setSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        setSavedName(name.trim());
        userEditedRef.current = true;
        updateProfile({ name: name.trim() });
        toast('Name saved');
      }
    } catch (err) {
      console.error('Failed to save name:', err);
      toast('Failed to save name', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-full min-w-0 flex-col gap-6 lg:flex-row">
      {/* LEFT: Profile - 50% */}
      <div className="flex w-full min-w-0 flex-col lg:w-1/2 lg:shrink-0">
        <PageHeader title="Profile" description="Your account settings." />

        <div className="flex flex-1 flex-col border border-border bg-card p-4">
          <div className="mb-3 flex flex-col items-start gap-4 sm:flex-row">
            {/* Photo - left */}
            <div className="group relative shrink-0">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={name || 'Profile'}
                  className="size-20 object-cover sm:size-32"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex size-20 items-center justify-center bg-primary/20 text-2xl font-bold text-primary sm:size-32 sm:text-4xl">
                  {(name || user?.email || 'G')[0].toUpperCase()}
                </div>
              )}
              {uploading && (
                <div className="absolute inset-0 flex items-center justify-center bg-background/70">
                  <Loader2 size={18} className="animate-spin text-primary" />
                </div>
              )}
              <button
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center border border-border bg-secondary text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                aria-label="Change photo"
              >
                <Camera size={11} />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handlePhotoChange}
              />
            </div>

            {/* Name + Google - right */}
            <div className="flex flex-1 flex-col justify-center pt-1">
              <label className="mb-1 text-[12px] text-muted-foreground">
                Display Name
              </label>
              <div className="flex items-center gap-2">
                <div className="flex min-w-0 flex-1 items-center border border-border bg-background px-3 py-2 text-[12px] text-foreground">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full bg-transparent text-[12px] text-foreground placeholder:text-muted-foreground outline-none"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveName();
                    }}
                  />
                </div>
                <Button
                  onClick={saveName}
                  disabled={saving}
                  size="icon"
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                  aria-label="Save name"
                >
                  {saving ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Save size={16} />
                  )}
                </Button>
              </div>

              <label className="mb-1 mt-2.5 text-[12px] text-muted-foreground">
                Google Account
              </label>
              <div className="flex items-center gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2 border border-border bg-background px-3 py-2 text-[12px] text-foreground">
                  <InlineGoogle className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {user?.email || 'Not connected'}
                  </span>
                </div>
                {user?.email && (
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center bg-v-green text-primary-foreground"
                    aria-label="Connected"
                  >
                    <ShieldCheck size={16} />
                  </div>
                )}
              </div>
            </div>
          </div>

          <Separator />

          {/* Delete Account */}
          <div className="flex items-start gap-3 pt-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDeleteDialog(true)}
              className="w-[140px] shrink-0 justify-start gap-1.5 text-[12px] text-destructive hover:text-destructive"
            >
              <Trash2 size={12} />
              Delete account
            </Button>
            <p className="pt-1 text-[11px] text-muted-foreground">
              Permanently delete your account, all generated images, uploaded
              references, notes, captions, and profile data. Aggregate usage
              statistics are retained in a standalone tombstone record with no
              personal information.
            </p>
          </div>

          {/* Download My Data */}
          <div className="flex items-start gap-3 pt-2">
            <Button
              variant="ghost"
              size="sm"
              disabled={exporting}
              onClick={async () => {
                setExporting(true);
                try {
                  const res = await fetch('/api/profile/export');
                  if (!res.ok) throw new Error('Export failed');
                  const disposition = res.headers.get('Content-Disposition');
                  const filename =
                    disposition?.match(/filename="(.+)"/)?.[1] ??
                    'monica-data-export.json';
                  const blob = await res.blob();
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = filename;
                  a.click();
                  URL.revokeObjectURL(url);
                  toast('Data exported');
                } catch {
                  toast('Failed to export data', 'error');
                } finally {
                  setExporting(false);
                }
              }}
              className="w-[140px] shrink-0 gap-1.5 text-[12px] text-v-blue hover:text-v-blue"
            >
              {exporting ? (
                <Loader2 size={12} className="animate-spin" />
              ) : (
                <Download size={12} />
              )}
              Download my data
            </Button>
            <p className="pt-1 text-[11px] text-muted-foreground">
              Export all personal data we hold about you as a machine-readable
              JSON file. This includes your profile, generation history with
              prompts and metadata, uploaded references, and usage statistics.
              Share tokens are redacted. No secrets or internal identifiers are
              included.
            </p>
          </div>
        </div>
      </div>

      {/* RIGHT: Quota - 50% */}
      <div className="flex w-full min-w-0 flex-col border-t border-border pt-5 lg:w-1/2 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
        <PageHeader
          title="Quota"
          description="Your free tier usage and limits."
        />

        <div className="flex flex-1 flex-col border border-border bg-card p-4">
          <div className="flex flex-1 flex-col gap-3">
            {/* Success Images */}
            <div className="flex items-center gap-3 border border-border bg-background px-4 py-3">
              <ImagePlay size={28} className="shrink-0 text-v-green" />
              <div className="flex-1">
                <p className="text-[14px] font-medium text-foreground">
                  Success Images
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Generated via Runway and saved to AWS S3
                </p>
              </div>
              <span className="text-sm font-semibold tabular-nums text-foreground">
                {quotaLoading ? (
                  <Loader2 size={14} className="animate-spin text-primary" />
                ) : (
                  <>
                    {generationCount}
                    <span className="text-muted-foreground">
                      {' '}
                      / {QUOTA.MAX_GENERATIONS}
                    </span>
                  </>
                )}
              </span>
            </div>

            {/* Prompt Tokens */}
            <div className="flex items-center gap-3 border border-border bg-background px-4 py-3">
              <BotMessageSquare size={28} className="shrink-0 text-v-purple" />
              <div className="flex-1">
                <p className="text-[14px] font-medium text-foreground">
                  Prompt Tokens Used
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Amazon Nova 2 Lite tokens for prompt engineering
                </p>
              </div>
              <span className="text-sm font-semibold tabular-nums text-foreground">
                {quotaLoading ? (
                  <Loader2 size={14} className="animate-spin text-primary" />
                ) : (
                  <>{promptTokens.toLocaleString()}</>
                )}
              </span>
            </div>

            {/* Caption Tokens */}
            <div className="flex items-center gap-3 border border-border bg-background px-4 py-3">
              <Bot size={28} className="shrink-0 text-v-teal" />
              <div className="flex-1">
                <p className="text-[14px] font-medium text-foreground">
                  Caption Tokens Used
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Amazon Nova 2 Lite tokens for AI captions
                </p>
              </div>
              <span className="text-sm font-semibold tabular-nums text-foreground">
                {quotaLoading ? (
                  <Loader2 size={14} className="animate-spin text-primary" />
                ) : (
                  <>{captionTokens.toLocaleString()}</>
                )}
              </span>
            </div>
          </div>

          <p className="mt-3 text-[11px] text-muted-foreground">
            Images are generated by Runway and permanently stored in Amazon S3.
            Token counts are real usage reported by Amazon Bedrock Nova 2 Lite:
            prompt tokens are recorded per image at generation time, and caption
            tokens are recorded when AI captions are generated via the share
            dialog.
          </p>
        </div>
      </div>

      {/* Delete Account Dialog */}
      <DeleteDialog
        open={showDeleteDialog}
        onOpenChange={(open) => {
          if (!open && !deleting) setShowDeleteDialog(false);
        }}
        title="Delete Account"
        description="This will permanently delete your account, all generated images, uploaded references, notes, and profile data. This action cannot be undone."
        deleting={deleting}
        onConfirm={async () => {
          setDeleting(true);
          try {
            const res = await fetch('/api/profile', {
              method: 'DELETE',
            });
            if (res.ok) {
              const { getBrowserBackend } =
                await import('@/lib/database/backend');
              const backend = getBrowserBackend();
              if (backend) await backend.auth.signOut();
              router.replace('/');
            } else {
              toast('Failed to delete account', 'error');
            }
          } catch (err) {
            console.error('Delete failed:', err);
            toast('Failed to delete account', 'error');
          } finally {
            setDeleting(false);
            setShowDeleteDialog(false);
          }
        }}
      />
    </div>
  );
}
