import React, { useState } from 'react';
import { AppTab, ImageData, ImageFile } from './types';
import TabButton from './components/TabButton';
import ImageUploader from './components/ImageUploader';
import { DownloadIcon } from './components/Icon';
import * as geminiService from './services/geminiService';

const ImageDisplay: React.FC<{ images: ImageData[]; title: string; onDownload?: (url: string, alt: string) => void }> = ({ images, title, onDownload }) => {
    if (images.length === 0) return null;

    const handleDownload = (image: ImageData) => {
        if (onDownload) {
            onDownload(image.url, image.alt);
        } else {
            const link = document.createElement('a');
            link.href = image.url;
            link.download = `${image.alt.replace(/\s+/g, '_')}.jpeg`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    return (
        <div className="mt-8">
            <h2 className="text-xl font-semibold text-white mb-4">{title}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {images.map((image, index) => (
                    <div key={index} className="relative group bg-gray-800 rounded-lg overflow-hidden">
                        <img src={image.url} alt={image.alt} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-300 flex items-center justify-center">
                            <button
                                onClick={() => handleDownload(image)}
                                className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 p-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-500"
                                title="Download image"
                            >
                                <DownloadIcon className="w-6 h-6" />
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};


const TextToImageTab: React.FC = () => {
    const [prompt, setPrompt] = useState<string>('A majestic lion with a crown of stars, cinematic lighting');
    const [aspectRatio, setAspectRatio] = useState<string>('1:1');
    const [numberOfImages, setNumberOfImages] = useState<number>(1);
    const [generatedImages, setGeneratedImages] = useState<ImageData[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setGeneratedImages([]);
        try {
            const imageUrls = await geminiService.generateImageFromText(prompt, aspectRatio, numberOfImages);
            setGeneratedImages(imageUrls.map(url => ({ url, alt: prompt })));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <form onSubmit={handleSubmit} className="p-6 bg-gray-800 rounded-lg shadow-md space-y-4">
                <div>
                    <label htmlFor="prompt" className="block text-sm font-medium text-gray-300 mb-2">Prompt</label>
                    <textarea id="prompt" rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} className="w-full bg-gray-700 text-white rounded-md border-gray-600 focus:ring-indigo-500 focus:border-indigo-500" placeholder="e.g., A cute cat wearing a wizard hat"></textarea>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="aspectRatio" className="block text-sm font-medium text-gray-300 mb-2">Aspect Ratio</label>
                        <select id="aspectRatio" value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value)} className="w-full bg-gray-700 text-white rounded-md border-gray-600 focus:ring-indigo-500 focus:border-indigo-500">
                            <option value="1:1">1:1 (Square)</option>
                            <option value="16:9">16:9 (Landscape)</option>
                            <option value="9:16">9:16 (Portrait)</option>
                            <option value="4:3">4:3</option>
                            <option value="3:4">3:4</option>
                        </select>
                    </div>
                    <div>
                        <label htmlFor="numberOfImages" className="block text-sm font-medium text-gray-300 mb-2">Number of Images</label>
                        <input type="number" id="numberOfImages" value={numberOfImages} min="1" max="4" onChange={(e) => setNumberOfImages(parseInt(e.target.value, 10))} className="w-full bg-gray-700 text-white rounded-md border-gray-600 focus:ring-indigo-500 focus:border-indigo-500" />
                    </div>
                </div>
                <button type="submit" disabled={loading} className="w-full bg-indigo-600 text-white font-bold py-2 px-4 rounded-md hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed transition-colors">
                    {loading ? 'Generating...' : 'Generate Images'}
                </button>
            </form>
            {error && <div className="text-red-400 bg-red-900/50 p-3 rounded-md">{error}</div>}
            <ImageDisplay images={generatedImages} title="Generated Images" />
        </div>
    );
};

const ImageEditingTab: React.FC = () => {
    const [prompt, setPrompt] = useState<string>('Add a pair of sunglasses to the subject');
    const [inputImage, setInputImage] = useState<ImageFile | null>(null);
    const [editedImage, setEditedImage] = useState<ImageData | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputImage) {
            setError('Please upload an image to edit.');
            return;
        }
        setLoading(true);
        setError(null);
        setEditedImage(null);
        try {
            const imageUrl = await geminiService.editImageWithPrompt(prompt, inputImage);
            setEditedImage({ url: imageUrl, alt: prompt });
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <form onSubmit={handleSubmit} className="p-6 bg-gray-800 rounded-lg shadow-md space-y-4">
                <ImageUploader onImageUpload={setInputImage} label="Upload Image to Edit" />
                <div>
                    <label htmlFor="edit-prompt" className="block text-sm font-medium text-gray-300 mb-2">Editing Instruction</label>
                    <input type="text" id="edit-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} className="w-full bg-gray-700 text-white rounded-md border-gray-600 focus:ring-indigo-500 focus:border-indigo-500" placeholder="e.g., Make the background futuristic" />
                </div>
                <button type="submit" disabled={loading || !inputImage} className="w-full bg-indigo-600 text-white font-bold py-2 px-4 rounded-md hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed transition-colors">
                    {loading ? 'Editing...' : 'Edit Image'}
                </button>
            </form>
            {error && <div className="text-red-400 bg-red-900/50 p-3 rounded-md">{error}</div>}
            {editedImage && <ImageDisplay images={[editedImage]} title="Edited Image" />}
        </div>
    );
};

const ProductMockupsTab: React.FC = () => {
    const [prompt, setPrompt] = useState<string>('Place this product on a wooden table with a blurred background');
    const [inputImage, setInputImage] = useState<ImageFile | null>(null);
    const [generatedImage, setGeneratedImage] = useState<ImageData | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputImage) {
            setError('Please upload a product image.');
            return;
        }
        setLoading(true);
        setError(null);
        setGeneratedImage(null);
        try {
            const imageUrl = await geminiService.editImageWithPrompt(prompt, inputImage);
            setGeneratedImage({ url: imageUrl, alt: prompt });
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <form onSubmit={handleSubmit} className="p-6 bg-gray-800 rounded-lg shadow-md space-y-4">
                <ImageUploader onImageUpload={setInputImage} label="Upload Product Image" />
                <div>
                    <label htmlFor="mockup-prompt" className="block text-sm font-medium text-gray-300 mb-2">Mockup Scene Description</label>
                    <textarea id="mockup-prompt" rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} className="w-full bg-gray-700 text-white rounded-md border-gray-600 focus:ring-indigo-500 focus:border-indigo-500" placeholder="e.g., On a marble countertop next to a plant"></textarea>
                </div>
                <button type="submit" disabled={loading || !inputImage} className="w-full bg-indigo-600 text-white font-bold py-2 px-4 rounded-md hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed transition-colors">
                    {loading ? 'Generating Mockup...' : 'Generate Mockup'}
                </button>
            </form>
            {error && <div className="text-red-400 bg-red-900/50 p-3 rounded-md">{error}</div>}
            {generatedImage && <ImageDisplay images={[generatedImage]} title="Generated Mockup" />}
        </div>
    );
};

const CompositionTab: React.FC = () => {
    const [prompt, setPrompt] = useState<string>('Place the first object on the beach background');
    const [image1, setImage1] = useState<ImageFile | null>(null);
    const [image2, setImage2] = useState<ImageFile | null>(null);
    const [composedImage, setComposedImage] = useState<ImageData | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!image1 || !image2) {
            setError('Please upload two images to compose.');
            return;
        }
        setLoading(true);
        setError(null);
        setComposedImage(null);
        try {
            const imageUrl = await geminiService.composeImages(prompt, [image1, image2]);
            setComposedImage({ url: imageUrl, alt: prompt });
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <form onSubmit={handleSubmit} className="p-6 bg-gray-800 rounded-lg shadow-md space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ImageUploader onImageUpload={setImage1} label="Upload Image 1" />
                    <ImageUploader onImageUpload={setImage2} label="Upload Image 2" />
                </div>
                <div>
                    <label htmlFor="compose-prompt" className="block text-sm font-medium text-gray-300 mb-2">Composition Instruction</label>
                    <input type="text" id="compose-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} className="w-full bg-gray-700 text-white rounded-md border-gray-600 focus:ring-indigo-500 focus:border-indigo-500" placeholder="e.g., Combine these two images" />
                </div>
                <button type="submit" disabled={loading || !image1 || !image2} className="w-full bg-indigo-600 text-white font-bold py-2 px-4 rounded-md hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed transition-colors">
                    {loading ? 'Composing...' : 'Compose Images'}
                </button>
            </form>
            {error && <div className="text-red-400 bg-red-900/50 p-3 rounded-md">{error}</div>}
            {composedImage && <ImageDisplay images={[composedImage]} title="Composed Image" />}
        </div>
    );
};

