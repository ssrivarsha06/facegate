// API Configuration
const API_CONFIG = {
    BASE_URL: 'http://localhost:5000/api',
    ENDPOINTS: {
        ADD_EMPLOYEE: '/admin/add-employee',
        GET_EMPLOYEES: '/admin/employees',
        DELETE_EMPLOYEE: '/admin/delete-employee',
        VERIFY_FACE: '/employee/verify-face',
        ACCESS_LOGS: '/access'
    }
};

// Helper function to make API calls
async function apiCall(endpoint, method = 'GET', data = null) {
    const options = {
        method: method,
        headers: {
            'Content-Type': 'application/json'
        }
    };

    if (data) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(`${API_CONFIG.BASE_URL}${endpoint}`, options);
        const result = await response.json();
        return result;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}