export const ROUTES = {
  home: '/', adminProducts: '/admin/products', products: '/products', productNew: '/products/new', productEdit: (id = ':id') => `/products/${id}/edit`,
  adminCategories: '/admin/categories', categoryList: '/admin/categories/list', categoryNew: '/admin/categories/new', categoryEdit: (id = ':id') => `/admin/categories/${id}/edit`,
  adminLocations: '/admin/locations', locationList: '/admin/locations/list', locationNew: '/admin/locations/new', locationEdit: (id = ':id') => `/admin/locations/${id}/edit`,
  adminRoles: '/admin/roles', roleList: '/admin/roles/list', roleNew: '/admin/roles/new', roleEdit: (id = ':id') => `/admin/roles/${id}/edit`,
  adminUsers: '/admin/users', userList: '/admin/users/list', userNew: '/admin/users/new', userEdit: (id = ':id') => `/admin/users/${id}/edit`,
  adminSellers: '/admin/sellers', sellerList: '/admin/sellers/list', sellerNew: '/admin/sellers/new', sellerEdit: (id = ':id') => `/admin/sellers/${id}/edit`,
  adminVariants: '/admin/variants', variantList: '/admin/variants/list', variantNew: '/admin/variants/new', variantEdit: (id = ':id') => `/admin/variants/${id}/edit`
};
