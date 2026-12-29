import { Route, Routes } from 'react-router-dom'
import MainLayout from './components/layout/MainLayout'
import { AdminRoute, ProtectedRoute } from './components/common/ProtectedRoute'
import HomePage from './pages/Home/HomePage'
import ProductsPage from './pages/Products/ProductsPage'
import ProductDetailPage from './pages/ProductDetail/ProductDetailPage'
import CartPage from './pages/Cart/CartPage'
import CheckoutPage from './pages/Checkout/CheckoutPage'
import ProfilePage from './pages/Profile/ProfilePage'
import MyOrdersPage from './pages/MyOrders/MyOrdersPage'
import OrderDetailPage from './pages/MyOrders/OrderDetailPage'
import LoginPage from './pages/Login/LoginPage'
import AdminUsersPage from './pages/Admin/AdminUsersPage'
import NotFoundPage from './pages/NotFound/NotFoundPage'

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Faqat tizimga kirganlar */}
        <Route element={<ProtectedRoute />}>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/my-orders" element={<MyOrdersPage />} />
          <Route path="/my-orders/:id" element={<OrderDetailPage />} />
        </Route>

        {/* Faqat administratorlar */}
        <Route element={<AdminRoute />}>
          <Route path="/admin/users" element={<AdminUsersPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
