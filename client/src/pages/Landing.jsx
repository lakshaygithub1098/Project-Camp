import { Link } from 'react-router-dom';
import { ArrowRight, Columns3, MessagesSquare, NotebookPen } from 'lucide-react';
import { Logo, ThemeToggleButton } from '@/components/common';
import { WorkspacePreview } from '@/components/common/WorkspacePreview';
import { useAuth } from '@/hooks/useAuth';

const features = [
  [Columns3, 'Plan the work', 'Assign tasks, set deadlines and drag cards across a shared board.'],
  [
    MessagesSquare,
    'Talk it through',
    'Each project has a live chat. See who’s around and catch up on missed messages.',
  ],
  [
    NotebookPen,
    'Keep a record',
    'Save decisions in shared notes and follow changes in your project activity feed.',
  ],
];
export default function Landing() {
  const { isAuthenticated } = useAuth();
  const start = isAuthenticated ? '/dashboard' : '/register';
  return (
    <div className="min-h-screen bg-surface">
      <div className="relative isolate overflow-x-clip">
        <header className="mx-auto flex h-20 max-w-[1260px] items-center justify-between gap-2 px-3 sm:px-10">
          <Logo className="max-[360px]:gap-1.5 max-[360px]:text-base" />
          <nav className="hidden gap-8 text-sm font-medium text-muted md:flex">
            <a className="hover:text-brand" href="#preview">
              Explore workspace
            </a>
            <a className="hover:text-brand" href="#features">
              Features
            </a>
          </nav>
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <ThemeToggleButton className="hidden sm:flex" />
            {!isAuthenticated && (
              <Link
                className="shrink-0 text-sm font-medium hover:text-brand max-[360px]:text-xs"
                to="/login"
              >
                Sign in
              </Link>
            )}
            <Link
              className="shrink-0 rounded-md bg-brand px-3.5 py-2 text-[13px] max-[360px]:px-2 font-bold text-brand-fg hover:bg-brand-hover sm:px-5 sm:py-3 sm:text-sm"
              to={start}
            >
              {isAuthenticated ? 'Dashboard' : 'Get started'}
            </Link>
          </div>
        </header>
        <main className="relative mx-auto px-4 pt-10 text-center sm:pt-14">
          <h1 className="mx-auto max-w-[1280px] text-balance text-[clamp(min(11vw,2.9rem),5.15vw,4.75rem)] font-bold leading-[1.05] tracking-[-.055em]">
            One home for <span className="text-brand">your team’s work.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-[640px] text-balance text-base leading-7 text-muted sm:text-xl">
            Bring tasks, conversations and shared notes together in one workspace for every project.
          </p>
          <Link
            to={start}
            className="mt-7 inline-flex items-center gap-3 rounded-md bg-brand px-7 py-4 text-[15px] font-bold text-brand-fg transition hover:bg-brand-hover"
          >
            {isAuthenticated ? 'Open workspace' : 'Start for free'}
            <ArrowRight size={17} />
          </Link>
          <div className="relative mx-auto mt-12 max-w-[1040px] pb-14 sm:mt-14 sm:pb-20">
            <div className="preview-backdrop" aria-hidden />
            <div aria-hidden className="hidden xl:block">
              <span className="absolute -left-16 top-12 -z-10 size-28 -rotate-12 rounded-[50%_50%_0_50%] bg-[#ecb22e]" />
              <span className="absolute -left-24 top-48 -z-10 size-12 rounded-full bg-[#e01e5a]" />
              <span className="absolute -right-[74px] bottom-[28%] -z-10 size-36 rotate-12 rounded-[50%_50%_50%_0] bg-[#2eb67d]" />
              <span className="absolute -right-24 top-[34%] -z-10 size-14 rounded-full bg-[#36c5f0]" />
            </div>
            <WorkspacePreview />
          </div>
        </main>
      </div>
      <section
        id="features"
        className="mx-auto grid max-w-[1100px] gap-9 px-7 py-14 md:grid-cols-3"
      >
        {features.map(([Icon, title, copy]) => (
          <div key={title}>
            <Icon size={23} className="mb-4 text-brand" />
            <h2 className="text-xl font-bold">{title}</h2>
            <p className="mt-2 text-[15px] leading-6 text-muted">{copy}</p>
          </div>
        ))}
      </section>
      <footer className="mx-auto flex max-w-[1100px] items-center justify-between border-t px-6 py-7">
        <Logo />
        <Link className="text-sm font-medium text-brand" to={start}>
          {isAuthenticated ? 'Dashboard' : 'Create account'} →
        </Link>
      </footer>
    </div>
  );
}
