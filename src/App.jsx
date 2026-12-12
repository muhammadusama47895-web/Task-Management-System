import { ToastProvider } from './context/ToastContext.jsx';
import { DataProvider } from './context/DataContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { SettingsProvider } from './context/SettingsContext.jsx';
import AppRoutes from './routes/AppRoutes.jsx';

// Auth wraps Data: workspace data is loaded from the API only once a user is signed in.
export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <DataProvider>
          <SettingsProvider>
            <AppRoutes />
          </SettingsProvider>
        </DataProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
