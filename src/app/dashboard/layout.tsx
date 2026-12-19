import { redirect } from 'next/navigation';
import { Sidebar } from '@/components/sidebar';
import { AuthProvider, type AuthUser } from '@/components/auth-provider';
import { ToastProvider } from '@/components/toast';
import { getServerSession } from '@/lib/authentication/auth';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();

  // No session and backend is configured → redirect to /cloud
  if (
    !session &&
    process.env.AMPLIFY_BACKEND_URL &&
    process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
  ) {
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

  return (
    <AuthProvider user={user}>
      <ToastProvider>
        <div className="flex h-screen overflow-hidden">
          <Sidebar />
          <main
            className="ml-[220px] flex-1 overflow-y-auto p-6"
            style={{ scrollbarWidth: 'none' }}
          >
            {children}
          </main>
        </div>
      </ToastProvider>
    </AuthProvider>
  );
}
