import { UserRole } from '@/types';

// These checks control which buttons appear. Express checks every request.
const isAdmin = (role) => role === UserRole.ADMIN;
const canManageTasks = (role) => isAdmin(role) || role === UserRole.PROJECT_ADMIN;

export const can = {
  manageProject: isAdmin,
  manageMembers: isAdmin,
  manageNotes: isAdmin,
  manageTasks: canManageTasks,
  manageSubtasks: canManageTasks,
  toggleSubtask: (role) => Boolean(role),
};
