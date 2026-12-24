import { request } from '@/lib/http';
import { endpoints } from './endpoints';
export const memberService = {
    list(projectId) {
        return request({
            method: 'GET',
            url: endpoints.projects.members(projectId),
        });
    },
    /** Invites by email; the user must already have an account. */
    add(projectId, payload) {
        return request({
            method: 'POST',
            url: endpoints.projects.addMember(projectId),
            data: payload,
        });
    },
    /** The backend reads this from `newRole`, not `role`. */
    updateRole(projectId, userId, newRole) {
        return request({
            method: 'PUT',
            url: endpoints.projects.member(projectId, userId),
            data: { newRole },
        });
    },
    remove(projectId, userId) {
        return request({
            method: 'DELETE',
            url: endpoints.projects.member(projectId, userId),
        });
    },
};
