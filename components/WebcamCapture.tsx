import React, { useRef, useEffect, useCallback, useState } from 'react';
import { CameraIcon } from './Icons';

interface WebcamCaptureProps {
  onCapture: (imageSrc: string) => void;
  isCameraReady: boolean;
  setCameraReady: (isReady: boolean) => void;
  isDisabled: boolean;
}

export const WebcamCapture: React.FC<WebcamCaptureProps> = ({ onCapture, isCameraReady, setCameraReady, isDisabled }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [statusMessage, setStatusMessage] = useState('Starting camera...');

  const setupCamera = useCallback(async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 720 }, height: { ideal: 960 }, facingMode: 'user' } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
             setCameraReady(true);
             setStatusMessage('Position your face inside the oval');
          };
        }
      } catch (err) {
        console.error("Error accessing camera: ", err);
        setStatusMessage('Could not access camera.');
        setCameraReady(false);
      }
    }
  }, [setCameraReady]);

  useEffect(() => {
    setupCamera();
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [setupCamera]);

  const handleCaptureClick = () => {
    if (!videoRef.current) return;

    const video = videoRef.current;
    
    // Define the crop area based on the oval's position (centered)
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    const expectedAspectRatio = 3 / 4;
    
    let cropWidth = videoWidth * 0.8; // Use 80% of the video width for the crop
    let cropHeight = cropWidth / expectedAspectRatio;
    
    if (cropHeight > videoHeight * 0.8) {
        cropHeight = videoHeight * 0.8;
        cropWidth = cropHeight * expectedAspectRatio;
    }

    const sx = (videoWidth - cropWidth) / 2;
    const sy = (videoHeight - cropHeight) / 2;
    
    const canvas = document.createElement('canvas');
    canvas.width = 384; // Standardize output width
    canvas.height = 512; // Standardize output height (3:4)

    const context = canvas.getContext('2d');
    if (context) {
      // Flip the canvas context horizontally to reverse the mirror effect
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
      
      // Draw the cropped and scaled portion of the video
      context.drawImage(video, sx, sy, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
      
      const dataUrl = canvas.toDataURL('image/jpeg');
      onCapture(dataUrl);
    }
  };

  return (
    <div className="flex flex-col items-center space-y-6">
      <div className="relative w-full max-w-md mx-auto aspect-[3/4] bg-gray-900 rounded-lg overflow-hidden ring-2 ring-gray-700">
        <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            muted
            className={`w-full h-full object-cover transition-opacity duration-500 ${isCameraReady ? 'opacity-100' : 'opacity-0'}`}
            style={{ transform: 'scaleX(-1)' }}
        />

        {/* Framing Mask Overlay */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <svg className="w-full h-full" viewBox="0 0 384 512" preserveAspectRatio="xMidYMid meet">
                <defs>
                    <mask id="oval-mask">
                        <rect width="100%" height="100%" fill="white" />
                        <ellipse cx="192" cy="256" rx="140" ry="185" fill="black" />
                    </mask>
                </defs>
                <rect 
                    width="100%" 
                    height="100%" 
                    fill="rgba(0,0,0,0.6)" 
                    mask="url(#oval-mask)"
                />
                <ellipse 
                    cx="192" 
                    cy="256" 
                    rx="140" 
                    ry="185" 
                    fill="none" 
                    stroke="rgba(255,255,255,0.7)" 
                    strokeWidth="2" 
                    strokeDasharray="10 5"
                />
            </svg>
        </div>

        {/* Status Message */}
        <div className="absolute bottom-4 left-4 right-4 text-center p-2 bg-black/70 rounded-md backdrop-blur-sm animate-fade-in">
            <p className="text-white text-base font-semibold">{statusMessage}</p>
        </div>
      </div>
       <div className="w-full max-w-md mx-auto">
            <button
                onClick={handleCaptureClick}
                disabled={!isCameraReady || isDisabled}
                className="w-full flex items-center justify-center px-6 py-4 border border-transparent text-lg font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 focus:ring-offset-gray-900 disabled:bg-indigo-800 disabled:opacity-70 disabled:cursor-not-allowed transition-all"
            >
                <CameraIcon className="w-6 h-6 mr-3" />
                Capture
            </button>
        </div>
    </div>
  );
};