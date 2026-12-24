/**
 * Central query-key factory. Keeping keys here means an invalidation never has
 * to guess at the array another file used.
 */
export const queryKeys = {
    currentUser: ['current-user'],
    projects: {
        all: ['projects'],
        list: () => [...queryKeys.projects.all, 'list'],
        detail: (projectId) => [...queryKeys.projects.all, 'detail', projectId],
    },
    members: {
        all: ['members'],
        list: (projectId) => [...queryKeys.members.all, 'list', projectId],
    },
    tasks: {
        all: ['tasks'],
        list: (projectId) => [...queryKeys.tasks.all, 'list', projectId],
        detail: (projectId, taskId) => [...queryKeys.tasks.all, 'detail', projectId, taskId],
        comments: (projectId, taskId) => [...queryKeys.tasks.all, 'comments', projectId, taskId],
    },
    notes: {
        all: ['notes'],
        list: (projectId) => [...queryKeys.notes.all, 'list', projectId],
    },
};
