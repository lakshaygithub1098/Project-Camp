import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useProjects } from '@/hooks/useProjects';
import { Menu } from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { Sidebar, JumpMenu } from '@/components/common/Sidebar';
import { UserMenu } from '@/components/common/UserMenu';
import { NotificationBell } from '@/components/common/NotificationBell';
import { ThemeToggleButton } from '@/components/common/ThemeToggle';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { VerifyEmailBanner } from '@/components/common/VerifyEmailBanner';
import { Button } from '@/components/ui';
/** Sidebar + topbar shell for every authenticated page. */
export function DashboardLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const { data: projects = [] } = useProjects();
  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);
  return (
    <div className="min-h-dvh bg-bar">
      <header className="sticky top-0 z-20 flex h-12 items-center gap-1 bg-bar px-2 sm:grid sm:grid-cols-[1fr_2fr_1fr] sm:gap-3 sm:px-3">
        <div className="flex items-center text-white">
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/15 hover:text-white lg:hidden"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" aria-hidden />
          </Button>
          <Logo
            to="/dashboard"
            className="hidden [&_img]:size-7 sm:inline-flex sm:max-lg:[&_img]:hidden lg:ml-1"
          />
        </div>
        <JumpMenu projects={projects} onClose={() => setIsSidebarOpen(false)} />
        <div className="flex items-center justify-end gap-0.5 sm:gap-1">
          <ThemeToggleButton className="text-white/90 hover:bg-white/15 hover:text-white" />
          <NotificationBell />
          <UserMenu />
        </div>
      </header>
      <Sidebar projects={projects} isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
      <div className="bg-sidebar lg:ml-64">
        <main className="flex min-h-[calc(100dvh-3rem)] flex-col bg-bg px-4 py-5 sm:px-7 lg:rounded-tl-xl">
          <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col">
            <VerifyEmailBanner />
            {/* Keyed by path so a crash on one page clears when the user navigates. */}
            <ErrorBoundary resetKey={location.pathname}>
              <Outlet />
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
}
