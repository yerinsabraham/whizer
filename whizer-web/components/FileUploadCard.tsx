'use client';

import React, { useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import CameraCapture from './CameraCapture';
import { uploadFile, UploadProgress, UploadResult, formatFileSize, validateDocumentFile } from '@/services/storage';

interface FileUploadCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  acceptedTypes: string;
  maxSize?: string;
  userId: string;
  folder: 'kyc' | 'profile' | 'documents';
  onUploadSuccess: (result: UploadResult) => void;
  onUploadError: (error: string) => void;
  allowCamera?: boolean;
  aspectRatio?: number;
  isRequired?: boolean;
}

export default function FileUploadCard({
  title,
  description,
  icon,
  acceptedTypes,
  maxSize = "10MB",
  userId,
  folder,
  onUploadSuccess,
  onUploadError,
  allowCamera = false,
  aspectRatio = 1,
  isRequired = false
}: FileUploadCardProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(null);
  const [uploadedFile, setUploadedFile] = useState<UploadResult | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback(async (file: File) => {
    if (!validateDocumentFile(file)) {
      onUploadError('Invalid file type. Please select a JPEG, PNG, WebP, or PDF file.');
      return;
    }

    setIsUploading(true);
    setUploadProgress({ bytesTransferred: 0, totalBytes: file.size, percent: 0 });

    try {
      const result = await uploadFile(
        file,
        userId,
        folder,
        undefined,
        (progress) => {
          setUploadProgress(progress);
        }
      );

      setUploadedFile(result);
      onUploadSuccess(result);
      setUploadProgress(null);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Upload failed';
      onUploadError(errorMessage);
      setUploadProgress(null);
    } finally {
      setIsUploading(false);
    }
  }, [userId, folder, onUploadSuccess, onUploadError]);

  const handleFileInputChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  }, [handleFileSelect]);

  const handleDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);

    const files = event.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  }, []);

  const handleClick = useCallback(() => {
    if (isUploading || uploadedFile) return;
    fileInputRef.current?.click();
  }, [isUploading, uploadedFile]);

  const handleCameraCapture = useCallback(async (imageData: string) => {
    try {
      // Convert base64 to File object
      const response = await fetch(imageData);
      const blob = await response.blob();
      const file = new File([blob], `selfie_${Date.now()}.jpg`, { type: 'image/jpeg' });
      
      handleFileSelect(file);
    } catch {
      onUploadError('Failed to process camera image');
    }
  }, [handleFileSelect, onUploadError]);

  const renderContent = () => {
    if (uploadedFile) {
      return (
        <div className="text-center">
          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <p className="font-medium text-green-700 mb-1">Upload Complete!</p>
          <p className="text-sm text-gray-600">{uploadedFile.fileName}</p>
          <p className="text-xs text-gray-500">{formatFileSize(uploadedFile.fileSize)}</p>
        </div>
      );
    }

    if (isUploading && uploadProgress) {
      return (
        <div className="text-center">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
          <p className="font-medium text-blue-700 mb-2">Uploading...</p>
          <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress.percent}%` }}
            ></div>
          </div>
          <p className="text-xs text-gray-600">{Math.round(uploadProgress.percent)}% complete</p>
        </div>
      );
    }

    return (
      <div className="text-center">
        <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3 ${
          isDragging ? 'bg-emerald-100' : 'bg-gray-100'
        }`}>
          {icon}
        </div>
        <h3 className="font-medium text-gray-900 mb-1">{title}</h3>
        <p className="text-sm text-gray-600 mb-3">{description}</p>
        
        {allowCamera && (
          <div className="flex gap-2 justify-center mb-3">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleClick();
              }}
              className="px-3 py-1.5 text-xs bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-1"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4a4 4 0 118 0v12a4 4 0 11-8 0z" />
              </svg>
              Upload
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowCamera(true);
              }}
              className="px-3 py-1.5 text-xs bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 transition-colors flex items-center gap-1"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Camera
            </button>
          </div>
        )}
        
        <p className="text-xs text-gray-500">
          {acceptedTypes} • Max {maxSize}
          {isRequired && <span className="text-red-500 ml-1">*</span>}
        </p>
      </div>
    );
  };

  return (
    <>
      <motion.div
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={`relative border-2 border-dashed rounded-xl p-6 cursor-pointer transition-all duration-200 ${
          isDragging 
            ? 'border-emerald-500 bg-emerald-50' 
            : uploadedFile 
            ? 'border-green-500 bg-green-50'
            : isUploading
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-200 bg-white hover:border-emerald-300 hover:bg-emerald-5'
        }`}
        onClick={handleClick}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
      >
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileInputChange}
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
        />
        
        {renderContent()}
      </motion.div>

      <CameraCapture
        isOpen={showCamera}
        onClose={() => setShowCamera(false)}
        onCapture={handleCameraCapture}
        title="Take Your Selfie"
        aspectRatio={aspectRatio}
      />
    </>
  );
}