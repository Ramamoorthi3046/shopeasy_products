import { Axios } from '../api/axios.js';
import { backendroutes } from '../constants/config.js';

// The API answers { status, message, data }. Each function below returns just `data`.

export const getProducts = async (params) => {
  const response = await Axios({ method: 'get', url: backendroutes.products, params });
  return response.data.data;
};

// Brand / category names with active-product counts, plus the price span (for the storefront sidebar).
export const getFacets = async () => {
  const response = await Axios({ method: 'get', url: backendroutes.facets });
  return response.data.data;
};

export const getProduct = async (id) => {
  const response = await Axios({ method: 'get', url: `${backendroutes.products}/${id}` });
  return response.data.data;
};

export const postProduct = async (payload) => {
  const response = await Axios({ method: 'post', url: backendroutes.products, data: payload });
  return response.data.data;
};

export const putProduct = async (id, payload) => {
  const response = await Axios({ method: 'put', url: `${backendroutes.products}/${id}`, data: payload });
  return response.data.data;
};

export const deleteProduct = async (id) => {
  const response = await Axios({ method: 'delete', url: `${backendroutes.products}/${id}` });
  return response.data.data;
};
