import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { projectService } from '@/services';
import { CalendarDays, CheckCircle2, ListChecks, Users } from 'lucide-react';
import { useProjectContext } from '@/hooks/useProjectContext';
import { useProject } from '@/hooks/useProjects';
import { useTaskSummary } from '@/hooks/useTasks';
import { useMembers } from '@/hooks/useMembers';
import { StatCard } from '@/components/dashboard/StatCard';
import { ProgressBar } from '@/components/dashboard/ProgressBar';
import {
  Avatar,
  Card,
  CardBody,
  CardHeader,
  RoleBadge,
  Skeleton,
  StatusBadge,
} from '@/components/ui';
import { displayName, formatDate, formatRelative } from '@/lib/format';

export default function ProjectOverview() {
  const { projectId } = useProjectContext();
  const activity = useQuery({
    queryKey: ['projectActivity', projectId],
    queryFn: () => projectService.activity(projectId),
    enabled: Boolean(projectId),
    staleTime: 0,
  });
  const { data: project } = useProject(projectId);
  const { data: tasks, isLoading: tasksLoading, isError: tasksFailed } = useTaskSummary(projectId);
  const { data: members, isLoading: membersLoading } = useMembers(projectId);
  const total = tasks?.total ?? 0;
  const doneCount = tasks?.byStatus.done ?? 0;
  const activeCount = tasks?.byStatus.in_progress ?? 0;
  const recent = tasks?.recentTasks.slice(0, 5) ?? [];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Tasks" value={total} Icon={ListChecks} isLoading={tasksLoading} />
        <StatCard
          label="Completed"
          value={doneCount}
          Icon={CheckCircle2}
          tone="success"
          isLoading={tasksLoading}
        />
        <StatCard
          label="In progress"
          value={activeCount}
          Icon={ListChecks}
          tone="info"
          isLoading={tasksLoading}
        />
        <StatCard
          label="Members"
          value={members?.length ?? 0}
          Icon={Users}
          tone="warning"
          isLoading={membersLoading}
        />
      </div>

      {tasksFailed && (
        <div className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3">
          <p className="text-sm text-fg">Could not load task totals. Please refresh the project.</p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <Card>
            <CardHeader title="Recent tasks" description="The five most recently updated" />

            {tasksLoading ? (
              <CardBody className="space-y-3">
                {Array.from({ length: 4 }, (_, index) => (
                  <Skeleton key={index} className="h-10" />
                ))}
              </CardBody>
            ) : recent.length === 0 ? (
              <CardBody>
                <p className="text-sm text-muted">
                  No tasks yet.{' '}
                  <Link to="tasks" className="font-medium text-brand hover:opacity-80">
                    Create the first one
                  </Link>
                  .
                </p>
              </CardBody>
            ) : (
              <ul className="divide-y divide-border">
                {recent.map((task) => (
                  <li key={task._id}>
                    <Link
                      to={`/projects/${projectId}/tasks/${task._id}`}
                      className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-elevated/60"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-fg">{task.title}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          Updated {formatRelative(task.updatedAt)}
                        </p>
                      </div>
                      <StatusBadge status={task.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Recent activity" description="Latest 20 project updates" />
            <CardBody>
              <button
                type="button"
                onClick={() => activity.refetch()}
                disabled={activity.isFetching}
                className="mb-3 text-xs font-medium text-brand disabled:opacity-60"
              >
                {activity.isFetching ? 'Refreshing…' : 'Refresh activity'}
              </button>
              {activity.isLoading ? (
                <Skeleton className="h-14" />
              ) : activity.isError ? (
                <p className="text-sm text-muted">Couldn't load activity. Try refreshing.</p>
              ) : !activity.data?.length ? (
                <p className="text-sm text-muted">New project updates will appear here.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {activity.data.map((item) => (
                    <li key={item._id} className="flex items-start gap-3 py-3">
                      <Avatar
                        name={item.actor ? displayName(item.actor) : 'Former user'}
                        src={item.actor?.avatar?.url}
                        size="sm"
                      />
                      <div className="min-w-0 break-words text-sm text-muted">
                        <span className="font-medium text-fg">
                          {item.actor ? displayName(item.actor) : 'Former user'}
                        </span>{' '}
                        {item.description}
                        <p className="mt-1 text-xs text-subtle">{formatRelative(item.createdAt)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Progress" />
            <CardBody>
              <ProgressBar
                value={doneCount}
                total={total}
                label={`${doneCount} of ${total} complete`}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Details" />
            <CardBody className="space-y-3 text-sm">
              <div className="flex items-center gap-2 text-muted">
                <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span>Created {formatDate(project?.createdAt)}</span>
              </div>
              <p className="text-muted">
                {project?.description || 'No description has been added to this project.'}
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Team" />
            <CardBody>
              {membersLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }, (_, index) => (
                    <Skeleton key={index} className="h-8" />
                  ))}
                </div>
              ) : members && members.length > 0 ? (
                <ul className="space-y-3">
                  {members.slice(0, 5).map((member) => (
                    <li key={member.user._id} className="flex items-center gap-3">
                      <Avatar
                        name={displayName(member.user)}
                        src={member.user.avatar?.url}
                        size="sm"
                      />
                      <span className="min-w-0 flex-1 truncate text-sm text-fg">
                        {displayName(member.user)}
                      </span>
                      <RoleBadge role={member.role} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">No members found.</p>
              )}

              {members && members.length > 5 && (
                <Link
                  to="members"
                  className="mt-4 inline-block text-xs font-medium text-brand hover:opacity-80"
                >
                  View all {members.length} members
                </Link>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
