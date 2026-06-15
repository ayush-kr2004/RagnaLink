import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import DashboardLayout from './layouts/DashboardLayout';
import Dashboard from './pages/Dashboard';
import LinksPage from './pages/LinksPage';
import ChatAssistant from './pages/ChatAssistant';
import Auth from './pages/Auth';
import PublicProfile from './pages/PublicProfile';

// Initialize React Query Client for server-state caching
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1
    }
  }
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public Authentication page */}
          <Route path="/auth" element={<Auth />} />

          {/* Public shareable profile link page */}
          <Route path="/u/:username" element={<PublicProfile />} />

          {/* Protected Main app dashboard pages */}
          <Route path="/" element={<DashboardLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="links" element={<LinksPage />} />
            <Route path="chat" element={<ChatAssistant />} />
          </Route>

          {/* Catch-all redirect to Dashboard */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
