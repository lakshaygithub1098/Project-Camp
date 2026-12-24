import { Hash } from 'lucide-react';
import { Outlet, useParams } from 'react-router-dom';
import { useProject, useProjectRole } from '@/hooks/useProjects';
import { useTaskSummary } from '@/hooks/useTasks';
import { useMembers } from '@/hooks/useMembers';
import { ErrorState, PageLoader, RoleBadge, Tabs } from '@/components/ui';
export default function ProjectDetails() {
  const { projectId } = useParams();
  const projectQuery = useProject(projectId);
  const role = useProjectRole(projectId);
  // Counts drive the tab pills. Failures are non-fatal — the pill just hides.
  const { data: tasks } = useTaskSummary(projectId);
  const { data: members } = useMembers(projectId);
  if (projectQuery.isLoading) return <PageLoader label="Loading project" />;
  if (projectQuery.isError) {
    return (
      <ErrorState
        error={projectQuery.error}
        onRetry={() => void projectQuery.refetch()}
        title="Could not load this project"
      />
    );
  }
  const project = projectQuery.data;
  if (!project || !projectId) return null;
  const tabs = [
    { label: 'Overview', to: '.', end: true },
    { label: 'Tasks', to: 'tasks', count: tasks?.total },
    { label: 'Chat', to: 'chat' },
    { label: 'Members', to: 'members', count: members?.length },
    { label: 'Notes', to: 'notes' },
    { label: 'Settings', to: 'settings' },
  ];
  const context = { projectId, projectName: project.name, role };
  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <h1 className="flex min-w-0 items-center gap-1.5 text-xl font-bold sm:text-2xl">
          <Hash aria-hidden size={23} strokeWidth={2.6} className="shrink-0" />
          <span className="truncate" title={project.name}>
            {project.name}
          </span>
        </h1>
        {role && <RoleBadge role={role} />}
      </header>
      {project.description && (
        <p className="mt-1 line-clamp-2 text-sm text-muted">{project.description}</p>
      )}
      <Tabs items={tabs} className="mb-5 mt-2" />

      <Outlet context={context} />
    </>
  );
}
