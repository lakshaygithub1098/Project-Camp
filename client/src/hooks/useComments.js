import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { taskService } from '@/services';
import { queryKeys } from '@/lib/query-keys';
import { normalizeApiError } from '@/lib/api-error';
export function useComments(projectId, taskId) {
    const query = useQuery({
        queryKey: queryKeys.tasks.comments(projectId ?? '', taskId ?? ''),
        queryFn: () => taskService.listComments(projectId, taskId),
        enabled: Boolean(projectId && taskId),
        retry: false,
    });
    return {
        ...query,
        comments: query.data ?? [],
    };
}
export function useCreateComment(projectId, taskId) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (content) => taskService.createComment(projectId, taskId, content),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: queryKeys.tasks.comments(projectId, taskId),
            });
        },
        onError: (error) => {
            toast.error(normalizeApiError(error).message);
        },
    });
}
export function useDeleteComment(projectId, taskId) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (commentId) => taskService.removeComment(projectId, taskId, commentId),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: queryKeys.tasks.comments(projectId, taskId),
            });
            toast.success('Comment deleted');
        },
        onError: (error) => toast.error(normalizeApiError(error).message),
    });
}
