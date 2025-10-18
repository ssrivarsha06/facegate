from deepface import DeepFace
import os
import base64
from PIL import Image
import io
import numpy as np

class FaceRecognition:
    def __init__(self):
        self.model_name = "Facenet"  # Fast and accurate
        self.detector_backend = "opencv"
        
    def extract_face_embedding(self, image_path):
        """
        Extract facial embedding from an image
        Returns: embedding vector (128 dimensions) or None if no face detected
        """
        try:
            # Extract face embedding
            embedding_objs = DeepFace.represent(
                img_path=image_path,
                model_name=self.model_name,
                detector_backend=self.detector_backend,
                enforce_detection=True
            )
            
            if embedding_objs and len(embedding_objs) > 0:
                # Get the first face's embedding
                embedding = embedding_objs[0]["embedding"]
                return embedding
            return None
            
        except Exception as e:
            print(f"Error extracting embedding: {str(e)}")
            return None
    
    def compare_faces(self, embedding1, embedding2, threshold=5):
        """
        Compare two face embeddings
        Returns: (is_match: bool, distance: float)
        Lower distance = more similar (threshold: 0.6 for Facenet)
        """
        try:
            # Calculate Euclidean distance
            embedding1 = np.array(embedding1)
            embedding2 = np.array(embedding2)
            distance = np.linalg.norm(embedding1 - embedding2)
            
            is_match = distance < threshold
            return is_match, distance
            
        except Exception as e:
            print(f"Error comparing faces: {str(e)}")
            return False, 999
    
    def save_base64_image(self, base64_string, save_path):
        """
        Save base64 image to file
        Returns: saved file path or None
        """
        try:
            # Remove data URL prefix if present
            if ',' in base64_string:
                base64_string = base64_string.split(',')[1]
            
            # Decode and save
            image_data = base64.b64decode(base64_string)
            image = Image.open(io.BytesIO(image_data))
            
            # Convert to RGB if needed
            if image.mode != 'RGB':
                image = image.convert('RGB')
            
            image.save(save_path)
            return save_path
            
        except Exception as e:
            print(f"Error saving image: {str(e)}")
            return None