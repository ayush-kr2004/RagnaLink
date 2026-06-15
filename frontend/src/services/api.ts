const API_BASE = 'http://localhost:5000/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token');
  const headers = new Headers(options.headers || {});
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export const api = {
  auth: {
    register: (body: any) => request<any>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
    login: (body: any) => request<any>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
    getProfile: () => request<any>('/auth/profile', { method: 'GET' })
  },
  
  links: {
    getAll: (filters: { category?: string; tag?: string; search?: string } = {}) => {
      const params = new URLSearchParams();
      if (filters.category) params.set('category', filters.category);
      if (filters.tag) params.set('tag', filters.tag);
      if (filters.search) params.set('search', filters.search);
      const queryStr = params.toString() ? `?${params.toString()}` : '';
      return request<any[]>(`/links${queryStr}`);
    },
    getById: (id: string) => request<any>(`/links/${id}`),
    create: (body: { url: string; category?: string; tags?: string[]; isPublic?: boolean }) => 
      request<any>('/links', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: any) => request<any>(`/links/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    delete: (id: string) => request<any>(`/links/${id}`, { method: 'DELETE' }),
    getRecommendations: (id: string) => request<any[]>(`/links/${id}/recommendations`)
  },

  dashboard: {
    getStats: () => request<any>('/dashboard/stats')
  },

  chat: {
    ask: (question: string) => request<any>('/chat', { method: 'POST', body: JSON.stringify({ question }) }),
    getHistory: () => request<any[]>('/chat/history')
  },

  public: {
    getProfile: (username: string) => request<{ username: string; createdAt: string; links: any[] }>(`/public/profile/${username}`),
    askQuestion: (username: string, question: string) => 
      request<{ answer: string; citations: any[] }>(`/public/profile/${username}/chat`, {
        method: 'POST',
        body: JSON.stringify({ question })
      })
  }
};
export default api;
