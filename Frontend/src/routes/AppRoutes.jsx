import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from '../components/Layout';
import AdminProductsDashboard from '../pages/AdminProductsDashboard';
import ProductList from '../pages/ProductList';
import ProductDetails from '../pages/ProductDetails';
import ProductCreate from '../pages/ProductCreate';
import ProductEdit from '../pages/ProductEdit';
import { ROUTES } from './paths';

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to={ROUTES.adminProducts} replace />} />
        <Route path={ROUTES.adminProducts} element={<AdminProductsDashboard />} />
        <Route path={ROUTES.products} element={<ProductList />} />
        <Route path={ROUTES.productNew} element={<ProductCreate />} />
        <Route path={ROUTES.productDetails()} element={<ProductDetails />} />
        <Route path={ROUTES.productEdit()} element={<ProductEdit />} />
        <Route path="*" element={<Navigate to={ROUTES.adminProducts} replace />} />
      </Route>
    </Routes>
  );
}
