import { request } from '@/lib/http';
import { endpoints } from './endpoints';
export const noteService = {
    list(projectId) {
        return request({ method: 'GET', url: endpoints.notes.list(projectId) });
    },
    getById(projectId, noteId) {
        return request({ method: 'GET', url: endpoints.notes.detail(projectId, noteId) });
    },
    create(projectId, content) {
        return request({
            method: 'POST',
            url: endpoints.notes.create(projectId),
            data: { content },
        });
    },
    update(projectId, noteId, content) {
        return request({
            method: 'PUT',
            url: endpoints.notes.update(projectId, noteId),
            data: { content },
        });
    },
    remove(projectId, noteId) {
        return request({ method: 'DELETE', url: endpoints.notes.remove(projectId, noteId) });
    },
};
