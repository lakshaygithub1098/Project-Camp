import { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from './Button';
const SIZES = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};
const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
export function Modal({
  isOpen,
  onClose,
  title,
  description,
  size = 'md',
  children,
  footer,
  closeOnOverlayClick = true,
}) {
  const panelRef = useRef(null);
  const previouslyFocused = useRef(null);
  // Keep focus inside the dialog: Escape closes, Tab cycles.
  const onKeyDown = useCallback(
    (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const focusable = Array.from(panelRef.current.querySelectorAll(FOCUSABLE)).filter(
        (element) => element.offsetParent !== null,
      );
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    },
    [onClose],
  );
  useEffect(() => {
    if (!isOpen) return;
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [isOpen, onKeyDown]);

  // Only move focus when opening or closing, never while editing a field.
  useEffect(() => {
    if (!isOpen) return;
    previouslyFocused.current = document.activeElement;
    // Prevent the page behind the overlay from scrolling.
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    // Focus the first field so keyboard users land inside the dialog.
    const focusTimer = window.setTimeout(() => {
      const target = panelRef.current?.querySelector('input:not([type=hidden]):not([disabled]), textarea, select')
        ?? panelRef.current?.querySelector(FOCUSABLE);
      target?.focus();
    }, 0);
    return () => {
      document.body.style.overflow = overflow;
      window.clearTimeout(focusTimer);
      previouslyFocused.current?.focus?.();
    };
  }, [isOpen]);
  if (!isOpen) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div
        className="absolute inset-0 animate-fade-in bg-slate-950/45 backdrop-blur-[3px]"
        onClick={closeOnOverlayClick ? onClose : undefined}
        aria-hidden
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        aria-describedby={description ? 'modal-description' : undefined}
        className={cn(
          'relative z-10 flex max-h-[92dvh] w-full flex-col animate-scale-in',
          'rounded-t-2xl border border-border bg-surface shadow-pop sm:rounded-2xl',
          SIZES[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border p-5">
          <div className="min-w-0 space-y-1">
            <h2 id="modal-title" className="text-lg tracking-tight font-semibold text-fg">
              {title}
            </h2>
            {description && (
              <p id="modal-description" className="text-sm text-muted">
                {description}
              </p>
            )}
          </div>

          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close dialog">
            <X className="h-4 w-4" aria-hidden />
          </Button>
        </div>

        <div className="scrollbar-thin flex-1 overflow-y-auto p-5">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2 rounded-b-2xl border-t border-border bg-elevated/60 p-4">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
