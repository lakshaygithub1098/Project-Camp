import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, CalendarClock, Plus, Activity, ChartPie } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { taskService } from '@/services';
import { useAuth } from '@/hooks/useAuth';
import { useProjects, useCreateProject } from '@/hooks/useProjects';
import { Range } from '@/components/common/Range';
import { ProjectIcon } from '@/components/common/ProjectIcon';
import { ProjectFormModal } from '@/components/projects/ProjectFormModal';
import { Button, Card, CardHeader, ErrorState, SkeletonList, StatusBadge } from '@/components/ui';
import { displayName, formatDate, formatRelative } from '@/lib/format';

function Progress({ stats }) {
  const { completion, total, byStatus } = stats;
  const done = (byStatus.done / (total || 1)) * 100;
  const active = done + (byStatus.in_progress / (total || 1)) * 100;
  return (
    <Card>
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            <ChartPie size={17} className="text-muted" />
            Task progress
          </span>
        }
      />
      <div className="flex flex-wrap items-center justify-evenly gap-5 p-5">
        <div
          className="grid size-32 place-items-center rounded-full"
          style={{
            background:
              'conic-gradient(#2eb67d ' +
              done +
              '%, #9b56a4 0 ' +
              active +
              '%, rgb(var(--border)) 0)',
          }}
        >
          <div className="grid size-[100px] place-content-center rounded-full bg-surface text-center">
            <strong className="text-2xl tracking-tight">{completion}%</strong>
            <span className="text-xs text-muted">Complete</span>
          </div>
        </div>
        <div className="min-w-32 flex-1 space-y-3 text-[13px]">
          {[
            ['To do', byStatus.todo, 'bg-border'],
            ['In progress', byStatus.in_progress, 'bg-[#9b56a4]'],
            ['Done', byStatus.done, 'bg-[#2eb67d]'],
          ].map(([label, value, color]) => (
            <div key={label} className="flex items-center gap-2 text-muted">
              <span className={'size-2.5 rounded-full ' + color} />
              {label}
              <strong className="ml-auto font-semibold text-fg">{value}</strong>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
export default function Dashboard() {
  const { user } = useAuth();
  const { data: projects = [] } = useProjects();
  const create = useCreateProject();
  const [open, setOpen] = useState(false);
  const dashboard = useQuery({
    queryKey: ['dashboard', user?._id],
    queryFn: taskService.dashboard,
    staleTime: 0,
  });
  if (dashboard.isError)
    return <ErrorState error={dashboard.error} onRetry={() => dashboard.refetch()} />;
  if (dashboard.isLoading) return <SkeletonList />;
  const { recentTasks = [], upcoming = [], pending, overdue, projectCount } = dashboard.data;
  const names = new Map(projects.map(({ project }) => [project._id, project.name]));
  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-xl bg-brand-subtle">
        <Range className="absolute bottom-0 right-0 -z-10 h-full w-[53%] max-w-[550px] max-sm:max-h-20" />
        <div className="p-5 sm:max-w-[55%] sm:px-7 sm:py-6">
          <p className="flex items-center gap-2 text-xs font-medium text-muted">
            <CalendarDays size={15} />
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </p>
          <h1 className="mb-1 mt-3 text-2xl font-bold tracking-[-.035em] sm:text-3xl">
            Welcome back, {displayName(user).split(' ')[0]}
          </h1>
          <p className="text-sm text-muted">
            {projectCount
              ? pending +
                ' open task' +
                (pending === 1 ? '' : 's') +
                ' across ' +
                projectCount +
                ' project' +
                (projectCount === 1 ? '' : 's')
              : 'Create a project to invite your team and plan your first tasks.'}
            {overdue > 0 && <span className="font-medium text-danger"> · {overdue} overdue</span>}
          </p>
          <Button className="mt-5" leftIcon={<Plus size={16} />} onClick={() => setOpen(true)}>
            New project
          </Button>
        </div>
      </section>
      {projects.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold tracking-tight">Your projects</h2>
            <Link to="/projects" className="flex items-center gap-1 text-xs font-medium text-brand">
              View all <ArrowRight size={14} />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {projects.slice(0, 3).map(({ project: p }) => (
              <Link
                key={p._id}
                to={'/projects/' + p._id}
                className="group flex min-w-0 items-center gap-3 rounded-xl border bg-surface p-4 shadow-card hover:border-brand/40"
              >
                <ProjectIcon project={p} />
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold">{p.name}</h3>
                  <p className="text-xs text-muted">
                    {p.members} {p.members === 1 ? 'member' : 'members'}
                  </p>
                </div>
                <ArrowRight
                  size={16}
                  className="ml-auto shrink-0 text-subtle group-hover:text-brand"
                />
              </Link>
            ))}
          </div>
        </section>
      )}
      <div className="grid items-start gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Card className="min-w-0">
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <Activity size={17} className="text-muted" />
                Recently updated
              </span>
            }
          />
          <div className="divide-y">
            {recentTasks.map((t) => (
              <Link
                key={t._id}
                to={'/projects/' + t.project + '/tasks/' + t._id}
                className="flex items-center gap-4 px-5 py-4 hover:bg-elevated/60"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.title}</p>
                  <p className="mt-1 truncate text-xs text-muted">
                    {names.get(t.project)} · {formatRelative(t.updatedAt)}
                  </p>
                </div>
                <StatusBadge status={t.status} />
              </Link>
            ))}
          </div>
          {!recentTasks.length && (
            <p className="p-8 text-center text-sm text-muted">
              Tasks you create or update will appear here.
            </p>
          )}
        </Card>
        <div className="min-w-0 space-y-5">
          <Progress stats={dashboard.data} />
          <Card>
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  <CalendarClock size={17} className="text-muted" />
                  Upcoming deadlines
                </span>
              }
            />
            <div className="divide-y">
              {upcoming.map((t) => (
                <Link
                  key={t._id}
                  to={'/projects/' + t.project + '/tasks/' + t._id}
                  className="flex items-center justify-between gap-2 px-5 py-4 text-sm hover:text-brand"
                >
                  <span className="truncate">{t.title}</span>
                  <span className="shrink-0 text-xs text-muted">
                    {formatDate(t.dueDate.slice(0, 10))}
                  </span>
                </Link>
              ))}
            </div>
            {!upcoming.length && <p className="p-5 text-sm text-muted">No upcoming deadlines.</p>}
          </Card>
        </div>
      </div>
      <ProjectFormModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onSubmit={(values) => create.mutateAsync(values)}
        isSubmitting={create.isPending}
      />
    </div>
  );
}
