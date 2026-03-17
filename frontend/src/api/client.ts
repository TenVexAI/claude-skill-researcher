const BASE = '/api'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`)
  }
  return res.json()
}

export const api = {
  experiments: {
    list: () => request<any[]>('/experiments'),
    get: (id: string) => request<any>(`/experiments/${id}`),
    create: (data: { skill_path: string; config?: any }) =>
      request<{ id: string }>('/experiments', { method: 'POST', body: JSON.stringify(data) }),
    iterations: (id: string) => request<any[]>(`/experiments/${id}/iterations`),
  },
  skills: {
    list: () => request<any[]>('/skills'),
    get: (name: string) => request<any>(`/skills/${name}`),
    folders: () => request<any[]>('/skills/folders'),
    loadFolder: (path: string) => request<any>('/skills/load-folder', {
      method: 'POST', body: JSON.stringify({ path }),
    }),
  },
  research: {
    generate: (data: { skill_content: string; eval_criteria: string[]; hints?: string[] }) =>
      request<any>('/research/generate', { method: 'POST', body: JSON.stringify(data) }),
  },
  control: {
    start: (data: { experiment_id: string; max_iterations?: number }) =>
      request<any>('/control/start', { method: 'POST', body: JSON.stringify(data) }),
    pause: () => request<any>('/control/pause', { method: 'POST' }),
    resume: () => request<any>('/control/resume', { method: 'POST' }),
    stop: () => request<any>('/control/stop', { method: 'POST' }),
    hint: (hint: string) =>
      request<any>('/control/hint', { method: 'POST', body: JSON.stringify({ hint }) }),
  },
  settings: {
    get: () => request<{ has_api_key: boolean; skill_store_path: string }>('/settings'),
    setApiKey: (api_key: string) =>
      request<{ status: string; has_api_key: boolean }>('/settings/api-key', {
        method: 'POST', body: JSON.stringify({ api_key }),
      }),
  },
}
