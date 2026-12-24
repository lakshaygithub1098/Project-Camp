import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Palette } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { PageHeader, ThemeToggle } from '@/components/common';
import { Button, Card, CardBody, CardHeader, ConfirmDialog } from '@/components/ui';
export default function Settings() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [isSignOutOpen, setIsSignOutOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const handleSignOut = async () => {
    setIsSigningOut(true);
    await logout();
    navigate('/login', { replace: true });
  };
  return (
    <>
      <PageHeader title="Settings" description="Appearance and session preferences." />

      <div className="max-w-3xl space-y-5">
        <Card>
          <CardHeader
            title={
              <span className="inline-flex items-center gap-2">
                <Palette className="h-4 w-4" aria-hidden />
                Appearance
              </span>
            }
            description="Choose a theme, or follow your operating system."
          />
          <CardBody>
            <ThemeToggle />
            <p className="mt-3 text-xs text-subtle">Your theme is saved on this device.</p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Keyboard shortcuts" description="Jump to a page, project or chat." />
          <CardBody className="flex items-center justify-between text-sm">
            <span>Open search</span>
            <kbd className="rounded-md border bg-elevated px-2 py-1 text-xs">Ctrl / ⌘ + K</kbd>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Session" description="Sign out of this device." />
          <CardBody>
            <Button
              variant="secondary"
              leftIcon={<LogOut className="h-4 w-4" aria-hidden />}
              onClick={() => setIsSignOutOpen(true)}
            >
              Sign out
            </Button>
          </CardBody>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={isSignOutOpen}
        onClose={() => setIsSignOutOpen(false)}
        onConfirm={() => void handleSignOut()}
        title="Sign out"
        message="You'll need to sign in again to access your projects."
        confirmLabel="Sign out"
        tone="primary"
        isLoading={isSigningOut}
      />
    </>
  );
}
