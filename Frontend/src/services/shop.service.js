import { apiGet } from './api';

const basePath = '/shop';

/**
 * Obtiene los datos públicos que necesita la página principal de la tienda.
 * No envía el JWT porque este endpoint es público.
 */
export async function getShopHome() {
  return apiGet(`${basePath}/home`, { skipAuth: true });
}
