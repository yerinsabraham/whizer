'use client';

import React, { useRef, useState, useCallback, useEffect } from 'react';
import { Camera } from 'react-camera-pro';
import { motion, AnimatePresence } from 'framer-motion';

interface CameraCaptureProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (imageData: string) => void;
  title?: string;
  aspectRatio?: number;
}

export default function CameraCapture({ 
  isOpen, 
  onClose, 
  onCapture, 
  title = "Take a Photo",
  aspectRatio = 1 
}: CameraCaptureProps) {
  const camera = useRef<{ takePhoto: () => string | null } | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);

  // Set camera ready after a short delay to allow camera initialization
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        setIsCameraReady(true);
      }, 2000);
      return () => clearTimeout(timer);
    } else {
      setIsCameraReady(false);
    }
  }, [isOpen]);

  const handleCapture = useCallback(async () => {
    if (!camera.current) return;

    setIsCapturing(true);
    try {
      const image = camera.current.takePhoto();
      if (image) {
        onCapture(image);
        onClose();
      }
    } catch (error) {
      console.error('Failed to capture photo:', error);
    } finally {
      setIsCapturing(false);
    }
  }, [onCapture, onClose]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black bg-opacity-90 flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl"
        >
          {/* Header */}
          <div className="px-6 py-4 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-lg">{title}</h3>
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors"
              >
                ×
              </button>
            </div>
          </div>

          {/* Camera View */}
          <div className="p-6">
            <div className="relative rounded-xl overflow-hidden bg-gray-900 mb-6">
              <Camera
                ref={camera}
                aspectRatio={aspectRatio}
                numberOfCamerasCallback={(numberOfCameras) => {
                  console.log(`Number of cameras: ${numberOfCameras}`);
                  setIsCameraReady(true);
                }}
                errorMessages={{
                  noCameraAccessible: 'No camera device accessible. Please connect your camera or try in a different browser.',
                  permissionDenied: 'Camera access denied. Please allow camera access to take photos.',
                  switchCamera: 'It is not possible to switch camera. Please try another browser.',
                  canvas: 'Canvas is not supported.',
                }}
              />
              
              {/* Camera overlay */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="h-full w-full border-2 border-white/30 rounded-xl relative">
                  {/* Corner guides for selfie framing */}
                  <div className="absolute top-4 left-4 w-6 h-6 border-l-2 border-t-2 border-white/60 rounded-tl"></div>
                  <div className="absolute top-4 right-4 w-6 h-6 border-r-2 border-t-2 border-white/60 rounded-tr"></div>
                  <div className="absolute bottom-4 left-4 w-6 h-6 border-l-2 border-b-2 border-white/60 rounded-bl"></div>
                  <div className="absolute bottom-4 right-4 w-6 h-6 border-r-2 border-b-2 border-white/60 rounded-br"></div>
                </div>
              </div>

              {!isCameraReady && (
                <div className="absolute inset-0 bg-gray-900 flex items-center justify-center">
                  <div className="text-white text-center">
                    <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                    <p className="text-sm">Loading camera...</p>
                  </div>
                </div>
              )}
            </div>

            {/* Instructions */}
            <div className="text-center mb-6">
              <p className="text-gray-600 text-sm leading-relaxed">
                Position your face within the frame and ensure good lighting for the best photo quality.
              </p>
            </div>

            {/* Controls */}
            <div className="flex gap-4">
              <button
                onClick={onClose}
                className="flex-1 py-3 px-4 text-gray-700 font-medium rounded-xl border-2 border-gray-200 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              
              <button
                onClick={handleCapture}
                disabled={!isCameraReady || isCapturing}
                className="flex-1 py-3 px-4 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-medium rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:from-emerald-600 hover:to-emerald-700 transition-all shadow-lg hover:shadow-emerald-200/50 flex items-center justify-center gap-2"
              >
                {isCapturing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Capturing...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    Take Photo
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}