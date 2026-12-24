/**
 * Every backend URL in one place.
 *
 * Where the live backend and the PRD disagree, the comment says which one this
 * file follows and why. Keeping the decisions here means fixing a backend
 * mismatch is a one-line change rather than a hunt through service files.
 */
export const endpoints = {
    dashboard: '/dashboard',
    auth: {
        register: '/auth/register',
        login: '/auth/login',
        logout: '/auth/logout',
        /**
         * The PRD documents GET, but auth.routes.js registers this as POST.
         * Following the implementation so it works against the running server.
         */
        currentUser: '/auth/current-user',
        changePassword: '/auth/change-password',
        refreshToken: '/auth/refresh-token',
        verifyEmail: (token) => `/auth/verify-email/${encodeURIComponent(token)}`,
        forgotPassword: '/auth/forgot-password',
        resetPassword: (token) => `/auth/reset-password/${encodeURIComponent(token)}`,
        resendEmailVerification: '/auth/resend-email-verification',
        /** Not implemented on the backend yet; see profileService.updateProfile. */
        updateProfile: '/auth/update-profile',
    },
    projects: {
        messages: (projectId) => `/projects/${projectId}/messages`,
        list: '/projects',
        create: '/projects',
        detail: (projectId) => `/projects/${projectId}`,
        activity: (projectId) => `/projects/${projectId}/activity`,
        update: (projectId) => `/projects/${projectId}`,
        remove: (projectId) => `/projects/${projectId}`,
        members: (projectId) => `/projects/${projectId}/members`,
        addMember: (projectId) => `/projects/${projectId}/members`,
        member: (projectId, userId) => `/projects/${projectId}/members/${userId}`,
    },
    /**
     * The task router is not mounted in app.js and task.routes.js does not exist,
     * so these paths 404 today. They follow the PRD contract so the UI works as
     * soon as the router lands.
     */
    tasks: {
        summary: (projectId) => `/tasks/${projectId}/summary`,
        list: (projectId) => `/tasks/${projectId}`,
        create: (projectId) => `/tasks/${projectId}`,
        detail: (projectId, taskId) => `/tasks/${projectId}/t/${taskId}`,
        update: (projectId, taskId) => `/tasks/${projectId}/t/${taskId}`,
        remove: (projectId, taskId) => `/tasks/${projectId}/t/${taskId}`,
        createSubtask: (projectId, taskId) => `/tasks/${projectId}/t/${taskId}/subtasks`,
        updateSubtask: (projectId, subtaskId) => `/tasks/${projectId}/st/${subtaskId}`,
        removeSubtask: (projectId, subtaskId) => `/tasks/${projectId}/st/${subtaskId}`,
        comments: (projectId, taskId) => `/tasks/${projectId}/t/${taskId}/comments`,
        comment: (projectId, taskId, commentId) => `/tasks/${projectId}/t/${taskId}/comments/${commentId}`,
    },
    /** Also not mounted on the backend yet; follows the PRD contract. */
    notes: {
        list: (projectId) => `/notes/${projectId}`,
        create: (projectId) => `/notes/${projectId}`,
        detail: (projectId, noteId) => `/notes/${projectId}/n/${noteId}`,
        update: (projectId, noteId) => `/notes/${projectId}/n/${noteId}`,
        remove: (projectId, noteId) => `/notes/${projectId}/n/${noteId}`,
    },
    healthcheck: '/healthcheck',
};
