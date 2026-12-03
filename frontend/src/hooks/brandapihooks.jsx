import { Axios } from '../api/axios.js';
import { backendroutes } from '../constants/config.js';

export const getBrands = async () => {
  const response = await Axios({ method: 'get', url: backendroutes.brands });
  return response.data.data;
};

export const createBrand = async (name) => {
  const response = await Axios({ method: 'post', url: backendroutes.brands, data: { name } });
  return response.data.data;
};

export const updateBrand = async (id, name) => {
  const response = await Axios({ method: 'put', url: `${backendroutes.brands}/${id}`, data: { name } });
  return response.data.data;
};

export const deleteBrand = async (id) => {
  const response = await Axios({ method: 'delete', url: `${backendroutes.brands}/${id}` });
  return response.data.data;
};
