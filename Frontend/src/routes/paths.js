export const ROUTES = {
  home: '/',
  adminProducts: '/admin/products',
  products: '/products',
  productNew: '/products/new',
  // productDetails: (id = ':id') => `/products/${id}`, // Desactivado: la vista de detalles no se usa.
  productEdit: (id = ':id') => `/products/${id}/edit`
};