const VisualQNATab: React.FC = () => {
    const [prompt, setPrompt] = useState<string>('What is in this image?');
    const [image, setImage] = useState<ImageFile | null>(null);
    const [answer, setAnswer] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!image) {
            setError('Please upload an image to ask a question about.');
            return;
        }
        setLoading(true);
        setError(null);
        setAnswer('');
        try {
            const result = await geminiService.getAnswerForImage(prompt, image);
            setAnswer(result);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unknown error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <form onSubmit={handleSubmit} className="p-6 bg-gray-800 rounded-lg shadow-md space-y-4">
                <ImageUploader onImageUpload={setImage} label="Upload Image" />
                <div>
                    <label htmlFor="qna-prompt" className="block text-sm font-medium text-gray-300 mb-2">Question</label>
                    <input type="text" id="qna-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} className="w-full bg-gray-700 text-white rounded-md border-gray-600 focus:ring-indigo-500 focus:border-indigo-500" placeholder="e.g., What color is the car?" />
                </div>
                <button type="submit" disabled={loading || !image} className="w-full bg-indigo-600 text-white font-bold py-2 px-4 rounded-md hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed transition-colors">
                    {loading ? 'Analyzing...' : 'Ask Question'}
                </button>
            </form>
            {error && <div className="text-red-400 bg-red-900/50 p-3 rounded-md">{error}</div>}
            {answer && (
                <div className="mt-6 p-4 bg-gray-800 rounded-lg">
                    <h3 className="font-semibold text-lg text-white mb-2">Answer:</h3>
                    <p className="text-gray-300 whitespace-pre-wrap">{answer}</p>
                </div>
            )}
        </div>
    );
};


