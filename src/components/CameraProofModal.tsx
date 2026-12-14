import React, { useEffect, useRef, useState } from 'react';
import { Tile } from '../types';
import { Camera, X, RotateCcw, Check, Upload, Sparkles } from 'lucide-react';
import { playClickSound } from '../utils/audio';

interface CameraProofModalProps {
  tile: Tile;
  isOpen: boolean;
  onClose: () => void;
  onSubmitProof: (imageBase64: string) => Promise<void>;
  isSubmitting: boolean;
}

export const CameraProofModal: React.FC<CameraProofModalProps> = ({
  tile,
  isOpen,
  onClose,
  onSubmitProof,
  isSubmitting,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [hasCamera, setHasCamera] = useState<boolean>(true);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  // Start in-app camera stream
  const startCamera = async (mode = facingMode) => {
    stopCamera();
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setHasCamera(false);
        setCameraError('In-app camera not supported in this browser. You can upload your original photo below.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setHasCamera(true);
    } catch (err: any) {
      console.warn('Camera access failed, falling back to file/mock upload:', err);
      setHasCamera(false);
      setCameraError(
        'Camera permission was not granted or no webcam was detected. You can upload your original chore photo directly.'
      );
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  useEffect(() => {
    if (isOpen && !capturedImage) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, capturedImage, facingMode]);

  if (!isOpen) return null;

  // Compress to max 1024px JPEG on client canvas
  const compressImage = (source: HTMLVideoElement | HTMLImageElement): string => {
    const canvas = document.createElement('canvas');
    let width = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
    let height = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;

    const maxDimension = 1024;
    if (width > maxDimension || height > maxDimension) {
      if (width > height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(source, 0, 0, width, height);
    }
    return canvas.toDataURL('image/jpeg', 0.82);
  };

  // Snapshot from live camera
  const capturePhoto = () => {
    playClickSound();
    if (videoRef.current) {
      const compressedBase64 = compressImage(videoRef.current);
      setCapturedImage(compressedBase64);
      stopCamera();
    }
  };

  // Handle uploaded original photo file
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const compressedBase64 = compressImage(img);
        setCapturedImage(compressedBase64);
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const retakePhoto = () => {
    playClickSound();
    setCapturedImage(null);
    startCamera();
  };

  const handleSubmit = async () => {
    if (!capturedImage) return;
    await onSubmitProof(capturedImage);
  };

  const toggleCameraFacing = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    startCamera(nextMode);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/90 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-amber-400 font-bold">
                TILE {tile.number} PROOF
              </span>
              <span className="text-xs text-slate-400 capitalize">· {tile.effort} Effort</span>
            </div>
            <h2 className="text-base font-bold text-slate-100">{tile.chore}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewfinder / Preview Area */}
        <div className="relative flex-1 bg-black flex items-center justify-center overflow-hidden min-h-[320px] max-h-[460px]">
          {capturedImage ? (
            <div className="relative w-full h-full flex items-center justify-center bg-black">
              <img
                src={capturedImage}
                alt="Chore proof snapshot"
                className="w-full h-full object-contain max-h-[440px]"
              />
              <div className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-sm px-3 py-1 rounded-lg text-xs font-mono text-emerald-400 flex items-center gap-1.5 border border-emerald-500/30">
                <Check className="w-3.5 h-3.5" />
                <span>Photo Captured</span>
              </div>
            </div>
          ) : hasCamera ? (
            <div className="relative w-full h-full flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover min-h-[320px]"
              />
              {/* Camera Framing Grid */}
              <div className="absolute inset-8 border border-white/25 rounded-2xl pointer-events-none flex flex-col justify-between p-3">
                <div className="flex justify-between text-[11px] font-mono text-white/60">
                  <span>FRAME CLEAN RESULT</span>
                  <span>AI VERIFY</span>
                </div>
                <div className="text-center text-xs font-mono text-white/70 bg-black/40 py-1 px-3 rounded-full self-center">
                  Show clear, finished "{tile.chore}"
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center space-y-4 max-w-sm">
              <div className="w-12 h-12 rounded-2xl bg-slate-800 text-amber-400 flex items-center justify-center mx-auto">
                <Camera className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-200">Upload Original Proof Photo</p>
                <p className="text-xs text-slate-400 mt-1">
                  {cameraError || 'Select or take a photo of your completed chore to submit for AI referee verdict.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 mx-auto cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Select Photo File</span>
              </button>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleFileUpload}
          />
        </div>

        {/* Controls Strip */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 space-y-3 shrink-0">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span className="font-mono text-[11px] text-slate-400">
              In-app capture with Gemini AI verification
            </span>

            {!capturedImage && hasCamera && (
              <button
                type="button"
                onClick={toggleCameraFacing}
                className="text-[11px] text-slate-300 hover:text-white transition-colors font-mono cursor-pointer"
              >
                Flip Camera
              </button>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            {capturedImage ? (
              <>
                <button
                  type="button"
                  onClick={retakePhoto}
                  disabled={isSubmitting}
                  className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retake</span>
                </button>

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 text-xs font-extrabold transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Sparkles className="w-4 h-4 animate-spin" />
                      <span>AI Referee Evaluating...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Submit to AI Referee</span>
                    </>
                  )}
                </button>
              </>
            ) : (
              <>
                {hasCamera && (
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="flex-1 py-3.5 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-950 text-xs font-extrabold transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Capture Snapshot</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="py-3 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  title="Upload original photo file"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload File</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
