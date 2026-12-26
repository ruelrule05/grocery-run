"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, ImageIcon, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type ReceiptScannerProps = {
  onImageReady: (blob: Blob) => void;
  disabled?: boolean;
};

export function ReceiptScanner({ onImageReady, disabled }: ReceiptScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraOpen(true);
    } catch {
      setCameraError(
        "Camera access was denied or is unavailable. You can choose a photo from your library instead.",
      );
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    const width = video.videoWidth;
    const height = video.videoHeight;
    if (!width || !height) {
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }
    context.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          stopCamera();
          onImageReady(blob);
        }
      },
      "image/jpeg",
      0.92,
    );
  };

  const onFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) {
      onImageReady(file);
    }
  };

  return (
    <div className="space-y-4">
      {cameraOpen ? (
        <div className="space-y-3">
          <div className="relative overflow-hidden rounded-xl border border-border bg-muted">
            <video
              ref={videoRef}
              className="aspect-[3/4] w-full object-cover"
              playsInline
              muted
            />
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              className="min-h-11 flex-1"
              onClick={capturePhoto}
              disabled={disabled}
            >
              <Camera data-icon="inline-start" />
              Capture receipt
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={stopCamera}
              disabled={disabled}
              aria-label="Close camera"
            >
              <X />
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Button
            type="button"
            className="min-h-11 w-full justify-start"
            onClick={() => void startCamera()}
            disabled={disabled}
          >
            <Camera data-icon="inline-start" />
            Scan with camera
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 w-full justify-start"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled}
          >
            <ImageIcon data-icon="inline-start" />
            Choose a photo
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={onFileChange}
          />
        </div>
      )}

      {cameraError ? (
        <p className="text-sm text-muted-foreground leading-relaxed" role="status">
          {cameraError}
        </p>
      ) : null}

      {disabled ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />
          Reading receipt on this device…
        </p>
      ) : (
        <p className="text-sm text-muted-foreground leading-relaxed">
          Text is read on your phone or computer. The receipt image is not uploaded to a
          server.
        </p>
      )}
    </div>
  );
}