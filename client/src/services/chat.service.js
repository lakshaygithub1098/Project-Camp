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
  send(projectId, content, files = []) {
    let data = { content };
    if (files.length) {
      data = new FormData();
      data.append('content', content);
      for (const file of files) data.append('attachments', file);
    }
    return request({
      method: 'POST',
      url: endpoints.projects.messages(projectId),
      data,
      timeout: files.length ? 60000 : 20000,
    });
  },
  remove(projectId, id) {
    return request({
      method: 'DELETE',
      url: endpoints.projects.messages(projectId) + '/' + id,
    });
  },
};
