import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { projectService } from '@/services';
import { queryKeys } from '@/lib/query-keys';
import { normalizeApiError } from '@/lib/api-error';
export function useProjects() {
    return useQuery({
        queryKey: queryKeys.projects.list(),
        queryFn: () => projectService.list(),
        // The aggregation can return entries without a joined project document;
        // filter those out so the UI never renders an empty card.
        select: (rows) => rows.filter((row) => Boolean(row?.project?._id)),
    });
}
export function useProject(projectId) {
    return useQuery({
        queryKey: queryKeys.projects.detail(projectId ?? ''),
        queryFn: () => projectService.getById(projectId),
        enabled: Boolean(projectId),
    });
}
/** The caller's role in a project, read from the list response. */
export function useProjectRole(projectId) {
    const { data } = useProjects();
    if (!projectId)
        return undefined;
    return data?.find((row) => row.project._id === projectId)?.role;
}
export function useCreateProject() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (payload) => projectService.create(payload),
        onSuccess: (project) => {
            void queryClient.invalidateQueries({ queryKey: queryKeys.projects.all });
            toast.success(`Project “${project.name}” created`);
        },
        onError: (error) => toast.error(normalizeApiError(error).message),
    });
}
export function useUpdateProject(projectId) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (payload) => projectService.update(projectId, payload),
        onSuccess: (project) => {
            queryClient.setQueryData(queryKeys.projects.detail(projectId), project);
            void queryClient.invalidateQueries({ queryKey: queryKeys.projects.list() });
            toast.success('Project updated');
        },
        onError: (error) => toast.error(normalizeApiError(error).message),
    });
}
export function useDeleteProject() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (projectId) => projectService.remove(projectId),
        onSuccess: (_data, projectId) => {
            queryClient.removeQueries({ queryKey: queryKeys.projects.detail(projectId) });
            void queryClient.invalidateQueries({ queryKey: queryKeys.projects.list() });
            toast.success('Project deleted');
        },
        onError: (error) => toast.error(normalizeApiError(error).message),
    });
}
