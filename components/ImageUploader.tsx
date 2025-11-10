
import React, { useState, useRef } from 'react';
import type { ImageFile } from '../types';
import { ImageIcon } from './Icon';

interface ImageUploaderProps {
  onImageUpload: (imageFile: ImageFile | null) => void;
  label: string;
}

const fileToBase64 = (file: File): Promise<{ base64: string, mimeType: string }> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const result = reader.result as string;
            const base64 = result.split(',')[1];
            resolve({ base64, mimeType: file.type });
        };
        reader.onerror = (error) => reject(error);
    });
};


const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageUpload, label }) => {
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        const { base64, mimeType } = await fileToBase64(file);
        onImageUpload({ base64, mimeType, name: file.name });
        setPreview(URL.createObjectURL(file));
        setFileName(file.name);
      } catch (error) {
        console.error("Error converting file to base64:", error);
        onImageUpload(null);
        setPreview(null);
        setFileName('');
      }
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
  };

  const handleDrop = async (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file) {
        try {
            const { base64, mimeType } = await fileToBase64(file);
            onImageUpload({ base64, mimeType, name: file.name });
            setPreview(URL.createObjectURL(file));
            setFileName(file.name);
        } catch (error) {
            console.error("Error converting file to base64:", error);
            onImageUpload(null);
            setPreview(null);
            setFileName('');
        }
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  }

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-gray-300 mb-2">{label}</label>
      <label 
        className="flex justify-center items-center w-full h-48 px-4 transition bg-gray-800 border-2 border-gray-600 border-dashed rounded-md appearance-none cursor-pointer hover:border-indigo-500 focus:outline-none"
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={triggerFileSelect}
      >
        {preview ? (
            <div className="relative w-full h-full">
                <img src={preview} alt="Image preview" className="object-contain w-full h-full rounded-md" />
                <div className="absolute bottom-0 left-0 right-0 p-1 bg-black bg-opacity-50 text-white text-xs text-center truncate">{fileName}</div>
            </div>
        ) : (
          <span className="flex items-center space-x-2">
            <ImageIcon className="w-8 h-8 text-gray-500"/>
            <span className="font-medium text-gray-500">
              Drop an image, or <span className="text-indigo-400">browse</span>
            </span>
          </span>
        )}
      </label>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/png, image/jpeg, image/webp"
      />
    </div>
  );
};

export default ImageUploader;
