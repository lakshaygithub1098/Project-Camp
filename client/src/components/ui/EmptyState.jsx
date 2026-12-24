import { cn } from '@/lib/cn';
export function EmptyState({ icon, title, description, action, className }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-border shadow-card',
        'bg-surface px-6 py-14 text-center',
        className,
      )}
    >
      {icon && (
        <div
          className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ring-4 ring-brand/5 bg-brand-subtle text-brand"
          aria-hidden
        >
          {icon}
        </div>
      )}

      <h3 className="text-base font-semibold text-fg">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
