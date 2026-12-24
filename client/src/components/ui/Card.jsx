import { cn } from '@/lib/cn';
export function Card({ interactive, className, ...props }) {
  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-surface shadow-card',
        interactive && 'transition-all hover:border-brand/30 hover:shadow-card-hover',
        className,
      )}
      {...props}
    />
  );
}
export function CardHeader({ title, description, action, className }) {
  return (
    <div
      className={cn(
        'flex items-start justify-between gap-4 border-b border-border px-5 py-4',
        className,
      )}
    >
      <div className="min-w-0 space-y-1">
        <h3 className="text-base font-bold text-fg">{title}</h3>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function CardBody({ className, ...props }) {
  return <div className={cn('p-5', className)} {...props} />;
}
export function CardFooter({ className, ...props }) {
  return (
    <div
      className={cn('flex items-center justify-end gap-2 border-t border-border p-4', className)}
      {...props}
    />
  );
}
