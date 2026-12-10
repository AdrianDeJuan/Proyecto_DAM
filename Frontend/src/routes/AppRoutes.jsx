import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import RequireAdmin from './guards/RequireAdmin.jsx';
import RequireAuth from './guards/RequireAuth.jsx';
import GuestOnly from './guards/GuestOnly.jsx';

import LoginPage from '../pages/auth/Login.jsx';
import RegisterPage from '../pages/auth/Register.jsx';
import ProfilePage from '../pages/profile/Profile.jsx';

import ProductAdminDashboardPage from '../pages/products/AdminDashboard.jsx';
import ProductListPage from '../pages/products/List.jsx';
import ProductNewPage from '../pages/products/New.jsx';
import ProductEditPage from '../pages/products/Edit.jsx';
import ProductDetailPage from '../pages/products/Detail.jsx';

import CategoryAdminDashboardPage from '../pages/categories/AdminDashboard.jsx';
import CategoryListPage from '../pages/categories/List.jsx';
import CategoryNewPage from '../pages/categories/New.jsx';
import CategoryEditPage from '../pages/categories/Edit.jsx';

import LocationAdminDashboardPage from '../pages/locations/AdminDashboard.jsx';
import LocationListPage from '../pages/locations/List.jsx';
import LocationNewPage from '../pages/locations/New.jsx';
import LocationEditPage from '../pages/locations/Edit.jsx';

import RoleAdminDashboardPage from '../pages/roles/AdminDashboard.jsx';
import RoleListPage from '../pages/roles/List.jsx';
import RoleNewPage from '../pages/roles/New.jsx';
import RoleEditPage from '../pages/roles/Edit.jsx';

import UserAdminDashboardPage from '../pages/users/AdminDashboard.jsx';
import UserListPage from '../pages/users/List.jsx';
import UserNewPage from '../pages/users/New.jsx';
import UserEditPage from '../pages/users/Edit.jsx';

import SellerAdminDashboardPage from '../pages/sellers/AdminDashboard.jsx';
import SellerListPage from '../pages/sellers/List.jsx';
import SellerNewPage from '../pages/sellers/New.jsx';
import SellerEditPage from '../pages/sellers/Edit.jsx';

import VariantAdminDashboardPage from '../pages/variants/AdminDashboard.jsx';
import VariantListPage from '../pages/variants/List.jsx';
import VariantNewPage from '../pages/variants/New.jsx';
import VariantEditPage from '../pages/variants/Edit.jsx';

import ShopHomePage from '../pages/shop/Home.jsx';
import ShopCatalogPage from '../pages/shop/Shop.jsx';
import ShopDetailsPage from '../pages/shop/ShopDetails.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public storefront pages. */}
      <Route path="/" element={<ShopHomePage />} />
      <Route
        path="/shop"
        element={<Navigate to="/shop/products" replace />}
      />
      <Route path="/shop/products" element={<ShopCatalogPage />} />
      <Route path="/shop/products/:slug" element={<ShopDetailsPage />} />

      {/* Only visitors without an active session can open these pages. */}
      <Route element={<GuestOnly redirectTo="/" />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>
      <Route element={<GuestOnly redirectTo="/profile" />}>
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Any authenticated user can open their profile. */}
      <Route element={<RequireAuth />}>
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      {/* Admin guard is separate from the admin layout and its pages. */}
      <Route element={<RequireAdmin />}>
        <Route element={<Layout />}>
          <Route path="admin/products" element={<ProductAdminDashboardPage />} />
          <Route path="products" element={<ProductListPage />} />
          <Route path="products/new" element={<ProductNewPage />} />
          <Route path="products/:id/edit" element={<ProductEditPage />} />
          <Route path="products/:productId/variants/new" element={<VariantNewPage />} />
          <Route path="products/:id" element={<ProductDetailPage />} />

          <Route path="admin/categories" element={<CategoryAdminDashboardPage />} />
          <Route path="admin/categories/list" element={<CategoryListPage />} />
          <Route path="admin/categories/new" element={<CategoryNewPage />} />
          <Route path="admin/categories/:id/edit" element={<CategoryEditPage />} />

          <Route path="admin/locations" element={<LocationAdminDashboardPage />} />
          <Route path="admin/locations/list" element={<LocationListPage />} />
          <Route path="admin/locations/new" element={<LocationNewPage />} />
          <Route path="admin/locations/:id/edit" element={<LocationEditPage />} />

          <Route path="admin/roles" element={<RoleAdminDashboardPage />} />
          <Route path="admin/roles/list" element={<RoleListPage />} />
          <Route path="admin/roles/new" element={<RoleNewPage />} />
          <Route path="admin/roles/:id/edit" element={<RoleEditPage />} />

          <Route path="admin/users" element={<UserAdminDashboardPage />} />
          <Route path="admin/users/list" element={<UserListPage />} />
          <Route path="admin/users/new" element={<UserNewPage />} />
          <Route path="admin/users/:id/edit" element={<UserEditPage />} />

          <Route path="admin/sellers" element={<SellerAdminDashboardPage />} />
          <Route path="admin/sellers/list" element={<SellerListPage />} />
          <Route path="admin/sellers/new" element={<SellerNewPage />} />
          <Route path="admin/sellers/:id/edit" element={<SellerEditPage />} />

          <Route path="admin/variants" element={<VariantAdminDashboardPage />} />
          <Route path="admin/variants/list" element={<VariantListPage />} />
          <Route path="admin/variants/new" element={<VariantNewPage />} />
          <Route path="admin/variants/:id/edit" element={<VariantEditPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
