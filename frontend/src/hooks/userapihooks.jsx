import { Axios } from '../api/axios.js';
import { backendroutes } from '../constants/config.js';

// Both return { token, user }.
export const signup = async (payload) => {
  const response = await Axios({ method: 'post', url: backendroutes.signUp, data: payload });
  return response.data.data;
};

export const login = async (payload) => {
  const response = await Axios({ method: 'post', url: backendroutes.logIn, data: payload });
  return response.data.data;
};

// The logged-in user, looked up from the saved token.
export const getMe = async () => {
  const response = await Axios({ method: 'get', url: backendroutes.me });
  return response.data.data.user;
};
