from flask import Flask, request, jsonify
from flask_cors import CORS
from supabase import create_client, Client
from dotenv import load_dotenv
from face_utils import FaceRecognition
import os
import json
from datetime import datetime

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

# Initialize Supabase
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# Initialize Face Recognition
face_recognition = FaceRecognition()

# Ensure upload folder exists
UPLOAD_FOLDER = 'uploads'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ============================================
# ADMIN ENDPOINTS
# ============================================

@app.route('/api/admin/add-employee', methods=['POST'])
def add_employee():
    """
    Admin adds new employee with facial data
    Expected JSON:
    {
        "name": "John Doe",
        "email": "john@example.com",
        "employee_id": "EMP001",
        "department": "IT",
        "image": "base64_image_string"
    }
    """
    try:
        data = request.json
        
        # Validate required fields
        required_fields = ['name', 'email', 'employee_id', 'image']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        # Save uploaded image temporarily
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        image_filename = f"{data['employee_id']}_{timestamp}.jpg"
        image_path = os.path.join(UPLOAD_FOLDER, image_filename)
        
        saved_path = face_recognition.save_base64_image(data['image'], image_path)
        if not saved_path:
            return jsonify({'error': 'Failed to save image'}), 400
        
        # Extract face embedding
        print(f"Extracting face embedding for {data['name']}...")
        embedding = face_recognition.extract_face_embedding(image_path)
        
        if embedding is None:
            os.remove(image_path)  # Clean up
            return jsonify({'error': 'No face detected in image. Please upload a clear face photo.'}), 400
        
        # Convert embedding to JSON string for storage
        embedding_json = json.dumps(embedding)
        
        # Upload image to Supabase Storage
        with open(image_path, 'rb') as f:
            image_data = f.read()
        
        storage_path = f"employee_photos/{image_filename}"
        supabase.storage.from_('employee-photos').upload(storage_path, image_data)
        
        # Get public URL
        image_url = supabase.storage.from_('employee-photos').get_public_url(storage_path)
        
        # Insert employee data into Supabase
        employee_data = {
            'name': data['name'],
            'email': data['email'],
            'employee_id': data['employee_id'],
            'department': data.get('department', ''),
            'face_embedding': embedding_json,
            'photo_url': image_url,
            'status': 'active',
            'created_at': datetime.now().isoformat()
        }
        
        result = supabase.table('employees').insert(employee_data).execute()
        
        # Clean up temporary file
        os.remove(image_path)
        
        return jsonify({
            'success': True,
            'message': 'Employee added successfully',
            'employee': result.data[0]
        }), 201
        
    except Exception as e:
        print(f"Error adding employee: {str(e)}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/admin/employees', methods=['GET'])
def get_employees():
    """Get all employees"""
    try:
        result = supabase.table('employees').select('*').execute()
        return jsonify({'employees': result.data}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/admin/delete-employee/<employee_id>', methods=['DELETE'])
def delete_employee(employee_id):
    """Delete an employee"""
    try:
        result = supabase.table('employees').delete().eq('employee_id', employee_id).execute()
        return jsonify({'success': True, 'message': 'Employee deleted'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


# ============================================
# EMPLOYEE LOGIN ENDPOINTS
# ============================================

@app.route('/api/employee/verify-face', methods=['POST'])
def verify_face():
    """
    Verify employee face against database
    Expected JSON:
    {
        "image": "base64_image_string"
    }
    """
    try:
        data = request.json
        
        if 'image' not in data:
            return jsonify({'error': 'No image provided'}), 400
        
        # Save captured image temporarily
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        image_filename = f"verify_{timestamp}.jpg"
        image_path = os.path.join(UPLOAD_FOLDER, image_filename)
        
        saved_path = face_recognition.save_base64_image(data['image'], image_path)
        if not saved_path:
            return jsonify({'error': 'Failed to process image'}), 400
        
        # Extract face embedding from captured image
        print("Extracting face from captured image...")
        captured_embedding = face_recognition.extract_face_embedding(image_path)
        
        if captured_embedding is None:
            os.remove(image_path)
            return jsonify({
                'verified': False,
                'message': 'No face detected. Please ensure your face is clearly visible.'
            }), 200
        
        # Get all active employees from database
        result = supabase.table('employees').select('*').eq('status', 'active').execute()
        employees = result.data
        
        if not employees:
            os.remove(image_path)
            return jsonify({
                'verified': False,
                'message': 'No employees registered in system.'
            }), 200
        
        # Compare with each employee's face embedding
        best_match = None
        best_distance = 999
        
        print(f"Comparing against {len(employees)} employees...")
        
        for employee in employees:
            stored_embedding = json.loads(employee['face_embedding'])
            is_match, distance = face_recognition.compare_faces(
                captured_embedding, 
                stored_embedding
            )
            
            print(f"Employee: {employee['name']}, Distance: {distance:.4f}, Match: {is_match}")
            
            if is_match and distance < best_distance:
                best_distance = distance
                best_match = employee
        
        # Clean up temporary file
        os.remove(image_path)
        
        # Log access attempt
        access = {
            'employee_id': best_match['employee_id'] if best_match else None,
            'timestamp': datetime.now().isoformat(),
            'status': 'granted' if best_match else 'denied',
            'confidence': float(1 - best_distance) if best_match else 0
        }
        supabase.table('access').insert(access).execute()
        
        if best_match:
            return jsonify({
                'verified': True,
                'message': 'Access granted',
                'employee': {
                    'name': best_match['name'],
                    'employee_id': best_match['employee_id'],
                    'department': best_match['department'],
                    'photo_url': best_match['photo_url']
                },
                'confidence': float(1 - best_distance)
            }), 200
        else:
            return jsonify({
                'verified': False,
                'message': 'Face not recognized. Access denied.'
            }), 200
            
    except Exception as e:
        print(f"Error verifying face: {str(e)}")
        return jsonify({'error': str(e)}), 500


@app.route('/api/access', methods=['GET'])
def get_access_logs():
    """Get access logs"""
    try:
        result = supabase.table('access').select('*').order('timestamp', desc=True).limit(100).execute()
        return jsonify({'logs': result.data}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'running', 'message': 'Face recognition backend is active'}), 200


if __name__ == '__main__':
    print("Starting Face Recognition Access Control System...")
    print(f"Upload folder: {os.path.abspath(UPLOAD_FOLDER)}")
    app.run(debug=True, host='0.0.0.0', port=5000)