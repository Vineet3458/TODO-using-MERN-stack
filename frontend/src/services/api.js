import axios from 'axios';

const normalizeApiUrl = (url) => {
  const trimmed = (url || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '/api';
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const API_URL = normalizeApiUrl(import.meta.env.VITE_API_URL);

export { API_URL };

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const todoAPI = {
  // Get all todos
  getTodos: (view = 'all') => api.get(`/todos?view=${encodeURIComponent(view)}`),

  // Create todo
  createTodo: (todoData) => api.post('/todos', todoData),

  // Update todo
  updateTodo: (id, todoData) => api.put(`/todos/${encodeURIComponent(id)}`, todoData),

  // Delete todo
  deleteTodo: (id) => api.delete(`/todos/${encodeURIComponent(id)}`),

  // Get stats
  getStats: () => api.get('/todos/stats'),
};

export default api;
