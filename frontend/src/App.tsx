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
import AdminLayout from './components/admin/AdminLayout'
import AdminDashboardPage from './pages/Admin/AdminDashboardPage'
import AdminOrdersPage from './pages/Admin/AdminOrdersPage'
import AdminOrderPage from './pages/Admin/AdminOrderPage'
import AdminProductsPage from './pages/Admin/AdminProductsPage'
import AdminProductFormPage from './pages/Admin/AdminProductFormPage'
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
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="orders/:id" element={<AdminOrderPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="products/create" element={<AdminProductFormPage />} />
            <Route path="products/:id/edit" element={<AdminProductFormPage />} />
            <Route path="users" element={<AdminUsersPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
