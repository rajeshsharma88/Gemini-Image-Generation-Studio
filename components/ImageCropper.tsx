import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ImageFile } from '../types';
import { CheckIcon, XIcon } from './Icon';

interface ImageCropperProps {
  imageFile: ImageFile;
  onCropComplete: (file: ImageFile) => void;
  onCancel: () => void;
}

const ImageCropper: React.FC<ImageCropperProps> = ({ imageFile, onCropComplete, onCancel }) => {
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [crop, setCrop] = useState({ x: 10, y: 10, width: 100, height: 100 });
  const [dragInfo, setDragInfo] = useState({ active: false, type: '', startX: 0, startY: 0 });

  const getCroppedImg = async (): Promise<ImageFile> => {
    const image = imageRef.current;
    if (!image) throw new Error('Image not found');

    const canvas = document.createElement('canvas');
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    
    canvas.width = crop.width * scaleX;
    canvas.height = crop.height * scaleY;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context not found');

    ctx.drawImage(
      image,
      crop.x * scaleX,
      crop.y * scaleY,
      crop.width * scaleX,
      crop.height * scaleY,
      0,
      0,
      canvas.width,
      canvas.height
    );

    const base64Url = canvas.toDataURL(imageFile.mimeType);
    const base64 = base64Url.split(',')[1];
    
    return {
        base64,
        mimeType: imageFile.mimeType,
        name: `cropped_${imageFile.name}`
    }
  };

  const handleCropConfirm = async () => {
    try {
        const croppedImageFile = await getCroppedImg();
        onCropComplete(croppedImageFile);
    } catch(err) {
        console.error("Failed to crop image", err);
        onCancel(); // Close cropper on error
    }
  };

  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>, type: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragInfo({ active: true, type, startX: e.clientX, startY: e.clientY });
  };
  
  const onMouseMove = useCallback((e: MouseEvent) => {
    if (!dragInfo.active || !containerRef.current) return;
    
    const dx = e.clientX - dragInfo.startX;
    const dy = e.clientY - dragInfo.startY;

    setCrop(prevCrop => {
        let { x, y, width, height } = prevCrop;

        if (dragInfo.type.includes('right')) width += dx;
        if (dragInfo.type.includes('left')) {
            x += dx;
            width -= dx;
        }
        if (dragInfo.type.includes('bottom')) height += dy;
        if (dragInfo.type.includes('top')) {
            y += dy;
            height -= dy;
        }
        if (dragInfo.type === 'move') {
            x += dx;
            y += dy;
        }

        const rect = containerRef.current!.getBoundingClientRect();
        x = Math.max(0, x);
        y = Math.max(0, y);
        width = Math.min(rect.width - x, width);
        height = Math.min(rect.height - y, height);
        
        return { x, y, width: Math.max(10, width), height: Math.max(10, height) };
    });

    setDragInfo(prev => ({ ...prev, startX: e.clientX, startY: e.clientY }));

  }, [dragInfo]);

  const onMouseUp = useCallback(() => {
    setDragInfo({ active: false, type: '', startX: 0, startY: 0 });
  }, []);

  useEffect(() => {
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);

    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
  }, [onMouseMove, onMouseUp]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 p-4 rounded-lg shadow-xl max-w-4xl w-full">
        <h3 className="text-xl font-bold mb-4">Crop Image</h3>
        <div ref={containerRef} className="relative select-none max-h-[70vh]">
          <img
            ref={imageRef}
            src={`data:${imageFile.mimeType};base64,${imageFile.base64}`}
            alt="Crop target"
            className="max-w-full max-h-full object-contain"
          />
          <div
            className="absolute border-2 border-dashed border-white cursor-move"
            style={{
              transform: `translate3d(${crop.x}px, ${crop.y}px, 0)`,
              width: crop.width,
              height: crop.height,
            }}
            onMouseDown={(e) => onMouseDown(e, 'move')}
          >
            <div className="absolute -top-1 -left-1 w-3 h-3 bg-white cursor-nwse-resize" onMouseDown={(e) => onMouseDown(e, 'top-left')}></div>
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-white cursor-nesw-resize" onMouseDown={(e) => onMouseDown(e, 'top-right')}></div>
            <div className="absolute -bottom-1 -left-1 w-3 h-3 bg-white cursor-nesw-resize" onMouseDown={(e) => onMouseDown(e, 'bottom-left')}></div>
            <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-white cursor-nwse-resize" onMouseDown={(e) => onMouseDown(e, 'bottom-right')}></div>
          </div>
        </div>
        <div className="flex justify-end gap-4 mt-4">
            <button onClick={onCancel} className="flex items-center gap-2 px-4 py-2 bg-gray-600 hover:bg-gray-700 rounded-md transition-colors">
                <XIcon className="w-5 h-5"/>
                Cancel
            </button>
            <button onClick={handleCropConfirm} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors">
                <CheckIcon className="w-5 h-5"/>
                Confirm Crop
            </button>
        </div>
      </div>
    </div>
  );
};

export default ImageCropper;
