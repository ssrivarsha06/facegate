// Global variables
let cameraHandler;
let capturedImage = null;

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    const video = document.getElementById('video');
    const canvas = document.getElementById('canvas');
    const preview = document.getElementById('preview');
    const startCameraBtn = document.getElementById('startCameraBtn');
    const verifyBtn = document.getElementById('verifyBtn');
    const retryBtn = document.getElementById('retryBtn');

    // Initialize camera handler
    cameraHandler = new CameraHandler(video, canvas);

    // Start camera button
    startCameraBtn.addEventListener('click', async function() {
        const started = await cameraHandler.startCamera();
        if (started) {
            video.classList.add('active');
            startCameraBtn.style.display = 'none';
            verifyBtn.style.display = 'inline-block';
            hideStatus();
        }
    });

    // Verify face button
    verifyBtn.addEventListener('click', async function() {
        // Capture current frame
        capturedImage = cameraHandler.captureImage();
        
        // Show preview
        preview.src = capturedImage;
        preview.classList.add('active');
        video.classList.remove('active');
        
        // Stop camera
        cameraHandler.stopCamera();
        
        // Hide verify button
        verifyBtn.style.display = 'none';
        
        // Show loading
        showLoading(true);

        try {
            // Call verification API
            const result = await apiCall(API_CONFIG.ENDPOINTS.VERIFY_FACE, 'POST', {
                image: capturedImage
            });

            showLoading(false);

            if (result.verified) {
                // Access granted - store employee data and redirect
                sessionStorage.setItem('employeeLoggedIn', 'true');
                sessionStorage.setItem('employeeData', JSON.stringify(result.employee));
                
                showStatus(
                    'success',
                    '✅',
                    'Access Granted!',
                    `Welcome ${result.employee.name}! Redirecting to dashboard...`,
                    result.employee
                );
                
                // Redirect to employee dashboard after 2 seconds
                setTimeout(() => {
                    window.location.href = 'dashboard.html';
                }, 2000);
                
            } else {
                // Access denied
                showStatus(
                    'error',
                    '❌',
                    'Access Denied',
                    result.message || 'Face not recognized. Please try again or contact admin.'
                );
                retryBtn.style.display = 'inline-block';
            }

        } catch (error) {
            showLoading(false);
            showStatus(
                'error',
                '⚠️',
                'Connection Error',
                'Could not connect to server. Please ensure backend is running on http://localhost:5000'
            );
            retryBtn.style.display = 'inline-block';
            console.error('Verification error:', error);
        }
    });

    // Retry button
    retryBtn.addEventListener('click', async function() {
        // Reset UI
        preview.classList.remove('active');
        preview.src = '';
        capturedImage = null;
        hideStatus();
        retryBtn.style.display = 'none';
        
        // Restart camera
        const started = await cameraHandler.startCamera();
        if (started) {
            video.classList.add('active');
            verifyBtn.style.display = 'inline-block';
        } else {
            startCameraBtn.style.display = 'inline-block';
        }
    });
});

// Show loading spinner
function showLoading(show) {
    const loading = document.getElementById('loading');
    if (show) {
        loading.classList.add('active');
    } else {
        loading.classList.remove('active');
    }
}

// Show status message
function showStatus(type, icon, title, message, employeeData = null) {
    const statusBox = document.getElementById('statusBox');
    const statusIcon = document.getElementById('statusIcon');
    const statusTitle = document.getElementById('statusTitle');
    const statusMessage = document.getElementById('statusMessage');
    const employeeInfo = document.getElementById('employeeInfo');

    statusBox.className = `status-box ${type}`;
    statusIcon.textContent = icon;
    statusTitle.textContent = title;
    statusMessage.textContent = message;

    // Show employee info if available
    if (employeeData) {
        const confidence = (employeeData.confidence * 100).toFixed(1);
        employeeInfo.innerHTML = `
            <p><strong>Name:</strong> ${employeeData.name}</p>
            <p><strong>Employee ID:</strong> ${employeeData.employee_id}</p>
            <p><strong>Department:</strong> ${employeeData.department || 'N/A'}</p>
            <p><strong>Match Confidence:</strong> ${confidence}%</p>
        `;
        employeeInfo.style.display = 'block';
    } else {
        employeeInfo.style.display = 'none';
    }

    statusBox.style.display = 'block';
}

// Hide status message
function hideStatus() {
    const statusBox = document.getElementById('statusBox');
    statusBox.style.display = 'none';
}