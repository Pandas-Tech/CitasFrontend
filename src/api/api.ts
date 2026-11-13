import axios from 'axios';

// Mismo contrato del backend Node: /api/usuarios/login y /api/usuarios/profile.
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
    timeout: 15000,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');

    if (token) {
        config.headers.set('Authorization', `Bearer ${token}`);
    }

    return config;
});

export default api;
