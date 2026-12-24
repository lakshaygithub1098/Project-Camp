import { request } from '@/lib/http';
import { endpoints } from './endpoints';

export const chatService = {
  history(projectId, before) {
    return request({
      method: 'GET',
      url: endpoints.projects.messages(projectId),
      params: { before },
    });
  },
  send(projectId, content) {
    return request({
      method: 'POST',
      url: endpoints.projects.messages(projectId),
      data: { content },
    });
  },
  remove(projectId, id) {
    return request({
      method: 'DELETE',
      url: endpoints.projects.messages(projectId) + '/' + id,
    });
  },
};
