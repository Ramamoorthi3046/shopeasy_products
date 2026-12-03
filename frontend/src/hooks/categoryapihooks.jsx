import { Axios } from '../api/axios.js';
import { backendroutes } from '../constants/config.js';

export const getCategories = async () => {
  const response = await Axios({ method: 'get', url: backendroutes.categories });
  return response.data.data;
};

export const createCategory = async (name) => {
  const response = await Axios({ method: 'post', url: backendroutes.categories, data: { name } });
  return response.data.data;
};

export const updateCategory = async (id, name) => {
  const response = await Axios({ method: 'put', url: `${backendroutes.categories}/${id}`, data: { name } });
  return response.data.data;
};

export const deleteCategory = async (id) => {
  const response = await Axios({ method: 'delete', url: `${backendroutes.categories}/${id}` });
  return response.data.data;
};
