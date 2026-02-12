import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useSession } from './features/auth/hooks/useSession';
import { LoginPage } from './features/auth/pages/LoginPage';
import { ProtectedRoute } from './features/auth/components/ProtectedRoute';

function HomePage(): React.ReactElement {
  return (
    <div>
      <h1>Home</h1>
      <p>Welcome to Shifterizator</p>
    </div>
  );
}

function ForbiddenPage(): React.ReactElement {
  return (
    <div>
      <h1>Forbidden</h1>
      <p>You do not have permission to access this page.</p>
    </div>
  );
}

function App(): React.ReactElement {
  const { restoreSession } = useSession();

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path='/auth/login' element={<LoginPage />} />
        <Route
          path='/'
          element={
            <ProtectedRoute>
              <HomePage />
            </ProtectedRoute>
          }
        />
        <Route path='/forbidden' element={<ForbiddenPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
