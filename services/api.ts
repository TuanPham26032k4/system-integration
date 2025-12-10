import axios from 'axios';

const api = axios.create({
    // Trỏ về địa chỉ Backend Python đang chạy
    baseURL: 'http://localhost:8000/api', 
    headers: {
        'Content-Type': 'application/json',
    },
});

export default api;