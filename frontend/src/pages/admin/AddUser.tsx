import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Camera, Loader2, UserPlus, Shield } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { z } from 'zod';
import {
  extractFaceEmbedding,
  captureImageFromVideo,
} from '@/lib/faceRecognition';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Validation schema
const userSchema = z.object({
  email: z.string()
    .trim()
    .email({ message: "Invalid email address" })
    .max(255, { message: "Email must be less than 255 characters" }),
  password: z.string()
    .min(8, { message: "Password must be at least 8 characters" })
    .max(100, { message: "Password must be less than 100 characters" })
    .regex(/[A-Z]/, { message: "Password must contain an uppercase letter" })
    .regex(/[a-z]/, { message: "Password must contain a lowercase letter" })
    .regex(/[0-9]/, { message: "Password must contain a number" }),
  fullName: z.string()
    .trim()
    .min(2, { message: "Name must be at least 2 characters" })
    .max(100, { message: "Name must be less than 100 characters" }),
  employeeId: z.string()
    .trim()
    .max(50, { message: "Employee ID must be less than 50 characters" })
    .optional()
    .or(z.literal('')),
  department: z.string()
    .trim()
    .max(100, { message: "Department must be less than 100 characters" })
    .optional()
    .or(z.literal('')),
  role: z.enum(['user', 'admin']),
});

const AddUser = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    employeeId: '',
    department: '',
    role: 'user',
  });
  const [loading, setLoading] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [embedding, setEmbedding] = useState<number[] | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const navigate = useNavigate();
  const { signOut } = useAuth();

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setCameraActive(true);
      }
    } catch (error) {
      toast.error('Camera Error', {
        description: 'Could not access camera',
      });
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const capturePhoto = async () => {
    if (!videoRef.current || !cameraActive) return;

    setLoading(true);
    try {
      const canvas = captureImageFromVideo(videoRef.current);
      const imageData = canvas.toDataURL('image/jpeg');
      setCapturedImage(imageData);

      // Extract face embedding
      toast.info('Processing image...', {
        description: 'Extracting facial features using AI',
      });
      
      const faceEmbedding = await extractFaceEmbedding(canvas);
      console.log('Extracted embedding length:', faceEmbedding.length);
      setEmbedding(faceEmbedding);
      
      stopCamera();
      
      toast.success('Photo Captured', {
        description: `Facial features extracted successfully (${faceEmbedding.length} features)`,
      });
    } catch (error: any) {
      console.error('Capture error:', error);
      toast.error('Capture Failed', {
        description: error.message || 'Please try again',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!embedding || !capturedImage) {
      toast.error('Missing Information', {
        description: 'Please capture a photo first',
      });
      return;
    }

    // Validate form data
    const validationResult = userSchema.safeParse(formData);
    if (!validationResult.success) {
      toast.error('Validation Error', {
        description: validationResult.error.errors[0].message,
      });
      return;
    }

    setLoading(true);

    try {
      
      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            full_name: formData.fullName,
            role: formData.role,
          },
          emailRedirectTo: `${window.location.origin}/`,
        },
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('User creation failed');

      console.log('User created:', authData.user.id);

      // Update profile with additional info
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          employee_id: formData.employeeId,
          department: formData.department,
        })
        .eq('id', authData.user.id);

      if (profileError) {
        console.error('Profile update error:', profileError);
        throw profileError;
      }

      console.log('Profile updated');

      // Store face embedding as JSON array
      const { error: embeddingError } = await supabase
        .from('face_embeddings')
        .insert({
          user_id: authData.user.id,
          embedding: embedding, // Store as JSON array
          image_url: capturedImage,
        });

      if (embeddingError) {
        console.error('Embedding storage error:', embeddingError);
        throw embeddingError;
      }

      console.log('Face embedding stored successfully');

      toast.success('User Added', {
        description: `${formData.fullName} has been successfully enrolled with facial recognition`,
      });

      navigate('/admin/users');
    } catch (error: any) {
      console.error('Enrollment error:', error);
      toast.error('Enrollment Failed', {
        description: error.message || 'Please try again',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-primary/5">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <Shield className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">Add New User</h1>
              <p className="text-sm text-muted-foreground">
                Enroll employee with facial recognition
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={() => navigate('/admin/users')} variant="outline">
              Cancel
            </Button>
            <Button onClick={signOut} variant="outline">
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Form */}
          <Card className="p-6">
            <h2 className="mb-6 text-xl font-semibold">User Information</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  value={formData.fullName}
                  onChange={(e) =>
                    setFormData({ ...formData, fullName: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="employeeId">Employee ID</Label>
                <Input
                  id="employeeId"
                  value={formData.employeeId}
                  onChange={(e) =>
                    setFormData({ ...formData, employeeId: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  value={formData.department}
                  onChange={(e) =>
                    setFormData({ ...formData, department: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value) =>
                    setFormData({ ...formData, role: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">User</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button type="submit" className="w-full" disabled={loading || !embedding}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Enrolling...
                  </>
                ) : (
                  <>
                    <UserPlus className="mr-2 h-5 w-5" />
                    Enroll User
                  </>
                )}
              </Button>
            </form>
          </Card>

          {/* Camera */}
          <Card className="p-6">
            <h2 className="mb-6 text-xl font-semibold">Facial Recognition</h2>
            <div className="space-y-4">
              {capturedImage ? (
                <div className="relative">
                  <img
                    src={capturedImage}
                    alt="Captured"
                    className="w-full rounded-lg"
                  />
                  <Button
                    onClick={() => {
                      setCapturedImage(null);
                      setEmbedding(null);
                      startCamera();
                    }}
                    className="mt-4 w-full"
                  >
                    Retake Photo
                  </Button>
                </div>
              ) : (
                <>
                  <div className="relative overflow-hidden rounded-lg bg-muted">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-96 w-full object-cover"
                    />
                  </div>
                  
                  <div className="flex gap-4">
                    {!cameraActive ? (
                      <Button onClick={startCamera} className="flex-1">
                        <Camera className="mr-2 h-5 w-5" />
                        Start Camera
                      </Button>
                    ) : (
                      <>
                        <Button onClick={capturePhoto} className="flex-1">
                          Capture Photo
                        </Button>
                        <Button onClick={stopCamera} variant="outline">
                          Stop
                        </Button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default AddUser;