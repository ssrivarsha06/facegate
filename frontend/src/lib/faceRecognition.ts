import { pipeline, env } from '@huggingface/transformers';

env.allowLocalModels = false;
env.useBrowserCache = true;

let featureExtractor: any = null;

export const initializeFaceRecognition = async () => {
  if (!featureExtractor) {
    console.log('Loading face recognition model...');
    featureExtractor = await pipeline(
      'image-feature-extraction',
      'Xenova/clip-vit-base-patch32',
      { device: 'webgpu' }
    );
    console.log('Face recognition model loaded');
  }
  return featureExtractor;
};

// Normalize embedding vector for proper cosine similarity
const normalizeEmbedding = (embedding: number[]): number[] => {
  const norm = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
  return embedding.map(val => val / norm);
};

export const extractFaceEmbedding = async (imageData: HTMLImageElement | HTMLCanvasElement): Promise<number[]> => {
  const extractor = await initializeFaceRecognition();
  
  // Convert image to canvas if needed and resize to 224x224
  let canvas: HTMLCanvasElement;
  if (imageData instanceof HTMLImageElement) {
    canvas = document.createElement('canvas');
    canvas.width = 224;
    canvas.height = 224;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');
    ctx.drawImage(imageData, 0, 0, 224, 224);
  } else {
    // Resize canvas if not already 224x224
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = 224;
    tempCanvas.height = 224;
    const ctx = tempCanvas.getContext('2d');
    if (!ctx) throw new Error('Could not get canvas context');
    ctx.drawImage(imageData, 0, 0, 224, 224);
    canvas = tempCanvas;
  }
  
  const result = await extractor(canvas);
  const rawEmbedding = Array.from(result.data) as number[];
  
  // Normalize for better similarity matching
  return normalizeEmbedding(rawEmbedding);
};

export const compareFaceEmbeddings = (embedding1: number[], embedding2: number[]): number => {
  if (embedding1.length !== embedding2.length) {
    throw new Error('Embeddings must have the same length');
  }
  
  // Calculate cosine similarity
  let dotProduct = 0;
  let norm1 = 0;
  let norm2 = 0;
  
  for (let i = 0; i < embedding1.length; i++) {
    dotProduct += embedding1[i] * embedding2[i];
    norm1 += embedding1[i] * embedding1[i];
    norm2 += embedding2[i] * embedding2[i];
  }
  
  const similarity = dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  return similarity;
};

export const findBestMatch = (
  targetEmbedding: number[],
  storedEmbeddings: Array<{ user_id: string; embedding: number[]; full_name: string }>
): { userId: string; similarity: number; name: string } | null => {
  let bestMatch = null;
  let highestSimilarity = 0;
  
  for (const stored of storedEmbeddings) {
    const similarity = compareFaceEmbeddings(targetEmbedding, stored.embedding);
    if (similarity > highestSimilarity) {
      highestSimilarity = similarity;
      bestMatch = { userId: stored.user_id, similarity, name: stored.full_name };
    }
  }
  
  return bestMatch;
};

export const captureImageFromVideo = (video: HTMLVideoElement): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');
  ctx.drawImage(video, 0, 0);
  return canvas;
};