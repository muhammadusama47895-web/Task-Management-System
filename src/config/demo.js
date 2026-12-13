/**
 * One-click demo accounts shown on the login page.
 * Values come from build-time env vars (see .env.example) rather than being hard-coded.
 * If they are not set, the demo buttons are hidden.
 */
const env = import.meta.env;

const account = (email, password) => (email && password ? { email, password } : null);

export const DEMO_CREDENTIALS = {
  admin: account(env.VITE_DEMO_ADMIN_EMAIL, env.VITE_DEMO_ADMIN_PASSWORD),
  employee: account(env.VITE_DEMO_EMPLOYEE_EMAIL, env.VITE_DEMO_EMPLOYEE_PASSWORD),
};

export const HAS_DEMO_ACCOUNTS = Boolean(DEMO_CREDENTIALS.admin || DEMO_CREDENTIALS.employee);
