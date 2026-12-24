import { request } from '@/lib/http';
import { endpoints } from './endpoints';
// Use multipart for task forms with file uploads. Board moves only need JSON.
function toFormData(payload) {
    const form = new FormData();
    form.append('title', payload.title);
    if (payload.description !== undefined)
        form.append('description', payload.description);
    if (payload.assignedTo !== undefined)
        form.append('assignedTo', payload.assignedTo);
    if (payload.status)
        form.append('status', payload.status);
    if (payload.priority)
        form.append('priority', payload.priority);
    if (payload.dueDate !== undefined)
        form.append('dueDate', payload.dueDate);
    for (const file of payload.attachments ?? []) {
        form.append('attachments', file);
    }
    return form;
}
export const taskService = {
    dashboard() {
        return request({ method: 'GET', url: endpoints.dashboard });
    },
    summary(projectId) {
        return request({ method: 'GET', url: endpoints.tasks.summary(projectId) });
    },
    list(projectId, params) {
        return request({ method: 'GET', url: endpoints.tasks.list(projectId), params });
    },
    getById(projectId, taskId) {
        return request({ method: 'GET', url: endpoints.tasks.detail(projectId, taskId) });
    },
    create(projectId, payload) {
        return request({
            method: 'POST',
            url: endpoints.tasks.create(projectId),
            data: toFormData(payload),
        });
    },
    update(projectId, taskId, payload) {
        return request({
            method: 'PUT',
            url: endpoints.tasks.update(projectId, taskId),
            data: toFormData(payload),
        });
    },
    /** Status-only change, used by the board's quick actions. */
    updateStatus(projectId, taskId, status) {
        return request({
            method: 'PUT',
            url: endpoints.tasks.update(projectId, taskId),
            data: { status },
        });
    },
    remove(projectId, taskId) {
        return request({ method: 'DELETE', url: endpoints.tasks.remove(projectId, taskId) });
    },
    createSubtask(projectId, taskId, title) {
        return request({
            method: 'POST',
            url: endpoints.tasks.createSubtask(projectId, taskId),
            data: { title },
        });
    },
    updateSubtask(projectId, subtaskId, payload) {
        return request({
            method: 'PUT',
            url: endpoints.tasks.updateSubtask(projectId, subtaskId),
            data: payload,
        });
    },
    removeSubtask(projectId, subtaskId) {
        return request({
            method: 'DELETE',
            url: endpoints.tasks.removeSubtask(projectId, subtaskId),
        });
    },
    listComments(projectId, taskId) {
        return request({
            method: 'GET',
            url: endpoints.tasks.comments(projectId, taskId),
        });
    },
    createComment(projectId, taskId, content) {
        return request({
            method: 'POST',
            url: endpoints.tasks.comments(projectId, taskId),
            data: { content },
        });
    },
    removeComment(projectId, taskId, commentId) {
        return request({
            method: 'DELETE',
            url: endpoints.tasks.comment(projectId, taskId, commentId),
        });
    },
};
