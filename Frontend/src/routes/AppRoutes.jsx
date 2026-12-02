import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
import RequireAdmin from '../components/RequireAdmin.jsx';
import RequireAuth from '../components/RequireAuth.jsx';
import Login from '../pages/auth/Login.jsx';
import Register from '../pages/auth/Register.jsx';
import Profile from '../pages/profile/Profile.jsx';
import ProductAdminDashboard from '../pages/products/AdminDashboard.jsx';
import ProductList from '../pages/products/List.jsx';
import ProductNew from '../pages/products/New.jsx';
import ProductEdit from '../pages/products/Edit.jsx';
import ProductDetail from '../pages/products/Detail.jsx';
import CategoryAdminDashboard from '../pages/categories/AdminDashboard.jsx';
import CategoryList from '../pages/categories/List.jsx';
import CategoryNew from '../pages/categories/New.jsx';
import CategoryEdit from '../pages/categories/Edit.jsx';
import LocationAdminDashboard from '../pages/locations/AdminDashboard.jsx';
import LocationList from '../pages/locations/List.jsx';
import LocationNew from '../pages/locations/New.jsx';
import LocationEdit from '../pages/locations/Edit.jsx';
import RoleAdminDashboard from '../pages/roles/AdminDashboard.jsx';
import RoleList from '../pages/roles/List.jsx';
import RoleNew from '../pages/roles/New.jsx';
import RoleEdit from '../pages/roles/Edit.jsx';
import UserAdminDashboard from '../pages/users/AdminDashboard.jsx';
import UserList from '../pages/users/List.jsx';
import UserNew from '../pages/users/New.jsx';
import UserEdit from '../pages/users/Edit.jsx';
import SellerAdminDashboard from '../pages/sellers/AdminDashboard.jsx';
import SellerList from '../pages/sellers/List.jsx';
import SellerNew from '../pages/sellers/New.jsx';
import SellerEdit from '../pages/sellers/Edit.jsx';
import VariantAdminDashboard from '../pages/variants/AdminDashboard.jsx';
import VariantList from '../pages/variants/List.jsx';
import VariantNew from '../pages/variants/New.jsx';
import VariantEdit from '../pages/variants/Edit.jsx';
import ShopHome from '../pages/shop/Home.jsx';
import Shop from '../pages/shop/Shop.jsx';
import ShopDetails from '../pages/shop/ShopDetails.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={<ShopHome />}
      />

      <Route
        path="/shop"
        element={<Navigate to="/shop/products" replace />}
      />

      <Route
        path="/shop/products"
        element={<Shop />}
      />

      <Route
        path="/shop/products/:slug"
        element={<ShopDetails />}
      />

      <Route
        path="/login"
        element={<Login />}
      />

      <Route
        path="/register"
        element={<Register />}
      />

      <Route
        path="/profile"
        element={(
          <RequireAuth>
            <Profile />
          </RequireAuth>
        )}
      />

      <Route
        path="/"
        element={(
          <RequireAdmin>
            <Layout />
          </RequireAdmin>
        )}>
        <Route
          path="admin/products"
          element={<ProductAdminDashboard />} />

        <Route
          path="products"
          element={<ProductList />} />

        <Route
          path="products/new"
          element={<ProductNew />} />

        <Route
          path="products/:id/edit"
          element={<ProductEdit />} />

        <Route
          path="products/:productId/variants/new"
          element={<VariantNew />} />

        <Route
          path="products/:id"
          element={<ProductDetail />} />

        {/* La página ProductDetails está desactivada y no se utiliza. */}

        <Route
          path="admin/categories"
          element={<CategoryAdminDashboard />} />

        <Route
          path="admin/categories/list"
          element={<CategoryList />} />

        <Route
          path="admin/categories/new"
          element={<CategoryNew />} />

        <Route
          path="admin/categories/:id/edit"
          element={<CategoryEdit />} />

        <Route
          path="admin/locations"
          element={<LocationAdminDashboard />} />

        <Route
          path="admin/locations/list"
          element={<LocationList />} />

        <Route
          path="admin/locations/new"
          element={<LocationNew />} />

        <Route
          path="admin/locations/:id/edit"
          element={<LocationEdit />} />

        <Route
          path="admin/roles"
          element={<RoleAdminDashboard />} />

        <Route
          path="admin/roles/list"
          element={<RoleList />} />

        <Route
          path="admin/roles/new"
          element={<RoleNew />} />

        <Route
          path="admin/roles/:id/edit"
          element={<RoleEdit />} />

        <Route
          path="admin/users"
          element={<UserAdminDashboard />} />

        <Route
          path="admin/users/list"
          element={<UserList />} />

        <Route
          path="admin/users/new"
          element={<UserNew />} />

        <Route
          path="admin/users/:id/edit"
          element={<UserEdit />} />

        <Route
          path="admin/sellers"
          element={<SellerAdminDashboard />} />

        <Route
          path="admin/sellers/list"
          element={<SellerList />} />

        <Route
          path="admin/sellers/new"
          element={<SellerNew />} />

        <Route
          path="admin/sellers/:id/edit"
          element={<SellerEdit />} />

        <Route
          path="admin/variants"
          element={<VariantAdminDashboard />} />

        <Route
          path="admin/variants/list"
          element={<VariantList />} />

        <Route
          path="admin/variants/new"
          element={<VariantNew />} />

        <Route
          path="admin/variants/:id/edit"
          element={<VariantEdit />} />

      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
