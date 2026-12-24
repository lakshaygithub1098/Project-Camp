import { useEffect, useState } from 'react';
import { DndContext, useDroppable, pointerWithin, rectIntersection } from '@dnd-kit/core';
import { ListChecks, Plus, Search, Circle, CircleDashed, CheckCircle2 } from 'lucide-react';
import { useProjectContext } from '@/hooks/useProjectContext';
import {
  useCreateTask,
  useDeleteTask,
  useTasks,
  useUpdateTask,
  useUpdateTaskStatus,
} from '@/hooks/useTasks';
import { useMembers } from '@/hooks/useMembers';
import { can } from '@/lib/permissions';
import { TaskCard } from '@/components/tasks/TaskCard';
import { TaskFormModal } from '@/components/tasks/TaskFormModal';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  Select,
  SkeletonGrid,
} from '@/components/ui';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { TASK_STATUS_LABEL, TASK_PRIORITY_OPTIONS, TASK_STATUS_OPTIONS } from '@/lib/constants';
import { TaskStatus } from '@/types';
import { displayName } from '@/lib/format';
const COLUMNS = [TaskStatus.TODO, TaskStatus.IN_PROGRESS, TaskStatus.DONE];

function BoardColumn({ status, children }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section
      ref={setNodeRef}
      aria-label={TASK_STATUS_LABEL[status]}
      className={`min-h-52 min-w-0 space-y-3 rounded-2xl p-2.5 transition-colors ${isOver ? 'bg-brand-subtle ring-2 ring-brand' : 'bg-elevated'}`}
    >
      {children}
    </section>
  );
}

function detectColumn(args) {
  return args.pointerCoordinates ? pointerWithin(args) : rectIntersection(args);
}

