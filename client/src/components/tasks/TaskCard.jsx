import { Link } from 'react-router-dom';
import { CalendarClock, ListChecks, Paperclip, GripVertical, Pencil, Trash2 } from 'lucide-react';
import { useDraggable } from '@dnd-kit/core';
import { Avatar, PriorityBadge, StatusBadge, Select } from '@/components/ui';
import { displayName, formatDate, isOverdue } from '@/lib/format';
import { TASK_STATUS_OPTIONS } from '@/lib/constants';
import { cn } from '@/lib/cn';
export function TaskCard({
  task,
  projectId,
  canManage,
  canDrag,
  moving,
  onStatusChange,
  onEdit,
  onDelete,
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } =
    useDraggable({
      id: task._id,
      data: { status: task.status },
      disabled: !canDrag || moving,
    });
  const overdue = isOverdue(task.dueDate) && task.status !== 'done';
  return (
    <div
      ref={setNodeRef}
      style={
        transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined
      }
      className={cn(
        'group relative rounded-xl border border-border bg-surface p-4 shadow-card transition-shadow hover:shadow-card-hover',
        isDragging && 'z-10 shadow-lg ring-2 ring-brand',
      )}
    >
      <div className="flex items-center gap-1">
        {canDrag && (
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            disabled={moving}
            aria-label={`Move ${task.title}`}
            title="Drag to change status"
            className="-ml-2 touch-none cursor-grab rounded p-1 text-subtle hover:bg-elevated hover:text-brand active:cursor-grabbing"
          >
            <GripVertical size={18} aria-hidden />
          </button>
        )}
        <span className="flex-1 text-[11px] font-medium tracking-wide text-subtle">
          #{task._id.slice(-5).toUpperCase()}
        </span>

        {canManage && (
          <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
            <button
              type="button"
              aria-label={'Edit ' + task.title}
              onClick={onEdit}
              className="rounded px-1.5 py-0.5 text-xs font-medium text-muted transition-colors hover:text-fg"
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              aria-label={'Delete ' + task.title}
              onClick={onDelete}
              className="rounded px-1.5 py-0.5 text-xs font-medium text-muted transition-colors hover:text-danger"
            >
              <Trash2 size={15} />
            </button>
          </div>
        )}
      </div>

      <Link
        to={`/projects/${projectId}/tasks/${task._id}`}
        className="mt-2 line-clamp-2 break-words text-sm font-semibold tracking-tight hover:text-brand"
      >
        {task.title}
      </Link>
      {task.description && (
        <p className="mt-1.5 line-clamp-2 break-words text-xs text-muted">{task.description}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1.5 empty:hidden">
        <PriorityBadge priority={task.priority} />

        {task.dueDate && (
          <span
            className={cn(
              'inline-flex items-center gap-1 text-xs',
              overdue ? 'font-medium text-danger' : 'text-muted',
            )}
          >
            <CalendarClock className="h-3 w-3" aria-hidden />
            {formatDate(task.dueDate.slice(0, 10))}
          </span>
        )}

        {task.attachments?.length > 0 && (
          <span className="inline-flex items-center gap-1 text-xs text-muted">
            <Paperclip className="h-3 w-3" aria-hidden />
            {task.attachments.length}
          </span>
        )}

        {task.subtasks && task.subtasks.length > 0 && (
          <span className="inline-flex items-center gap-1 text-xs text-muted">
            <ListChecks className="h-3 w-3" aria-hidden />
            {task.subtasks.filter((subtask) => subtask.isCompleted).length}/{task.subtasks.length}
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        {task.assignedTo ? (
          <span className="inline-flex min-w-0 flex-1 items-center gap-2">
            <Avatar
              name={displayName(task.assignedTo)}
              src={task.assignedTo.avatar?.url}
              size="xs"
            />
            <span className="truncate text-xs text-muted">{displayName(task.assignedTo)}</span>
          </span>
        ) : (
          <span className="text-xs text-subtle">Unassigned</span>
        )}

        {canManage ? (
          <Select
            disabled={moving}
            aria-label={`Status for ${task.title}`}
            options={TASK_STATUS_OPTIONS}
            value={task.status}
            onChange={(event) => onStatusChange(event.target.value)}
            className="h-7 w-auto max-w-full py-0 pl-2 pr-7 text-xs"
          />
        ) : (
          <StatusBadge status={task.status} />
        )}
      </div>
    </div>
  );
}
