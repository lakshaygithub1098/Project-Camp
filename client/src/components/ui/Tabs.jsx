import { LayoutGrid, Columns3, MessageSquare, Users, NotebookPen, Settings } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/cn';
/**
 * Route-driven tabs. Using links rather than local state means each tab is
 * bookmarkable and the browser back button behaves as users expect.
 */
const icons = {
  Overview: LayoutGrid,
  Tasks: Columns3,
  Chat: MessageSquare,
  Members: Users,
  Notes: NotebookPen,
  Settings,
};
export function Tabs({ items, className }) {
  return (
    <div className={cn('border-b border-border', className)}>
      <nav
        className="-mb-px grid grid-cols-3 gap-1 sm:flex sm:overflow-x-auto"
        aria-label="Sections"
      >
        {items.map((item) => {
          const Icon = icons[item.label];
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex shrink-0 items-center justify-center gap-1 rounded-md border-b-2 px-1 py-2.5 text-xs sm:gap-2 sm:rounded-none sm:px-3 sm:text-sm font-semibold transition-colors',
                  isActive
                    ? 'border-brand text-fg max-sm:bg-brand-subtle'
                    : 'border-transparent text-muted hover:bg-elevated hover:text-fg',
                )
              }
            >
              {Icon && <Icon size={16} className="max-[360px]:hidden" />}
              {item.label}
              {item.count !== undefined && item.count > 0 && (
                <span className="hidden rounded-full bg-elevated sm:inline px-1.5 py-0.5 text-xs font-medium text-muted">
                  {item.count}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
