import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Camera, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  extractFaceEmbedding,
  findBestMatch,
  captureImageFromVideo,
} from '@/lib/faceRecognition';

const SIMILARITY_THRESHOLD = 0.65; // Lowered threshold for CLIP model

const UserLogin = () => {
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [result, setResult] = useState<'granted' | 'denied' | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const navigate = useNavigate();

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
      toast.error('Camera Access Denied', {
        description: 'Please allow camera access to continue',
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

  const handleVerification = async () => {
    if (!videoRef.current || !cameraActive) {
      toast.error('Camera Error', {
        description: 'Please start the camera first',
      });
      return;
    }

    setVerifying(true);
    setResult(null);

    try {
      // Capture image from video
      const canvas = captureImageFromVideo(videoRef.current);
      
      toast.info('Processing...', {
        description: 'Analyzing facial features',
      });
      
      // Extract face embedding
      const embedding = await extractFaceEmbedding(canvas);
      
      console.log('Extracted embedding, length:', embedding.length);
      
      // Fetch all stored embeddings with active users
      const { data: storedEmbeddings, error: fetchError } = await supabase
        .from('face_embeddings')
        .select(`
          user_id,
          embedding,
          profiles!inner(full_name, is_active)
        `);

      if (fetchError) {
        console.error('Fetch error:', fetchError);
        throw fetchError;
      }

      console.log('Fetched embeddings:', storedEmbeddings?.length || 0);

      if (!storedEmbeddings || storedEmbeddings.length === 0) {
        toast.error('No Users Enrolled', {
          description: 'Please contact admin to enroll users first',
        });
        setVerifying(false);
        return;
      }

      // Filter active users and parse embeddings
      const activeEmbeddings = storedEmbeddings
        .filter((item: any) => item.profiles.is_active)
        .map((item: any) => ({
          user_id: item.user_id,
          embedding: Array.isArray(item.embedding) ? item.embedding : JSON.parse(item.embedding),
          full_name: item.profiles.full_name,
        }));

      console.log('Active embeddings to compare:', activeEmbeddings.length);

      // Find best match
      const match = findBestMatch(embedding, activeEmbeddings);

      if (!match || match.similarity < SIMILARITY_THRESHOLD) {
        // Access denied
        setResult('denied');
        
        // Log failed attempt only if match exists
        if (match) {
          await supabase.from('access').insert({
            user_id: match.userId,
            attempted_name: match.name,
            access_granted: false,
            confidence_score: match.similarity,
          });
        }

        toast.error('Access Denied', {
          description: match 
            ? `Face not recognized (${(match.similarity * 100).toFixed(1)}% match, need ${(SIMILARITY_THRESHOLD * 100)}%)`
            : 'No face match found',
        });

        // Auto retry
        setTimeout(() => {
          setResult(null);
        }, 3000);
        
        return;
      }

      // Access granted - authenticate via edge function
      setResult('granted');
      stopCamera();
      
      toast.success('Access Granted', {
        description: `Welcome, ${match.name}! Authenticating...`,
      });

      // Call secure edge function to create session
      const { data: authData, error: authError } = await supabase.functions.invoke('facial-auth', {
        body: { userId: match.userId, similarity: match.similarity }
      });

      if (authError || !authData?.success) {
        setResult('denied');
        toast.error('Authentication Failed', {
          description: 'Could not create secure session. Please try again.',
        });
        return;
      }

      // Extract token from magic link and verify
      const url = new URL(authData.authUrl);
      const token = url.searchParams.get('token');
      const type = url.searchParams.get('type');

      if (token && type) {
        const { error: verifyError } = await supabase.auth.verifyOtp({
          token_hash: token,
          type: type as any,
        });

        if (verifyError) {
          setResult('denied');
          toast.error('Session Creation Failed', {
            description: 'Please try again or contact admin.',
          });
          return;
        }
      }

      // Navigate to dashboard after successful auth
      setTimeout(() => {
        navigate('/dashboard');
      }, 1500);
    } catch (error: any) {
      console.error('Verification error:', error);
      toast.error('Verification Failed', {
        description: error.message || 'Please try again',
      });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-accent/5 p-4">
      <Card className="w-full max-w-2xl p-8">
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex rounded-full bg-accent/10 p-4">
            <Camera className="h-10 w-10 text-accent" />
          </div>
          <h1 className="text-3xl font-bold">Facial Recognition Login</h1>
          <p className="mt-2 text-muted-foreground">
            Position your face in the camera and verify your identity
          </p>
        </div>

        <div className="space-y-6">
          {/* Video Preview */}
          <div className="relative overflow-hidden rounded-lg bg-muted">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-96 w-full object-cover"
            />
            
            {result && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                {result === 'granted' ? (
                  <div className="text-center">
                    <CheckCircle className="mx-auto mb-4 h-20 w-20 text-success" />
                    <p className="text-2xl font-bold text-white">Access Granted</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <XCircle className="mx-auto mb-4 h-20 w-20 text-destructive" />
                    <p className="text-2xl font-bold text-white">Access Denied</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="flex gap-4">
            {!cameraActive ? (
              <Button onClick={startCamera} className="flex-1" size="lg">
                <Camera className="mr-2 h-5 w-5" />
                Start Camera
              </Button>
            ) : (
              <>
                <Button 
                  onClick={handleVerification} 
                  disabled={verifying}
                  className="flex-1"
                  size="lg"
                >
                  {verifying ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    'Verify Identity'
                  )}
                </Button>
                <Button 
                  onClick={stopCamera} 
                  variant="outline"
                  size="lg"
                >
                  Stop
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default UserLogin;