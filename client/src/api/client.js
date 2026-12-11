import { API_URL } from '../config.js';

async function request(path, options) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, options);
  } catch {
    throw new Error('Cannot reach the server. Is the API running?');
  }
  if (res.status === 204) return null;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const details = body?.error?.details ? ` (${Object.keys(body.error.details).join(', ')})` : '';
    throw new Error((body?.error?.message || `Request failed (${res.status})`) + details);
  }
  return body;
}

export async function uploadModel(file) {
  const form = new FormData();
  form.append('model', file);
  return (await request('/api/models/upload', { method: 'POST', body: form })).data;
}

export async function saveSettings(payload) {
  return (
    await request('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  ).data;
}

export async function fetchSettings(limit = 20) {
  return (await request(`/api/settings?limit=${limit}`)).data;
}

export async function deleteSettings(id) {
  await request(`/api/settings/${id}`, { method: 'DELETE' });
}
