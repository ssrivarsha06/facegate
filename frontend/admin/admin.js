// Check if admin is logged in
if (!sessionStorage.getItem('adminLoggedIn')) {
    window.location.href = 'login.html';
}

// Set admin name
document.getElementById('adminName').textContent = sessionStorage.getItem('adminUsername') || 'Admin';

let allEmployees = [];

// Load employees on page load
document.addEventListener('DOMContentLoaded', function() {
    loadEmployees();
    loadAccessLogs();
});

// Load all employees
async function loadEmployees() {
    showLoading(true);
    try {
        const result = await apiCall(API_CONFIG.ENDPOINTS.GET_EMPLOYEES);
        allEmployees = result.employees || [];
        
        // Update stats
        document.getElementById('totalEmployees').textContent = allEmployees.length;
        document.getElementById('activeUsers').textContent = allEmployees.filter(e => e.status === 'active').length;
        
        // Display employees
        displayEmployees(allEmployees);
        showLoading(false);
    } catch (error) {
        showLoading(false);
        showMessage('Failed to load employees. Please check backend connection.', 'error');
        console.error('Error loading employees:', error);
    }
}

// Display employees in table
function displayEmployees(employees) {
    const tbody = document.getElementById('employeesBody');
    
    if (employees.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 40px; color: #999;">
                    No employees registered yet. Click "Add New Employee" to get started.
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = employees.map(emp => `
        <tr>
            <td>
                <img src="${emp.photo_url || 'https://via.placeholder.com/50'}" 
                     alt="${emp.name}" 
                     style="width: 50px; height: 50px; border-radius: 50%; object-fit: cover;">
            </td>
            <td>${emp.employee_id}</td>
            <td>${emp.name}</td>
            <td>${emp.email}</td>
            <td>${emp.department || 'N/A'}</td>
            <td>
                <span style="padding: 5px 10px; border-radius: 5px; font-size: 12px; 
                             background: ${emp.status === 'active' ? '#d4edda' : '#f8d7da'}; 
                             color: ${emp.status === 'active' ? '#155724' : '#721c24'};">
                    ${emp.status || 'active'}
                </span>
            </td>
            <td class="action-buttons">
                <button onclick="editEmployee('${emp.employee_id}')" class="btn-primary btn-small">Edit</button>
                <button onclick="deleteEmployee('${emp.employee_id}')" class="btn-danger btn-small">Delete</button>
            </td>
        </tr>
    `).join('');
}

// Search employees
function searchEmployees() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const filtered = allEmployees.filter(emp => 
        emp.name.toLowerCase().includes(searchTerm) ||
        emp.employee_id.toLowerCase().includes(searchTerm) ||
        emp.email.toLowerCase().includes(searchTerm) ||
        (emp.department && emp.department.toLowerCase().includes(searchTerm))
    );
    displayEmployees(filtered);
}

// Edit employee
function editEmployee(employeeId) {
    const employee = allEmployees.find(e => e.employee_id === employeeId);
    if (!employee) return;
    
    document.getElementById('editEmployeeId').value = employee.employee_id;
    document.getElementById('editName').value = employee.name;
    document.getElementById('editEmail').value = employee.email;
    document.getElementById('editDepartment').value = employee.department || '';
    
    document.getElementById('editModal').style.display = 'flex';
}

// Close edit modal
function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
}

// Save edited employee
document.getElementById('editForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const employeeId = document.getElementById('editEmployeeId').value;
    const updatedData = {
        name: document.getElementById('editName').value,
        email: document.getElementById('editEmail').value,
        department: document.getElementById('editDepartment').value
    };
    
    // Note: This requires an update endpoint in backend
    // For now, we'll show a message
    showMessage('Edit functionality requires backend update endpoint. Employee data noted.', 'info');
    closeEditModal();
    
    // You can implement the actual API call here when backend is ready
});

// Delete employee
async function deleteEmployee(employeeId) {
    if (!confirm('Are you sure you want to delete this employee?')) {
        return;
    }
    
    try {
        const result = await apiCall(`${API_CONFIG.ENDPOINTS.DELETE_EMPLOYEE}/${employeeId}`, 'DELETE');
        
        if (result.success) {
            showMessage('Employee deleted successfully', 'success');
            loadEmployees(); // Reload list
        } else {
            showMessage('Failed to delete employee', 'error');
        }
    } catch (error) {
        showMessage('Error deleting employee. Please check backend connection.', 'error');
        console.error('Delete error:', error);
    }
}

// Load access logs
async function loadAccessLogs() {
    try {
        const result = await apiCall(API_CONFIG.ENDPOINTS.ACCESS_LOGS);
        const logs = result.logs || [];
        
        // Count today's access
        const today = new Date().toISOString().split('T')[0];
        const todayLogs = logs.filter(log => log.timestamp.startsWith(today));
        document.getElementById('todayAccess').textContent = todayLogs.length;
    } catch (error) {
        console.error('Error loading access logs:', error);
    }
}

// Navigate to add employee page
function goToAddEmployee() {
    window.location.href = 'add-employee.html';
}

// Logout
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        sessionStorage.removeItem('adminLoggedIn');
        sessionStorage.removeItem('adminUsername');
        window.location.href = '../index.html';
    }
}

// Show loading spinner
function showLoading(show) {
    const loading = document.getElementById('loading');
    if (show) {
        loading.classList.add('active');
    } else {
        loading.classList.remove('active');
    }
}

// Show status messages
function showMessage(message, type) {
    const statusMessage = document.getElementById('statusMessage');
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
    statusMessage.style.display = 'block';
    
    setTimeout(() => {
        statusMessage.style.display = 'none';
    }, 5000);
}