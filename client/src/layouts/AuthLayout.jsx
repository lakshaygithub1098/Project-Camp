import { Link, Outlet } from 'react-router-dom';
import { Logo } from '@/components/common/Logo';
import { ThemeToggleButton } from '@/components/common/ThemeToggle';
import { Range } from '@/components/common/Range';
export function AuthLayout() {
  return (
    <div className="flex min-h-full bg-surface">
      <div className="flex w-full flex-col px-6 py-7 lg:w-[52%] lg:px-12">
        <header className="flex items-center justify-between">
          <Logo />
          <ThemeToggleButton />
        </header>
        <main className="flex flex-1 items-center justify-center py-10">
          <div className="auth-form w-full max-w-[390px]">
            <Outlet />
          </div>
        </main>
        <Link className="text-xs text-subtle hover:text-brand" to="/">
          ← Back to home
        </Link>
      </div>
      <aside className="relative m-3 hidden flex-1 overflow-hidden rounded-2xl bg-sidebar text-white lg:block">
        <div className="absolute left-[10%] right-[9%] top-[12%]">
          <h2 className="max-w-lg text-[clamp(2.4rem,4vw,4.6rem)] font-bold leading-[1.05] tracking-[-.05em]">
            A clear view of the work ahead.
          </h2>
          <p className="mt-5 max-w-sm text-base leading-7 text-white/85">
            Pick up a task, check in with your team and keep the next deadline in sight.
          </p>
        </div>
        <Range className="absolute bottom-0 right-0 h-[46%] w-[136%] max-w-none" />
      </aside>
    </div>
  );
}
