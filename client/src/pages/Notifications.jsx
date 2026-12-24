import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, Trash2 } from 'lucide-react';
import { useNotifications } from '@/hooks/useNotifications';
import { PageHeader } from '@/components/common';
import { Button, Card, EmptyState, ErrorState, SkeletonList } from '@/components/ui';
import { formatRelative } from '@/lib/format';

function destination(item) {
  if (!item.project) return '/projects';
  const root = '/projects/' + item.project._id;
  if (item.task) return root + '/tasks/' + item.task;
  return item.type === 'chat' ? root + '/chat' : root;
}

export default function Notifications() {
  const [onlyUnread, setOnlyUnread] = useState(false);
  const { query, items, unread, markAll, markRead, remove } = useNotifications(onlyUnread);
  return (
    <>
      <PageHeader
        title="Inbox"
        description={`${unread} unread · Latest 50 updates`}
        action={
          <Button variant="secondary" disabled={!unread} onClick={markAll}>
            Mark all as read
          </Button>
        }
      />
      {query.isLoading ? (
        <SkeletonList rows={4} />
      ) : query.isError ? (
        <ErrorState
          error={query.error}
          onRetry={() => query.refetch()}
          title="Could not load notifications"
        />
      ) : !items.length && !onlyUnread ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="No notifications yet"
          description="You’ll see alerts when someone adds you to a project, assigns you a task, comments on your task or sends a chat message while you’re away."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="flex gap-1 border-b p-3">
            {['All updates', 'Unread'].map((label, i) => (
              <button
                key={label}
                aria-pressed={onlyUnread === Boolean(i)}
                onClick={() => setOnlyUnread(Boolean(i))}
                className="rounded-lg px-3 py-2 text-[13px] font-medium text-muted hover:bg-elevated aria-pressed:bg-brand-subtle aria-pressed:text-brand"
              >
                {label}
              </button>
            ))}
          </div>
          {!items.length && (
            <p className="p-8 text-center text-sm text-muted">You’re all caught up.</p>
          )}
          <ul className="divide-y divide-border">
            {items.map((item) => (
              <li
                key={item._id}
                className="flex items-center gap-1 px-3 hover:bg-elevated/50 sm:px-5"
              >
                <Link
                  to={destination(item)}
                  onClick={() => {
                    if (!item.read) markRead(item._id);
                  }}
                  className="flex min-w-0 flex-1 items-center gap-3 py-4 text-sm hover:text-brand"
                >
                  <span
                    className={
                      item.read ? 'w-2 shrink-0' : 'h-2 w-2 shrink-0 rounded-full bg-brand'
                    }
                  >
                    {!item.read && <span className="sr-only">Unread</span>}
                  </span>
                  <div className="min-w-0 break-words">
                    <p className={item.read ? 'text-muted' : 'font-semibold text-fg'}>
                      {item.text}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {item.project?.name} · {formatRelative(item.createdAt)}
                    </p>
                  </div>
                </Link>
                {!item.read && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Mark as read"
                    title="Mark as read"
                    onClick={() => markRead(item._id)}
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Delete notification"
                  title="Delete notification"
                  onClick={() => remove(item._id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
