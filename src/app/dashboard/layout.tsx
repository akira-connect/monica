import { redirect } from 'next/navigation';
import { Sidebar } from '@/components/sidebar';
import { AuthProvider, type AuthUser } from '@/components/auth-provider';
import { ToastProvider } from '@/components/toast';
import { getServerSession } from '@/lib/authentication/auth';
import { createClientFromEnv } from '@aws-amplifygen3/backend-client-js';
import { getDownloadUrl } from '@/lib/storage/aws-s3';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();

  // No session → redirect to sign-in.
  // This covers both: (a) backend configured but no session cookie,
  // and (b) backend not configured (env vars missing = no auth possible).
  if (!session) {
    redirect('/cloud');
  }

  const user: AuthUser | null = session?.user
    ? {
        id: session.user.id,
        name: session.user.name ?? undefined,
        email: session.user.email ?? undefined,
        image: session.user.image ?? undefined,
      }
    : null;

  // Fetch DB profile server-side so the first render already has the
  // user-edited name and avatar. Without this, the sidebar briefly
  // flashes the Google OAuth defaults before the profile page's
  // client-side fetch patches the context.
  let initialProfile: { name?: string; image?: string } | undefined;

  if (session?.user?.id && session.access_token) {
    try {
      const backend = createClientFromEnv({
        webTokenProvider: () => session.access_token!,
      });
      const { data } = await backend
        .from('profiles')
        .select('name, avatar_url')
        .eq('id', session.user.id)
        .single();

      if (data) {
        const dbName = (data as { name: string }).name;
        const dbAvatar = (data as { avatar_url: string }).avatar_url;

        const patch: { name?: string; image?: string } = {};
        if (dbName) patch.name = dbName;
        if (dbAvatar) {
          if (dbAvatar.startsWith('profile-photo/')) {
            try {
              patch.image = await getDownloadUrl(dbAvatar, 86400);
            } catch {
              // Fall back to session image
            }
          } else if (dbAvatar) {
            patch.image = dbAvatar;
          }
        }
        if (Object.keys(patch).length > 0) initialProfile = patch;
      }
    } catch {
      // Silent - first visit or DB not available, use session defaults
    }
  }

  return (
    <AuthProvider user={user} initialProfile={initialProfile}>
      <ToastProvider>
        <div className="min-h-screen md:flex md:h-screen md:overflow-hidden">
          <Sidebar />
          <main
            className="min-w-0 px-4 py-4 sm:px-5 sm:py-5 md:ml-[220px] md:h-screen md:flex-1 md:overflow-y-auto md:p-6"
            style={{ scrollbarWidth: 'none' }}
          >
            {children}
          </main>
        </div>
      </ToastProvider>
    </AuthProvider>
  );
}
