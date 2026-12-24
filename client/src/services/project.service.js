import { request } from '@/lib/http';
import { endpoints } from './endpoints';
export const projectService = {
    activity(projectId) {
        return request({ method: 'GET', url: endpoints.projects.activity(projectId) });
    },
    /** Returns each project paired with the caller's role in it. */
    list() {
        return request({ method: 'GET', url: endpoints.projects.list });
    },
    getById(projectId) {
        return request({ method: 'GET', url: endpoints.projects.detail(projectId) });
    },
    create(payload) {
        return request({
            method: 'POST',
            url: endpoints.projects.create,
            data: payload,
        });
    },
    update(projectId, payload) {
        return request({
            method: 'PUT',
            url: endpoints.projects.update(projectId),
            data: payload,
        });
    },
    remove(projectId) {
        return request({ method: 'DELETE', url: endpoints.projects.remove(projectId) });
    },
};
