import React, { useState } from 'react';
import { AppTab, ImageFile, ImageData } from './types';
import TabButton from './components/TabButton';
import ImageUploader from './components/ImageUploader';
import ImageCropper from './components/ImageCropper';
import { 
    generateImageFromText, 
    editImageWithPrompt, 
    composeImages, 
    getAnswerForImage 
} from './services/geminiService';
import { DownloadIcon, CropIcon } from './components/Icon';

const App: React.FC = () => {
    const [activeTab, setActiveTab] = useState<AppTab>(AppTab.TEXT_TO_IMAGE);
    const [prompt, setPrompt] = useState('');
    const [image1, setImage1] = useState<ImageFile | null>(null);
    const [image2, setImage2] = useState<ImageFile | null>(null);
    const [generatedImages, setGeneratedImages] = useState<ImageData[]>([]);
    const [generatedText, setGeneratedText] = useState<string>('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [cropTarget, setCropTarget] = useState<{ image: ImageFile; onConfirm: (newImage: ImageFile) => void; } | null>(null);


    const [aspectRatio, setAspectRatio] = useState('1:1');
    const [numberOfImages, setNumberOfImages] = useState(1);

    const handleTabClick = (tab: AppTab) => {
        setActiveTab(tab);
        setPrompt('');
        setImage1(null);
        setImage2(null);
        setGeneratedImages([]);
        setGeneratedText('');
        setError(null);
        setIsLoading(false);
    };

    const handleSubmit = async () => {
        setIsLoading(true);
        setError(null);
        setGeneratedImages([]);
        setGeneratedText('');

        try {
            switch (activeTab) {
                case AppTab.TEXT_TO_IMAGE:
                    if (!prompt.trim()) {
                        setError('Please enter a prompt.');
                        setIsLoading(false);
                        return;
                    }
                    const urls = await generateImageFromText(prompt, aspectRatio, numberOfImages);
                    setGeneratedImages(urls.map(url => ({ url, alt: prompt })));
                    break;
                case AppTab.IMAGE_EDITING:
                case AppTab.REFINEMENT:
                    if (!image1) {
                        setError('Please upload an image to edit.');
                        setIsLoading(false);
                        return;
                    }
                    if (!prompt.trim()) {
                        setError('Please enter a prompt to describe the edit.');
                        setIsLoading(false);
                        return;
                    }
                    const editedUrl = await editImageWithPrompt(prompt, image1);
                    setGeneratedImages([{ url: editedUrl, alt: prompt }]);
                    break;
                case AppTab.COMPOSITION:
                case AppTab.PRODUCT_MOCKUPS:
                    const imagesToCompose = [image1, image2].filter((img): img is ImageFile => img !== null);
                    if (imagesToCompose.length < 1) {
                        setError('Please upload at least one image to compose.');
                        setIsLoading(false);
                        return;
                    }
                     if (!prompt.trim()) {
                        setError('Please enter a prompt to describe the composition.');
                        setIsLoading(false);
                        return;
                    }
                    const composedUrl = await composeImages(prompt, imagesToCompose);
                    setGeneratedImages([{ url: composedUrl, alt: prompt }]);
                    break;
                case AppTab.VISUAL_QNA:
                    if (!image1) {
                        setError('Please upload an image to ask a question about.');
                        setIsLoading(false);
                        return;
                    }
                    if (!prompt.trim()) {
                        setError('Please enter a question.');
                        setIsLoading(false);
                        return;
                    }
                    const answer = await getAnswerForImage(prompt, image1);
                    setGeneratedText(answer);
                    break;
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const renderContent = () => {
        const commonPrompt = (
            <div className="mb-4">
                <label htmlFor="prompt" className="block text-sm font-medium text-gray-300 mb-2">
                    {activeTab === AppTab.VISUAL_QNA ? "Question" : "Prompt"}
                </label>
                <textarea
                    id="prompt"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={
                        activeTab === AppTab.VISUAL_QNA ? "e.g., What color is the car?" :
                        activeTab === AppTab.IMAGE_EDITING || activeTab === AppTab.REFINEMENT ? "e.g., Change the background to a beach" :
                        activeTab === AppTab.COMPOSITION || activeTab === AppTab.PRODUCT_MOCKUPS ? "e.g., Place the product on a wooden table" :
                        "e.g., A photo of an astronaut riding a horse on Mars"
                    }
                    className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                    rows={3}
                />
            </div>
        );

        const submitButton = (
            <button
                onClick={handleSubmit}
                disabled={isLoading}
                className="w-full sm:w-auto mt-4 px-6 py-3 bg-indigo-600 text-white font-semibold rounded-md hover:bg-indigo-700 disabled:bg-indigo-900 disabled:cursor-not-allowed transition-colors"
            >
                {isLoading ? 'Working on it...' : (activeTab === AppTab.VISUAL_QNA ? 'Get Answer' : 'Generate')}
            </button>
        );

        const imageUploaderWithCrop = (image: ImageFile | null, onUpload: (file: ImageFile | null) => void, onConfirmCrop: (file: ImageFile) => void, label: string) => (
            <div>
                <ImageUploader onImageUpload={onUpload} label={label} />
                {image && (
                    <button 
                        onClick={() => setCropTarget({ image, onConfirm: onConfirmCrop })}
                        className="mt-2 w-full flex items-center justify-center gap-2 px-4 py-2 text-sm bg-gray-600 hover:bg-gray-500 rounded-md transition-colors"
                    >
                        <CropIcon className="w-4 h-4" />
                        Crop Image
                    </button>
                )}
            </div>
        );


        switch (activeTab) {
            case AppTab.TEXT_TO_IMAGE:
                return (
                    <div>
                        <h2 className="text-2xl font-bold mb-4">Text-to-Image Generation</h2>
                        <p className="text-gray-400 mb-6">Enter a detailed prompt to create an image from scratch.</p>
                        {commonPrompt}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="aspectRatio" className="block text-sm font-medium text-gray-300 mb-2">Aspect Ratio</label>
                                <select 
                                    id="aspectRatio" 
                                    value={aspectRatio}
                                    onChange={e => setAspectRatio(e.target.value)}
                                    className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md"
                                >
                                    <option value="1:1">Square (1:1)</option>
                                    <option value="4:3">Landscape (4:3)</option>
                                    <option value="3:4">Portrait (3:4)</option>
                                    <option value="16:9">Widescreen (16:9)</option>
                                    <option value="9:16">Tall (9:16)</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="numberOfImages" className="block text-sm font-medium text-gray-300 mb-2">Number of Images</label>
                                <input 
                                    id="numberOfImages"
                                    type="number"
                                    min="1"
                                    max="4"
                                    value={numberOfImages}
                                    onChange={e => setNumberOfImages(parseInt(e.target.value, 10))}
                                    className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md"
                                />
                            </div>
                        </div>
                        {submitButton}
                    </div>
                );
            
            case AppTab.IMAGE_EDITING:
            case AppTab.REFINEMENT:
                return (
                    <div>
                        <h2 className="text-2xl font-bold mb-4">{activeTab}</h2>
                        <p className="text-gray-400 mb-6">Upload an image and provide a prompt to modify it.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                            {imageUploaderWithCrop(image1, setImage1, setImage1, "Base Image")}
                            <div className="w-full">
                                {commonPrompt}
                            </div>
                        </div>
                        {submitButton}
                    </div>
                );

            case AppTab.COMPOSITION:
            case AppTab.PRODUCT_MOCKUPS:
                return (
                    <div>
                        <h2 className="text-2xl font-bold mb-4">{activeTab}</h2>
                        <p className="text-gray-400 mb-6">Combine multiple images or place a product in a new scene.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                            {imageUploaderWithCrop(image1, setImage1, setImage1, "Image 1 / Product")}
                            {imageUploaderWithCrop(image2, setImage2, setImage2, "Image 2 / Background")}
                            <div className="w-full md:col-span-2 lg:col-span-1">
                                {commonPrompt}
                            </div>
                        </div>
                        {submitButton}
                    </div>
                );
            
            case AppTab.VISUAL_QNA:
                return (
                    <div>
                        <h2 className="text-2xl font-bold mb-4">Visual Q&A</h2>
                        <p className="text-gray-400 mb-6">Upload an image and ask a question about its content.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                             {imageUploaderWithCrop(image1, setImage1, setImage1, "Image for Analysis")}
                            <div className="w-full">
                                {commonPrompt}
                            </div>
                        </div>
                        {submitButton}
                    </div>
                );
            default:
                return null;
        }
    };
    
    return (
        <div className="bg-gray-900 min-h-screen text-white p-4 sm:p-6 lg:p-8 font-sans">
            {cropTarget && (
                <ImageCropper
                    imageFile={cropTarget.image}
                    onCropComplete={(newImageFile) => {
                        cropTarget.onConfirm(newImageFile);
                        setCropTarget(null);
                    }}
                    onCancel={() => setCropTarget(null)}
                />
            )}
            <div className="max-w-7xl mx-auto">
                <header className="text-center mb-8">
                    <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl md:text-6xl">
                        <span className="text-indigo-400">Gemini</span> Image Studio
                    </h1>
                    <p className="mt-3 max-w-md mx-auto text-base text-gray-400 sm:text-lg md:mt-5 md:text-xl md:max-w-3xl">
                        Create, edit, and explore with the power of generative AI.
                    </p>
                </header>
                
                <nav className="flex flex-wrap justify-center gap-2 mb-8">
                    {Object.values(AppTab).map(tab => (
                        <TabButton
                            key={tab}
                            label={tab}
                            isActive={activeTab === tab}
                            onClick={() => handleTabClick(tab)}
                        />
                    ))}
                </nav>

                <main className="bg-gray-800 p-6 rounded-lg shadow-xl">
                    {renderContent()}
                    
                    {isLoading && (
                        <div className="mt-6 flex justify-center items-center">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500"></div>
                            <p className="ml-4 text-lg">Generating...</p>
                        </div>
                    )}
                    
                    {error && (
                        <div className="mt-6 p-4 bg-red-900 border border-red-700 text-red-200 rounded-md">
                            <p className="font-bold">Error</p>
                            <p>{error}</p>
                        </div>
                    )}

                    {generatedImages.length > 0 && (
                        <div className="mt-6">
                            <h3 className="text-xl font-semibold mb-4">Result</h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                                {generatedImages.map((image, index) => (
                                    <div key={index} className="group relative">
                                        <img src={image.url} alt={image.alt} className="w-full h-auto object-cover rounded-lg shadow-lg" />
                                        <a
                                            href={image.url}
                                            download={`gemini-image-${index}.jpg`}
                                            className="absolute bottom-2 right-2 bg-black bg-opacity-50 p-2 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                            title="Download image"
                                        >
                                            <DownloadIcon className="w-5 h-5" />
                                        </a>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {generatedText && (
                         <div className="mt-6">
                            <h3 className="text-xl font-semibold mb-4">Answer</h3>
                            <div className="p-4 bg-gray-700 rounded-md whitespace-pre-wrap">
                                {generatedText}
                            </div>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
};

export default App;