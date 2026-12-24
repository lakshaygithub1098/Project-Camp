import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { taskService } from '@/services';
import { queryKeys } from '@/lib/query-keys';
import { normalizeApiError } from '@/lib/api-error';
export function useTaskSummary(projectId) {
    return useQuery({
        queryKey: [...queryKeys.tasks.list(projectId), 'summary'],
        queryFn: () => taskService.summary(projectId),
        enabled: Boolean(projectId),
    });
}
export function useTasks(projectId, params) {
    return useQuery({
        queryKey: [...queryKeys.tasks.list(projectId), 'page', params],
        queryFn: () => taskService.list(projectId, params),
        enabled: Boolean(projectId),
    });
}
export function useTask(projectId, taskId) {
    return useQuery({
        queryKey: queryKeys.tasks.detail(projectId ?? '', taskId ?? ''),
        queryFn: () => taskService.getById(projectId, taskId),
        enabled: Boolean(projectId && taskId),
    });
}
export function useCreateTask(projectId) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (payload) => taskService.create(projectId, payload),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.list(projectId) });
            toast.success('Task created');
        },
        onError: (error) => toast.error(normalizeApiError(error).message),
    });
}
export function useUpdateTask(projectId, taskId) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (payload) => taskService.update(projectId, taskId, payload),
        onSuccess: (task) => {
            queryClient.setQueryData(queryKeys.tasks.detail(projectId, taskId), task);
            void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.list(projectId) });
            toast.success('Task updated');
        },
        onError: (error) => toast.error(normalizeApiError(error).message),
    });
}
/**
 * Status changes are applied optimistically: the board reorders instantly and
 * rolls back if the server rejects the change. Safe because a status write is
 * idempotent and the only field touched.
 */
export function useUpdateTaskStatus(projectId) {
    const queryClient = useQueryClient();
    const listKey = queryKeys.tasks.list(projectId);
    return useMutation({
        mutationFn: ({ taskId, status }) => taskService.updateStatus(projectId, taskId, status),
        onMutate: async ({ taskId, status }) => {
            const pages = { queryKey: [...listKey, 'page'], type: 'active' };
            await queryClient.cancelQueries(pages);
            const previous = queryClient.getQueriesData(pages);
            queryClient.setQueriesData(pages, (data) => data && ({
                ...data,
                items: data.items.map(task => task._id === taskId ? { ...task, status } : task),
            }));
            return { previous };
        },
        onError: (error, _variables, context) => {
            for (const [key, data] of context?.previous ?? []) {
                queryClient.setQueryData(key, data);
            }
            toast.error(normalizeApiError(error).message);
        },
        onSettled: (_data, _error, { taskId }) => {
            void queryClient.invalidateQueries({ queryKey: listKey });
            void queryClient.invalidateQueries({
                queryKey: queryKeys.tasks.detail(projectId, taskId),
            });
        },
    });
}
export function useDeleteTask(projectId) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (taskId) => taskService.remove(projectId, taskId),
        onSuccess: (_data, taskId) => {
            queryClient.removeQueries({ queryKey: queryKeys.tasks.detail(projectId, taskId) });
            void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.list(projectId) });
            toast.success('Task deleted');
        },
        onError: (error) => toast.error(normalizeApiError(error).message),
    });
}
export function useCreateSubtask(projectId, taskId) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (title) => taskService.createSubtask(projectId, taskId, title),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: queryKeys.tasks.detail(projectId, taskId),
            });
            toast.success('Subtask added');
        },
        onError: (error) => toast.error(normalizeApiError(error).message),
    });
}
/** Checking a subtask off is optimistic — it must feel instant. */
export function useUpdateSubtask(projectId, taskId) {
    const queryClient = useQueryClient();
    const detailKey = queryKeys.tasks.detail(projectId, taskId);
    return useMutation({
        mutationFn: ({ subtaskId, ...payload }) => taskService.updateSubtask(projectId, subtaskId, payload),
        onMutate: async ({ subtaskId, title, isCompleted }) => {
            await queryClient.cancelQueries({ queryKey: detailKey });
            const previous = queryClient.getQueryData(detailKey);
            queryClient.setQueryData(detailKey, (task) => task
                ? {
                    ...task,
                    subtasks: task.subtasks?.map((subtask) => subtask._id === subtaskId
                        ? {
                            ...subtask,
                            ...(title !== undefined ? { title } : {}),
                            ...(isCompleted !== undefined ? { isCompleted } : {}),
                        }
                        : subtask),
                }
                : task);
            return { previous };
        },
        onError: (error, _variables, context) => {
            if (context?.previous)
                queryClient.setQueryData(detailKey, context.previous);
            toast.error(normalizeApiError(error).message);
        },
        onSettled: () => {
            void queryClient.invalidateQueries({ queryKey: detailKey });
        },
    });
}
export function useDeleteSubtask(projectId, taskId) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (subtaskId) => taskService.removeSubtask(projectId, subtaskId),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: queryKeys.tasks.detail(projectId, taskId),
            });
            toast.success('Subtask removed');
        },
        onError: (error) => toast.error(normalizeApiError(error).message),
    });
}
