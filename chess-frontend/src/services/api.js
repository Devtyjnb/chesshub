import axios from "axios";
import { SERVER_URL } from "../config";

const api = axios.create({
  baseURL: `${SERVER_URL}/api`,
});

// Attach the saved token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;