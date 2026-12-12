import { describe, expect, test, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '../context/ToastContext.jsx';
import { AuthProvider } from '../context/AuthContext.jsx';
import LoginPage from '../pages/auth/LoginPage.jsx';
import { GuestRoute, ProtectedRoute } from '../routes/guards.jsx';

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<h1>Dashboard page</h1>} />
            </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('Login page', () => {
  test('shows validation errors and does not call the API when fields are empty', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderAt('/login');
    await userEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('shows the server error for invalid credentials', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 401, json: () => Promise.resolve({ success: false, error: { message: 'Invalid email or password.' } }) }),
    );
    renderAt('/login');
    await userEvent.type(screen.getByLabelText(/email address/i), 'admin@taskflow.com');
    await userEvent.type(screen.getByLabelText(/^password/i), 'WrongPass1');
    await userEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password.');
  });

  test('successful login stores the token and opens the dashboard', async () => {
    const user = { id: 'u1', name: 'Sarah Mitchell', email: 'admin@taskflow.com', role: 'admin', settings: {} };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({ success: true, data: { token: 'jwt.token.here', user } }) });
    vi.stubGlobal('fetch', fetchMock);
    renderAt('/login');
    await userEvent.type(screen.getByLabelText(/email address/i), 'admin@taskflow.com');
    await userEvent.type(screen.getByLabelText(/^password/i), 'Admin123!');
    await userEvent.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(await screen.findByText('Dashboard page')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('tf_token'))).toBe('jwt.token.here');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/login');
  });
});

describe('Protected routes', () => {
  test('signed-out visitors are redirected to /login', async () => {
    vi.stubGlobal('fetch', vi.fn());
    renderAt('/dashboard');
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  test('a stored token is validated with /api/auth/me before showing the page', async () => {
    localStorage.setItem('tf_token', JSON.stringify('stored.jwt'));
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ success: true, data: { id: 'u1', name: 'Dan', role: 'employee', settings: {} } }),
    });
    vi.stubGlobal('fetch', fetchMock);
    renderAt('/dashboard');
    expect(await screen.findByText('Dashboard page')).toBeInTheDocument();
    await waitFor(() => expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/me'));
  });

  test('legacy LocalStorage data from the old frontend-only version is removed', async () => {
    vi.stubGlobal('fetch', vi.fn());
    localStorage.setItem('tf_users', '[{"password":"plain-text"}]');
    vi.resetModules();
    await import('../context/AuthContext.jsx');
    expect(localStorage.getItem('tf_users')).toBeNull();
  });
});

describe('Redirect after sign-in', () => {
  // Behaviour spec. Note: the original timing bug (GuestRoute racing the login redirect under React Router 7)
  // does not reproduce in jsdom – it is caught by the real-browser test e2e/route-smoke.cjs.
  test('a signed-out deep link returns to the requested page after login', async () => {
    const user = { id: 'u1', name: 'Sarah Mitchell', email: 'admin@taskflow.com', role: 'admin', settings: {} };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({ success: true, data: { token: 't.o.k', user } }) }));
    render(
      <MemoryRouter initialEntries={['/reports']}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route element={<GuestRoute />}>
                <Route path="/login" element={<LoginPage />} />
              </Route>
              <Route element={<ProtectedRoute />}>
                <Route path="/reports" element={<h1>Reports page</h1>} />
                <Route path="/dashboard" element={<h1>Dashboard page</h1>} />
              </Route>
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );
    await userEvent.type(await screen.findByLabelText(/email address/i), 'admin@taskflow.com');
    await userEvent.type(screen.getByLabelText(/^password/i), 'Admin123!');
    await userEvent.click(screen.getByRole('button', { name: /^sign in$/i }));
    expect(await screen.findByText('Reports page')).toBeInTheDocument();
  });
});
