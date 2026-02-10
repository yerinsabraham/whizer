import { ref, uploadBytes, getDownloadURL, deleteObject, UploadMetadata } from 'firebase/storage';
import { storage } from '@/lib/firebase';

export interface UploadResult {
  downloadURL: string;
  filePath: string;
  fileName: string;
  fileSize: number;
}

export interface UploadProgress {
  bytesTransferred: number;
  totalBytes: number;
  percent: number;
}

export type StorageFolder = 'kyc' | 'profile' | 'documents';

/**
 * Upload a file to Firebase Storage
 * @param file - The file to upload
 * @param userId - The user ID (for organizing files by user)
 * @param folder - The folder type ('kyc', 'profile', or 'documents')
 * @param fileName - Optional custom filename. If not provided, uses original filename with timestamp
 * @param onProgress - Optional progress callback
 * @returns Promise<UploadResult>
 */
export async function uploadFile(
  file: File,
  userId: string,
  folder: StorageFolder,
  fileName?: string,
  onProgress?: (progress: UploadProgress) => void
): Promise<UploadResult> {
  if (!file || !userId || !folder) {
    throw new Error('Missing required upload parameters');
  }

  // Validate file size (10MB for KYC documents, 5MB for others)
  const maxSize = folder === 'kyc' ? 10 * 1024 * 1024 : 5 * 1024 * 1024; // 10MB or 5MB
  if (file.size > maxSize) {
    throw new Error(`File size exceeds ${maxSize / (1024 * 1024)}MB limit`);
  }

  // Validate file type
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Invalid file type. Only JPEG, PNG, WebP, and PDF files are allowed.');
  }

  // Generate filename with timestamp to prevent collisions
  const timestamp = Date.now();
  const originalName = fileName || file.name;
  const safeName = originalName.replace(/[^a-zA-Z0-9.-]/g, '_'); // Remove special characters
  const finalFileName = `${timestamp}_${safeName}`;

  // Create storage path
  const filePath = `users/${userId}/${folder}/${finalFileName}`;
  const storageRef = ref(storage, filePath);

  // Prepare metadata
  const metadata: UploadMetadata = {
    contentType: file.type,
    customMetadata: {
      uploadedAt: new Date().toISOString(),
      originalName: originalName,
      folder: folder,
      userId: userId
    }
  };

  try {
    // Upload file with progress tracking if callback provided
    if (onProgress) {
      // Note: uploadBytes doesn't provide progress, we'd need uploadBytesResumable for that
      // For now, we'll simulate progress
      onProgress({ bytesTransferred: 0, totalBytes: file.size, percent: 0 });
    }

    const uploadResult = await uploadBytes(storageRef, file, metadata);
    
    if (onProgress) {
      onProgress({ bytesTransferred: file.size, totalBytes: file.size, percent: 100 });
    }

    // Get download URL
    const downloadURL = await getDownloadURL(uploadResult.ref);

    return {
      downloadURL,
      filePath,
      fileName: finalFileName,
      fileSize: file.size
    };
  } catch (error) {
    console.error('Upload failed:', error);
    throw new Error(`Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Upload multiple files sequentially
 * @param files - Array of files to upload
 * @param userId - The user ID
 * @param folder - The folder type
 * @param onProgress - Progress callback for each file
 * @returns Promise<UploadResult[]>
 */
export async function uploadMultipleFiles(
  files: File[],
  userId: string,
  folder: StorageFolder,
  onProgress?: (fileIndex: number, progress: UploadProgress) => void
): Promise<UploadResult[]> {
  const results: UploadResult[] = [];
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const result = await uploadFile(
      file,
      userId,
      folder,
      undefined,
      onProgress ? (progress) => onProgress(i, progress) : undefined
    );
    results.push(result);
  }

  return results;
}

/**
 * Delete a file from Firebase Storage
 * @param filePath - The full path to the file in storage
 * @returns Promise<void>
 */
export async function deleteFile(filePath: string): Promise<void> {
  if (!filePath) {
    throw new Error('File path is required');
  }

  try {
    const fileRef = ref(storage, filePath);
    await deleteObject(fileRef);
  } catch (error) {
    console.error('Delete failed:', error);
    throw new Error(`Delete failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Get file download URL (for files that are already uploaded)
 * @param filePath - The full path to the file in storage
 * @returns Promise<string>
 */
export async function getFileURL(filePath: string): Promise<string> {
  if (!filePath) {
    throw new Error('File path is required');
  }

  try {
    const fileRef = ref(storage, filePath);
    return await getDownloadURL(fileRef);
  } catch (error) {
    console.error('Failed to get download URL:', error);
    throw new Error(`Failed to get file URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

// File type validators
export const validateImageFile = (file: File): boolean => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  return allowedTypes.includes(file.type);
};

export const validateDocumentFile = (file: File): boolean => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  return allowedTypes.includes(file.type);
};

// File size formatters
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};