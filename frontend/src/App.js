import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from './components/ui/sonner';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages
import Landing from './pages/Landing';
import { Login, Register } from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Marketplace from './pages/Marketplace';
import Purchase from './pages/Purchase';
import FileManager from './pages/FileManager';
import { PaymentSuccess, PaymentCancel } from './pages/PaymentStatus';
import MyStorage from './pages/MyStorage';
import CreateListing from './pages/CreateListing';
import ProviderListings from './pages/ProviderListings';
import ProviderEarnings from './pages/ProviderEarnings';
import ProviderStorage from './pages/ProviderStorage';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-vault-charcoal flex items-center justify-center">
        <div className="w-12 h-12 border-2 border-vault-green border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

// App Routes
const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/marketplace" element={<Marketplace />} />
      
      {/* Protected Routes */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      } />
      
      <Route path="/purchase/:listingId" element={
        <ProtectedRoute>
          <Purchase />
        </ProtectedRoute>
      } />
      
      <Route path="/files/:contractId" element={
        <ProtectedRoute>
          <FileManager />
        </ProtectedRoute>
      } />
      
      <Route path="/my-storage" element={
        <ProtectedRoute>
          <MyStorage />
        </ProtectedRoute>
      } />
      
      <Route path="/payment/success" element={
        <ProtectedRoute>
          <PaymentSuccess />
        </ProtectedRoute>
      } />
      
      <Route path="/payment/cancel" element={
        <ProtectedRoute>
          <PaymentCancel />
        </ProtectedRoute>
      } />
      
      {/* Provider Routes */}
      <Route path="/provider/create-listing" element={
        <ProtectedRoute>
          <CreateListing />
        </ProtectedRoute>
      } />
      
      <Route path="/provider/listings" element={
        <ProtectedRoute>
          <ProviderListings />
        </ProtectedRoute>
      } />
      
      <Route path="/provider/storage" element={
        <ProtectedRoute>
          <ProviderStorage />
        </ProtectedRoute>
      } />
      
      <Route path="/provider/earnings" element={
        <ProtectedRoute>
          <ProviderEarnings />
        </ProtectedRoute>
      } />
      
      {/* Settings placeholder */}
      <Route path="/settings" element={
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      } />
      
      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-vault-charcoal">
          <AppRoutes />
          <Toaster 
            position="top-right"
            toastOptions={{
              style: {
                background: '#161618',
                border: '1px solid rgba(255,255,255,0.1)',
                color: '#fff',
              },
            }}
          />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
