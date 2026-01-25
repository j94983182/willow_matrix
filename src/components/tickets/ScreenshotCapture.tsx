'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Move } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ScreenshotCaptureProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (file: File) => void;
}

interface SelectionBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function ScreenshotCapture({ isOpen, onClose, onCapture }: ScreenshotCaptureProps) {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [isReady, setIsReady] = useState(false);
  const [selection, setSelection] = useState<SelectionBox>({ x: 100, y: 100, width: 400, height: 300 });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [initialSelection, setInitialSelection] = useState<SelectionBox>({ x: 0, y: 0, width: 0, height: 0 });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  // Start screen capture when opened
  useEffect(() => {
    if (isOpen) {
      startCapture();
    } else {
      cleanup();
    }

    return () => {
      cleanup();
    };
  }, [isOpen]);

  const cleanup = () => {
    setCapturedImage(null);
    setIsReady(false);
  };

  const startCapture = async () => {
    try {
      // Request screen capture
      const mediaStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          displaySurface: 'monitor',
        },
        audio: false,
      });

      // Create a video element to capture a frame
      const video = document.createElement('video');
      video.srcObject = mediaStream;
      video.playsInline = true;
      video.muted = true;

      await video.play();

      // Wait a moment for the video to be ready
      await new Promise(resolve => setTimeout(resolve, 100));

      // Capture the frame to a canvas
      const captureCanvas = document.createElement('canvas');
      captureCanvas.width = video.videoWidth;
      captureCanvas.height = video.videoHeight;
      const ctx = captureCanvas.getContext('2d');

      if (ctx) {
        ctx.drawImage(video, 0, 0);

        // Convert to data URL
        const dataUrl = captureCanvas.toDataURL('image/png');
        setCapturedImage(dataUrl);
        setImageSize({ width: video.videoWidth, height: video.videoHeight });

        // Stop the stream immediately after capturing
        mediaStream.getTracks().forEach(track => track.stop());

        // Set ready after a moment
        setTimeout(() => {
          setIsReady(true);
          // Center the selection box
          if (containerRef.current) {
            const containerRect = containerRef.current.getBoundingClientRect();
            setSelection({
              x: (containerRect.width - 400) / 2,
              y: (containerRect.height - 300) / 2,
              width: 400,
              height: 300,
            });
          }
        }, 100);
      } else {
        mediaStream.getTracks().forEach(track => track.stop());
        onClose();
      }
    } catch (err: any) {
      // User cancelled the screen share dialog - this is expected behavior, not an error
      if (err?.name === 'NotAllowedError' || err?.name === 'AbortError') {
        // Silently close without logging an error
        onClose();
        return;
      }
      // Log actual errors
      console.error('Failed to start screen capture:', err);
      onClose();
    }
  };

  const handleCapture = useCallback(() => {
    if (!capturedImage || !canvasRef.current || !containerRef.current || !imageRef.current) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    const img = imageRef.current;

    // Calculate scale factor between displayed image and actual image dimensions
    const containerRect = container.getBoundingClientRect();
    const displayedWidth = img.clientWidth;
    const displayedHeight = img.clientHeight;

    // Calculate offset if image is centered (object-contain)
    const offsetX = (containerRect.width - displayedWidth) / 2;
    const offsetY = (containerRect.height - displayedHeight) / 2;

    // Adjust selection coordinates relative to the actual image
    const adjustedX = selection.x - offsetX;
    const adjustedY = selection.y - offsetY;

    // Calculate scale factor
    const scaleX = imageSize.width / displayedWidth;
    const scaleY = imageSize.height / displayedHeight;

    // Calculate the actual coordinates on the original image
    const actualX = Math.max(0, adjustedX * scaleX);
    const actualY = Math.max(0, adjustedY * scaleY);
    const actualWidth = Math.min(imageSize.width - actualX, selection.width * scaleX);
    const actualHeight = Math.min(imageSize.height - actualY, selection.height * scaleY);

    // Set canvas size to match selection
    canvas.width = actualWidth;
    canvas.height = actualHeight;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Draw the selected region from the image
      ctx.drawImage(
        img,
        actualX, actualY, actualWidth, actualHeight,
        0, 0, actualWidth, actualHeight
      );

      canvas.toBlob((blob) => {
        if (blob) {
          const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
          const file = new File([blob], `screenshot-${timestamp}.png`, { type: 'image/png' });
          onCapture(file);
          onClose();
        }
      }, 'image/png');
    }
  }, [capturedImage, imageSize, selection, onCapture, onClose]);

  const handleMouseDown = (e: React.MouseEvent, action: 'drag' | string) => {
    e.preventDefault();
    e.stopPropagation();

    if (action === 'drag') {
      setIsDragging(true);
    } else {
      setIsResizing(action);
    }

    setDragStart({ x: e.clientX, y: e.clientY });
    setInitialSelection({ ...selection });
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!containerRef.current) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const deltaX = e.clientX - dragStart.x;
    const deltaY = e.clientY - dragStart.y;

    if (isDragging) {
      const newX = Math.max(0, Math.min(containerRect.width - initialSelection.width, initialSelection.x + deltaX));
      const newY = Math.max(0, Math.min(containerRect.height - initialSelection.height, initialSelection.y + deltaY));

      setSelection(prev => ({
        ...prev,
        x: newX,
        y: newY,
      }));
    } else if (isResizing) {
      const minSize = 50;
      let newSelection = { ...initialSelection };

      switch (isResizing) {
        case 'se':
          newSelection.width = Math.max(minSize, Math.min(containerRect.width - initialSelection.x, initialSelection.width + deltaX));
          newSelection.height = Math.max(minSize, Math.min(containerRect.height - initialSelection.y, initialSelection.height + deltaY));
          break;
        case 'sw':
          const newWidthSW = Math.max(minSize, initialSelection.width - deltaX);
          const maxLeftSW = initialSelection.x + initialSelection.width - minSize;
          newSelection.x = Math.max(0, Math.min(maxLeftSW, initialSelection.x + deltaX));
          newSelection.width = initialSelection.x + initialSelection.width - newSelection.x;
          newSelection.height = Math.max(minSize, Math.min(containerRect.height - initialSelection.y, initialSelection.height + deltaY));
          break;
        case 'ne':
          newSelection.width = Math.max(minSize, Math.min(containerRect.width - initialSelection.x, initialSelection.width + deltaX));
          const newHeightNE = Math.max(minSize, initialSelection.height - deltaY);
          const maxTopNE = initialSelection.y + initialSelection.height - minSize;
          newSelection.y = Math.max(0, Math.min(maxTopNE, initialSelection.y + deltaY));
          newSelection.height = initialSelection.y + initialSelection.height - newSelection.y;
          break;
        case 'nw':
          const newWidthNW = Math.max(minSize, initialSelection.width - deltaX);
          const maxLeftNW = initialSelection.x + initialSelection.width - minSize;
          newSelection.x = Math.max(0, Math.min(maxLeftNW, initialSelection.x + deltaX));
          newSelection.width = initialSelection.x + initialSelection.width - newSelection.x;
          const newHeightNW = Math.max(minSize, initialSelection.height - deltaY);
          const maxTopNW = initialSelection.y + initialSelection.height - minSize;
          newSelection.y = Math.max(0, Math.min(maxTopNW, initialSelection.y + deltaY));
          newSelection.height = initialSelection.y + initialSelection.height - newSelection.y;
          break;
        case 'n':
          const newHeightN = Math.max(minSize, initialSelection.height - deltaY);
          const maxTopN = initialSelection.y + initialSelection.height - minSize;
          newSelection.y = Math.max(0, Math.min(maxTopN, initialSelection.y + deltaY));
          newSelection.height = initialSelection.y + initialSelection.height - newSelection.y;
          break;
        case 's':
          newSelection.height = Math.max(minSize, Math.min(containerRect.height - initialSelection.y, initialSelection.height + deltaY));
          break;
        case 'e':
          newSelection.width = Math.max(minSize, Math.min(containerRect.width - initialSelection.x, initialSelection.width + deltaX));
          break;
        case 'w':
          const newWidthW = Math.max(minSize, initialSelection.width - deltaX);
          const maxLeftW = initialSelection.x + initialSelection.width - minSize;
          newSelection.x = Math.max(0, Math.min(maxLeftW, initialSelection.x + deltaX));
          newSelection.width = initialSelection.x + initialSelection.width - newSelection.x;
          break;
      }

      setSelection(newSelection);
    }
  }, [isDragging, isResizing, dragStart, initialSelection]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    setIsResizing(null);
  }, []);

  useEffect(() => {
    if (isDragging || isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, isResizing, handleMouseMove, handleMouseUp]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter') {
        handleCapture();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, handleCapture]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-sm flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-black/50 border-b border-white/10">
          <div className="flex items-center gap-3">
            <span className="text-white font-medium">Screenshot Capture</span>
            <span className="text-white/50 text-sm ml-4">
              Drag to move • Resize from corners or edges
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleCapture}
              disabled={!isReady}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-500/50 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-colors"
            >
              Capture
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white/70 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Image container */}
        <div
          ref={containerRef}
          className="flex-1 relative overflow-hidden"
        >
          {capturedImage && (
            <img
              ref={imageRef}
              src={capturedImage}
              alt="Screen capture"
              className="w-full h-full object-contain"
            />
          )}

          {/* Dark overlay outside selection */}
          {isReady && (
            <>
              {/* Top overlay */}
              <div
                className="absolute top-0 left-0 right-0 bg-black/60 pointer-events-none"
                style={{ height: selection.y }}
              />
              {/* Bottom overlay */}
              <div
                className="absolute bottom-0 left-0 right-0 bg-black/60 pointer-events-none"
                style={{ top: selection.y + selection.height }}
              />
              {/* Left overlay */}
              <div
                className="absolute bg-black/60 pointer-events-none"
                style={{
                  top: selection.y,
                  left: 0,
                  width: selection.x,
                  height: selection.height
                }}
              />
              {/* Right overlay */}
              <div
                className="absolute bg-black/60 pointer-events-none"
                style={{
                  top: selection.y,
                  right: 0,
                  left: selection.x + selection.width,
                  height: selection.height
                }}
              />

              {/* Selection box */}
              <div
                className={cn(
                  "absolute border-2 border-emerald-400 bg-transparent",
                  isDragging && "cursor-grabbing"
                )}
                style={{
                  left: selection.x,
                  top: selection.y,
                  width: selection.width,
                  height: selection.height,
                }}
              >
                {/* Drag handle - center */}
                <div
                  className="absolute inset-0 cursor-grab active:cursor-grabbing"
                  onMouseDown={(e) => handleMouseDown(e, 'drag')}
                />

                {/* Move icon indicator */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
                  <div className="p-2 rounded-full bg-black/50 backdrop-blur-sm">
                    <Move className="h-5 w-5 text-white/70" />
                  </div>
                </div>

                {/* Resize handles - corners */}
                <div
                  className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-emerald-400 rounded-full cursor-nw-resize hover:scale-125 transition-transform"
                  onMouseDown={(e) => handleMouseDown(e, 'nw')}
                />
                <div
                  className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-emerald-400 rounded-full cursor-ne-resize hover:scale-125 transition-transform"
                  onMouseDown={(e) => handleMouseDown(e, 'ne')}
                />
                <div
                  className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-emerald-400 rounded-full cursor-sw-resize hover:scale-125 transition-transform"
                  onMouseDown={(e) => handleMouseDown(e, 'sw')}
                />
                <div
                  className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-emerald-400 rounded-full cursor-se-resize hover:scale-125 transition-transform"
                  onMouseDown={(e) => handleMouseDown(e, 'se')}
                />

                {/* Resize handles - edges */}
                <div
                  className="absolute -top-1 left-1/2 -translate-x-1/2 w-8 h-2 bg-emerald-400/80 rounded-full cursor-n-resize hover:bg-emerald-400 transition-colors"
                  onMouseDown={(e) => handleMouseDown(e, 'n')}
                />
                <div
                  className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-8 h-2 bg-emerald-400/80 rounded-full cursor-s-resize hover:bg-emerald-400 transition-colors"
                  onMouseDown={(e) => handleMouseDown(e, 's')}
                />
                <div
                  className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-8 bg-emerald-400/80 rounded-full cursor-w-resize hover:bg-emerald-400 transition-colors"
                  onMouseDown={(e) => handleMouseDown(e, 'w')}
                />
                <div
                  className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-8 bg-emerald-400/80 rounded-full cursor-e-resize hover:bg-emerald-400 transition-colors"
                  onMouseDown={(e) => handleMouseDown(e, 'e')}
                />

                {/* Action buttons */}
                <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 flex items-center gap-3">
                  <button
                    onClick={onClose}
                    className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 hover:border-red-500/30 text-sm font-medium rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCapture}
                    className="px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 hover:border-emerald-500/30 text-sm font-semibold rounded-lg transition-colors"
                  >
                    Capture
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Loading state */}
          {!isReady && !capturedImage && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                <span className="text-white/60 text-sm">Select a screen to capture...</span>
              </div>
            </div>
          )}
        </div>

        {/* Hidden canvas for capture */}
        <canvas ref={canvasRef} className="hidden" />
      </motion.div>
    </AnimatePresence>
  );
}