const App: React.FC = () => {
    const [activeTab, setActiveTab] = useState<AppTab>(AppTab.TEXT_TO_IMAGE);

    const renderTabContent = () => {
        switch (activeTab) {
            case AppTab.TEXT_TO_IMAGE:
                return <TextToImageTab />;
            case AppTab.IMAGE_EDITING:
                return <ImageEditingTab />;
            case AppTab.PRODUCT_MOCKUPS:
                return <ProductMockupsTab />;
            case AppTab.COMPOSITION:
                return <CompositionTab />;
            case AppTab.VISUAL_QNA:
                return <VisualQNATab />;
            case AppTab.REFINEMENT:
            default:
                return <div className="text-center text-gray-400 mt-10">This feature is coming soon.</div>;
        }
    };

    return (
        <div className="bg-gray-900 min-h-screen text-gray-200 font-sans">
            <header className="bg-gray-800 shadow-lg sticky top-0 z-10">
                <div className="container mx-auto px-4 py-4">
                    <h1 className="text-xl md:text-3xl font-bold text-white mb-4 text-center">
                        Gemini Image Playground
                    </h1>
                    <div className="flex justify-center space-x-1 md:space-x-2 flex-wrap">
                        {Object.values(AppTab).map((tab) => (
                            <TabButton
                                key={tab}
                                label={tab}
                                isActive={activeTab === tab}
                                onClick={() => setActiveTab(tab)}
                            />
                        ))}
                    </div>
                </div>
            </header>
            <main className="container mx-auto p-4 md:p-8">
                {renderTabContent()}
            </main>
        </div>
    );
};

export default App;