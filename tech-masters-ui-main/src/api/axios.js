import axios from 'axios';

// This points to your running backend
const api = axios.create({
    baseURL: 'http://localhost:5000/api', 
});

// Automatically add the Token to every request if we are logged in
api.interceptors.request.use((config) => {
    const user = JSON.parse(localStorage.getItem('user'));
    if (user && user.token) {
        config.headers.Authorization = `Bearer ${user.token}`;
    }
    return config;
});

export default api;