export default function ProjectTasks() {
  const { projectId, role } = useProjectContext();
  const { data: members } = useMembers(projectId);
  const createTask = useCreateTask(projectId);
  const deleteTask = useDeleteTask(projectId);
  const updateStatus = useUpdateTaskStatus(projectId);
  const [editingTask, setEditingTask] = useState();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(1);
  const term = useDebouncedValue(search.trim());
  const tasksQuery = useTasks(projectId, { ...filters, search: term, page, limit: 12 });
  const { items = [], total = 0, pages = 0 } = tasksQuery.data ?? {};
  // The final task on a page may have been deleted or moved to another status.
  useEffect(() => {
    if (tasksQuery.data && page > Math.max(1, pages)) setPage(Math.max(1, pages));
  }, [tasksQuery.data, page, pages]);
  function changeFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  }
  function clearFilters() {
    setSearch('');
    setFilters({});
    setPage(1);
  }
  // Hook instance for the task currently being edited.
  const updateTask = useUpdateTask(projectId, editingTask?._id ?? '');
  const canManage = can.manageTasks(role);
  const canDrag = canManage && !filters.status;
  function moveTask({ active, over }) {
    if (!canDrag || updateStatus.isPending || !over || active.data.current.status === over.id)
      return;
    updateStatus.mutate({ taskId: active.id, status: over.id });
  }
  const hasFilters = Boolean(term || filters.assignedTo || filters.status || filters.priority);
  const columns = filters.status ? [filters.status] : COLUMNS;
  const grouped = columns.map((status) => ({
    status,
    tasks: items.filter((task) => task.status === status),
  }));
  const openCreate = () => {
    setEditingTask(undefined);
    setIsFormOpen(true);
  };
  const openEdit = (task) => {
    setEditingTask(task);
    setIsFormOpen(true);
  };
  const handleSubmit = async (values) => {
    if (editingTask) {
      await updateTask.mutateAsync(values);
    } else {
      await createTask.mutateAsync(values);
    }
  };
  const confirmDelete = async () => {
    if (!taskToDelete) return;
    await deleteTask.mutateAsync(taskToDelete._id);
    setTaskToDelete(null);
  };
  const newTaskButton = canManage ? (
    <Button leftIcon={<Plus className="h-4 w-4" aria-hidden />} onClick={openCreate}>
      New task
    </Button>
  ) : null;
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="min-w-[12rem] flex-1 sm:max-w-xs">
          <Input
            type="search"
            placeholder="Search tasks…"
            aria-label="Search tasks"
            leftIcon={<Search className="h-4 w-4" aria-hidden />}
            maxLength={100}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>

        <Select
          aria-label="Filter by assignee"
          placeholder="All assignees"
          className="w-auto min-w-[10rem] max-w-[min(15rem,80vw)]"
          options={(members ?? []).map((member) => ({
            value: member.user._id,
            label: displayName(member.user),
          }))}
          value={filters.assignedTo ?? ''}
          onChange={(event) => changeFilter('assignedTo', event.target.value)}
        />
        <Select
          aria-label="Filter by status"
          placeholder="All statuses"
          options={TASK_STATUS_OPTIONS}
          value={filters.status ?? ''}
          onChange={(event) => changeFilter('status', event.target.value)}
        />
        <Select
          aria-label="Filter by priority"
          placeholder="All priorities"
          options={TASK_PRIORITY_OPTIONS}
          value={filters.priority ?? ''}
          onChange={(event) => changeFilter('priority', event.target.value)}
        />
        {(hasFilters || search) && (
          <Button variant="secondary" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
        <div className="ml-auto">{newTaskButton}</div>
      </div>
      {tasksQuery.isError ? (
        <ErrorState
          error={tasksQuery.error}
          onRetry={() => tasksQuery.refetch()}
          title="Could not load tasks"
        />
      ) : tasksQuery.isLoading || search.trim() !== term ? (
        <SkeletonGrid count={6} />
      ) : total === 0 ? (
        <EmptyState
          icon={<ListChecks className="h-5 w-5" aria-hidden />}
          title={hasFilters ? 'No matching tasks' : 'No tasks yet'}
          description={
            hasFilters
              ? 'Try another search or clear the filters.'
              : 'Tasks will appear here when added.'
          }
        />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <span aria-live="polite">
              Showing {items.length} of {total} tasks · Newest first
            </span>
            {pages > 1 && (
              <div className="flex items-center gap-3">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </Button>
                <span>
                  Page {page} of {pages}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page >= pages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
          <DndContext onDragEnd={moveTask} collisionDetection={detectColumn}>
            <div className={filters.status ? 'max-w-xl' : 'grid gap-4 md:grid-cols-3'}>
              {grouped.map(({ status, tasks }) => (
                <BoardColumn key={status} status={status}>
                  <header className="flex items-center gap-2 px-1 pt-1">
                    {status === 'todo' ? (
                      <Circle size={16} className="text-subtle" />
                    ) : status === 'done' ? (
                      <CheckCircle2 size={16} className="text-success" />
                    ) : (
                      <CircleDashed size={16} className="text-brand" />
                    )}
                    <h2 className="text-sm font-semibold text-fg">{TASK_STATUS_LABEL[status]}</h2>
                    <span className="rounded-md bg-surface px-2 py-0.5 text-xs font-medium text-muted">
                      {tasks.length}
                    </span>
                  </header>

                  <div className="space-y-3">
                    {tasks.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-xs text-subtle">
                        No tasks on this page
                      </p>
                    ) : (
                      tasks.map((task) => (
                        <TaskCard
                          key={task._id}
                          task={task}
                          projectId={projectId}
                          canManage={canManage}
                          canDrag={canDrag}
                          moving={updateStatus.isPending}
                          onStatusChange={(nextStatus) =>
                            updateStatus.mutate({ taskId: task._id, status: nextStatus })
                          }
                          onEdit={() => openEdit(task)}
                          onDelete={() => setTaskToDelete(task)}
                        />
                      ))
                    )}
                  </div>
                </BoardColumn>
              ))}
            </div>
          </DndContext>
        </>
      )}

      <TaskFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSubmit={handleSubmit}
        projectId={projectId}
        task={editingTask}
        isSubmitting={createTask.isPending || updateTask.isPending}
      />

      <ConfirmDialog
        isOpen={Boolean(taskToDelete)}
        onClose={() => setTaskToDelete(null)}
        onConfirm={() => void confirmDelete()}
        title="Delete task"
        message={`“${taskToDelete?.title}” and its subtasks will be permanently removed. This cannot be undone.`}
        isLoading={deleteTask.isPending}
      />
    </>
  );
}
