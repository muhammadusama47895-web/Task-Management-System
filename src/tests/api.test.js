import { describe, expect, test, vi } from 'vitest';
import { api, ApiError, getToken, setToken, clearToken, setUnauthorizedHandler } from '../services/api.js';

const reply = (status, body) => vi.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(body) });

describe('API client', () => {
  test('sends JSON and the Bearer token, returns the data payload', async () => {
    setToken('abc.def.ghi', true);
    const fetchMock = reply(200, { success: true, data: { id: 't1' } });
    vi.stubGlobal('fetch', fetchMock);

    await expect(api.post('/tasks', { title: 'x' })).resolves.toEqual({ id: 't1' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/tasks');
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe('Bearer abc.def.ghi');
    expect(JSON.parse(init.body)).toEqual({ title: 'x' });
  });

  test('throws ApiError with the server message and status', async () => {
    vi.stubGlobal('fetch', reply(403, { success: false, error: { message: 'Employees can only update the status' } }));
    const err = await api.put('/tasks/1', { title: 'x' }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(403);
    expect(err.message).toBe('Employees can only update the status');
  });

  test('a 401 with a stored token triggers the sign-out handler', async () => {
    setToken('expired', true);
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    vi.stubGlobal('fetch', reply(401, { success: false, error: { message: 'Session expired' } }));
    await api.get('/tasks').catch(() => {});
    expect(handler).toHaveBeenCalledWith('Session expired');
  });

  test('network failure gives a friendly message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(api.get('/tasks')).rejects.toThrow(/Cannot reach the TaskFlow server/);
  });

  test('"remember me" decides between localStorage and sessionStorage', () => {
    setToken('t1', false);
    expect(localStorage.getItem('tf_token')).toBeNull();
    expect(getToken()).toBe('t1');
    setToken('t2', true);
    expect(sessionStorage.getItem('tf_token')).toBeNull();
    expect(getToken()).toBe('t2');
    clearToken();
    expect(getToken()).toBeNull();
  });
});
