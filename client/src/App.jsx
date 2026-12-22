import { useState } from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { QRCodeModal } from './components/QRCodeModal';
import { WhatsAppButton } from './components/WhatsAppButton';
import { ProtectedRoute } from './components/UI';

import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { CakeBookingPage } from './pages/CakeBookingPage';
import { OffersPage } from './pages/OffersPage';
import { QRMenuPage } from './pages/QRMenuPage';
import { CartCheckoutPage } from './pages/CartCheckoutPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { LoginPage } from './pages/LoginPage';
import { InfoPages } from './pages/InfoPages';
import { CustomerDashboard } from './pages/dashboards/CustomerDashboard';
import { OwnerDashboard } from './pages/dashboards/OwnerDashboard';
import { AdminDashboard } from './pages/dashboards/AdminDashboard';
import { DeliveryDashboard } from './pages/dashboards/DeliveryDashboard';

export default function App() {
  const [qrOpen, setQrOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF8EE]">
      <Header onOpenQR={() => setQrOpen(true)} />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage onOpenQR={() => setQrOpen(true)} />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/cake-booking" element={<CakeBookingPage />} />
          <Route path="/offers" element={<OffersPage />} />
          <Route path="/qr-menu" element={<QRMenuPage />} />
          <Route path="/checkout" element={<CartCheckoutPage />} />
          <Route path="/orders/:id" element={<ProtectedRoute><OrderTrackingPage /></ProtectedRoute>} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/info/:page" element={<InfoPages />} />

          <Route
            path="/dashboard"
            element={<ProtectedRoute roles={['customer', 'admin', 'owner']}><CustomerDashboard /></ProtectedRoute>}
          />
          <Route
            path="/owner"
            element={<ProtectedRoute roles={['owner', 'admin']}><OwnerDashboard /></ProtectedRoute>}
          />
          <Route
            path="/admin"
            element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>}
          />
          <Route
            path="/delivery"
            element={<ProtectedRoute roles={['delivery', 'admin']}><DeliveryDashboard /></ProtectedRoute>}
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <CartDrawer />
      <QRCodeModal open={qrOpen} onClose={() => setQrOpen(false)} />
      <WhatsAppButton />
    </div>
  );
}
