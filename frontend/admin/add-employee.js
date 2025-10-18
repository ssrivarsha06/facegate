// Global variables
let cameraHandler;
let capturedImage = null;

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    const video = document.getElementById('video');
    const canvas = document.getElementById('canvas');
    const preview = document.getElementById('preview');
    const startCameraBtn = document.getElementById('startCameraBtn');
    const captureBtn = document.getElementById('captureBtn');
    const retakeBtn = document.getElementById('retakeBtn');
    const fileInput = document.getElementById('fileInput');
    const employeeForm = document.getElementById('employeeForm');

    // Initialize camera handler
    cameraHandler = new CameraHandler(video, canvas);

    // Start camera button
    startCameraBtn.addEventListener('click', async function() {
        const started = await cameraHandler.startCamera();
        if (started) {
            video.classList.add('active');
            startCameraBtn.style.display = 'none';
            captureBtn.style.display = 'inline-block';
        }
    });

    // Capture photo button
    captureBtn.addEventListener('click', function() {
        capturedImage = cameraHandler.captureImage();
        
        // Show preview
        preview.src = capturedImage;
        preview.classList.add('active');
        video.classList.remove('active');
        
        // Update buttons
        captureBtn.style.display = 'none';
        retakeBtn.style.display = 'inline-block';
        
        // Stop camera
        cameraHandler.stopCamera();
    });

    // Retake photo button
    retakeBtn.addEventListener('click', async function() {
        capturedImage = null;
        preview.classList.remove('active');
        preview.src = '';
        
        // Restart camera
        const started = await cameraHandler.startCamera();
        if (started) {
            video.classList.add('active');
            captureBtn.style.display = 'inline-block';
            retakeBtn.style.display = 'none';
        }
    });

    // File upload
    fileInput.addEventListener('change', async function(e) {
        const file = e.target.files[0];
        if (file) {
            capturedImage = await CameraHandler.fileToBase64(file);
            
            // Show preview
            preview.src = capturedImage;
            preview.classList.add('active');
            video.classList.remove('active');
            
            // Stop camera if running
            cameraHandler.stopCamera();
            
            // Update buttons
            startCameraBtn.style.display = 'none';
            captureBtn.style.display = 'none';
            retakeBtn.style.display = 'inline-block';
        }
    });

    // Form submission
    employeeForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Validate image
        if (!capturedImage) {
            showMessage('Please capture or upload a photo', 'error');
            return;
        }

        // Get form data
        const formData = {
            name: document.getElementById('name').value,
            email: document.getElementById('email').value,
            employee_id: document.getElementById('employeeId').value,
            department: document.getElementById('department').value,
            image: capturedImage
        };

        // Show loading
        showLoading(true);

        try {
            // Call API
            const result = await apiCall(API_CONFIG.ENDPOINTS.ADD_EMPLOYEE, 'POST', formData);

            showLoading(false);

            if (result.success) {
                showMessage(`✅ Employee ${formData.name} added successfully!`, 'success');
                
                // Reset form
                employeeForm.reset();
                capturedImage = null;
                preview.classList.remove('active');
                preview.src = '';
                retakeBtn.style.display = 'none';
                startCameraBtn.style.display = 'inline-block';
                
                // Redirect after 2 seconds
                setTimeout(() => {
                    // window.location.href = 'dashboard.html'; // Uncomment if you have dashboard
                }, 2000);
            } else {
                showMessage('❌ Error: ' + result.error, 'error');
            }
        } catch (error) {
            showLoading(false);
            showMessage('❌ Failed to add employee. Please check backend connection.', 'error');
            console.error('Error:', error);
        }
    });
});

// Helper function to show loading spinner
function showLoading(show) {
    const loading = document.getElementById('loading');
    if (show) {
        loading.classList.add('active');
    } else {
        loading.classList.remove('active');
    }
}

// Helper function to show status messages
function showMessage(message, type) {
    const statusMessage = document.getElementById('statusMessage');
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
    statusMessage.style.display = 'block';
    
    // Auto hide after 5 seconds
    setTimeout(() => {
        statusMessage.style.display = 'none';
    }, 5000);
}