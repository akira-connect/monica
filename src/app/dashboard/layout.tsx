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
