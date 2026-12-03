export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/+$/, '');

// Every backend URL in one place. Routes that need an id add it: `${backendroutes.products}/${id}`.
export const backendroutes = {
  signUp: `${API_URL}/auth/signup`,
  logIn: `${API_URL}/auth/login`,
  me: `${API_URL}/auth/me`,
  products: `${API_URL}/products`,
  facets: `${API_URL}/products/facets`,
  brands: `${API_URL}/brands`,
  categories: `${API_URL}/categories`,
};
