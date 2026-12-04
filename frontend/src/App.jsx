import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Apis from './pages/Apis';
import ApiDetails from './pages/ApiDetails';
import ApiTesting from './pages/ApiTesting';
import NotFound from './pages/NotFound';

const App = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/apis"
              element={
                <ProtectedRoute>
                  <Apis />
                </ProtectedRoute>
              }
            />

            <Route
              path="/apis/:id"
              element={
                <ProtectedRoute>
                  <ApiDetails />
                </ProtectedRoute>
              }
            />

            <Route
              path="/testing"
              element={
                <ProtectedRoute>
                  <ApiTesting />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
