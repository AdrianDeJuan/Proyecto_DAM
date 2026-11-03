import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from '../components/Layout';
import AdminDashboard from '../pages/products/AdminDashboard';
import List from '../pages/products/List';
import New from '../pages/products/New';
import Edit from '../pages/products/Edit';
import { ROUTES } from './paths';

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to={ROUTES.adminProducts} replace />} />
        <Route path={ROUTES.adminProducts} element={<AdminDashboard />} />
        <Route path={ROUTES.products} element={<List />} />
        <Route path={ROUTES.productNew} element={<New />} />
        <Route path={ROUTES.productEdit()} element={<Edit />} />
        {/* La página de detalles queda desactivada hasta adaptar esa vista al nuevo esquema. */}
        {/* <Route path={ROUTES.productDetails()} element={<ProductDetails />} /> */}
        <Route path="*" element={<Navigate to={ROUTES.adminProducts} replace />} />
      </Route>
    </Routes>
  );
}
