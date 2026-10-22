export const ROUTES = {
  home: '/',
  adminProducts: '/admin/products',
  products: '/products',
  productNew: '/products/new',
  productDetails: (id = ':id') => `/products/${id}`,
  productEdit: (id = ':id') => `/products/${id}/edit`
};
