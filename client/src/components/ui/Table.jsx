import { cn } from '@/lib/cn';
/**
 * Thin wrappers over semantic table elements. The horizontal scroll container
 * keeps wide tables usable on small screens without breaking the layout.
 */
export function Table({ children, className }) {
    return (<div className={cn('scrollbar-thin overflow-x-auto rounded-xl border border-border', className)}>
      <table className="w-full border-collapse text-sm max-sm:block">{children}</table>
    </div>);
}
export function THead({ children }) {
    return (<thead className="bg-elevated max-sm:sr-only">
      <tr className="border-b border-border text-left">{children}</tr>
    </thead>);
}
export function TH({ className, children, ...props }) {
    return (<th scope="col" className={cn('whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted', className)} {...props}>
      {children}
    </th>);
}
export function TBody({ children }) {
    return <tbody className="divide-y divide-border bg-surface max-sm:block">{children}</tbody>;
}
export function TR({ children, className }) {
    return <tr className={cn('transition-colors hover:bg-elevated/60 max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:justify-between max-sm:p-3', className)}>{children}</tr>;
}
export function TD({ className, children, ...props }) {
    return (<td className={cn('min-w-0 px-4 py-3 align-middle text-fg max-sm:px-1 max-sm:py-1 max-sm:first:w-full', className)} {...props}>
      {children}
    </td>);
}
