
import React from 'react';
import { Loader } from './Loader';
import { ImageIcon, RefreshIcon, SendIcon, PrintIcon } from './Icons';
import type { StylizedResult } from '../types';

interface ResultDisplayProps {
    capturedImage: string | null;
    stylizedResults: StylizedResult[];
    isLoading: boolean;
    error: string | null;
    onRetry: () => void;
    isCameraReady: boolean;
    generationProgress: { current: number, total: number } | null;
    currentFact: string;
    onSelectResult: (id: string) => void;
    selectedResultId: string | null;
    email: string;
    setEmail: (email: string) => void;
    onSendEmail: () => void;
    isSendingEmail: boolean;
    emailSentMessage: string | null;
    onPrint: () => void;
    isPrinting: boolean;
    onRegenerate: (id: string) => void;
    regeneratingId: string | null;
}

export const ResultDisplay: React.FC<ResultDisplayProps> = (props) => {
    const {
        capturedImage, stylizedResults, isLoading, error, onRetry, isCameraReady, generationProgress,
        currentFact, onSelectResult, selectedResultId, email, setEmail, onSendEmail, isSendingEmail,
        emailSentMessage, onPrint, isPrinting, onRegenerate, regeneratingId
    } = props;

    const Placeholder = () => (
        <div className="w-full h-full flex items-center justify-center py-10">
            <div className="w-full aspect-[3/4] max-w-sm bg-gray-800/50 rounded-lg flex flex-col items-center justify-center border-2 border-dashed border-gray-600 p-4 text-center">
                <ImageIcon className="w-24 h-24 text-gray-500 mb-4" />
                <h3 className="text-xl font-semibold text-gray-400">Your stylized stamps will appear here</h3>
                <p className="text-base text-gray-500 mt-2">{isCameraReady ? "Capture an image to begin." : "Waiting for camera..."}</p>
            </div>
        </div>
    );

    const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    return (
        <div className="w-full h-full flex flex-col space-y-6">
            {isLoading && (
                <div className="flex-grow flex flex-col items-center justify-center space-y-6 text-center py-10">
                    <Loader />
                    <p className="text-xl text-indigo-300 animate-pulse">Stylizing your image with AI...</p>
                    {generationProgress && (
                       <p className="text-base text-gray-400">Generating stamp {generationProgress.current} of {generationProgress.total}</p>
                    )}
                    <div className="mt-4 p-4 bg-gray-900/50 rounded-lg max-w-md">
                        <p className="text-base text-gray-400 italic">
                            <span className="font-semibold text-gray-300 not-italic">Did you know?</span> {currentFact}
                        </p>
                    </div>
                </div>
            )}

            {error && !isLoading && (
                <div className="flex-grow flex flex-col items-center justify-center text-center p-6 bg-red-900/20 rounded-lg">
                    <h3 className="text-xl font-semibold text-red-400">An Error Occurred</h3>
                    <p className="text-base text-red-300 mt-2 max-w-md">{error}</p>
                    <button
                        onClick={onRetry}
                        className="mt-8 flex items-center justify-center px-6 py-3 border border-transparent text-lg font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 focus:ring-offset-gray-800"
                    >
                        <RefreshIcon className="w-6 h-6 mr-3" />
                        Try Again
                    </button>
                </div>
            )}

            {!isLoading && !error && stylizedResults.length === 0 && (
                <Placeholder />
            )}

            {!isLoading && !error && stylizedResults.length > 0 && (
                <div className="flex flex-col space-y-6">
                    {/* Results Grid */}
                    <div className="grid grid-cols-2 gap-4">
                        {stylizedResults.map((result) => (
                            <div key={result.id} className="flex flex-col items-center space-y-2">
                                <button onClick={() => onSelectResult(result.id)} className={`relative group focus:outline-none w-full`}>
                                    <div className={`w-full aspect-[3/4] bg-gray-900 rounded-lg overflow-hidden flex items-center justify-center transition-all duration-200 ${selectedResultId === result.id ? 'ring-4 ring-indigo-400' : 'ring-1 ring-gray-700 group-hover:ring-indigo-500'}`}>
                                        <img src={result.imageUrl} alt={result.name} className="max-w-full max-h-full object-contain" />
                                    </div>
                                </button>
                                <div className="flex items-center justify-center space-x-2 h-8">
                                    <span className="text-base font-medium text-gray-300 text-center">{result.name}</span>
                                     <button
                                        onClick={() => onRegenerate(result.id)}
                                        disabled={isLoading || isPrinting || isSendingEmail || !!regeneratingId}
                                        className="p-1 rounded-full text-gray-400 hover:bg-gray-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 focus:ring-offset-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                        aria-label={`Regenerate ${result.name}`}
                                    >
                                        {regeneratingId === result.id ? (
                                            <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                        ) : (
                                            <RefreshIcon className="w-4 h-4" />
                                        )}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                    
                    {/* Print and Share Sections */}
                    {selectedResultId && (
                        <div className="space-y-6 animate-fade-in pt-4">
                            {/* Print Section */}
                            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 space-y-3">
                                <h3 className="font-semibold text-xl text-indigo-300">Print Your Stamp</h3>
                                <button
                                    onClick={onPrint}
                                    disabled={isPrinting || isSendingEmail || !!regeneratingId}
                                    className="w-full flex items-center justify-center px-4 py-3 border border-gray-600 text-base font-medium rounded-md shadow-sm text-white bg-gray-700 hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 focus:ring-offset-gray-900 disabled:bg-gray-800 disabled:opacity-75 disabled:cursor-not-allowed transition-colors"
                                >
                                    {isPrinting ? (
                                         <>
                                            <Loader /> <span className="ml-3">Printing...</span>
                                        </>
                                    ) : (
                                        <>
                                            <PrintIcon className="w-5 h-5 mr-3" /> <span>Print</span>
                                        </>
                                    )}
                                </button>
                            </div>

                            {/* Share Section */}
                            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 space-y-3">
                                <h3 className="font-semibold text-xl text-indigo-300">Share Your Stamp</h3>
                                <div className="flex flex-col gap-3">
                                   <input 
                                        type="email" 
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="Enter your email address"
                                        className="flex-grow px-4 py-3 bg-gray-900 border border-gray-600 rounded-md focus:ring-indigo-500 focus:border-indigo-500 transition text-base"
                                        aria-label="Email address"
                                    />
                                    <button
                                        onClick={onSendEmail}
                                        disabled={isSendingEmail || !isValidEmail(email) || isPrinting || !!regeneratingId}
                                        className="flex-shrink-0 flex items-center justify-center px-4 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 focus:ring-offset-gray-900 disabled:bg-indigo-800 disabled:opacity-75 disabled:cursor-not-allowed transition-colors"
                                    >
                                        {isSendingEmail ? (
                                            <>
                                                <Loader /> <span className="ml-3">Sending...</span>
                                            </>
                                        ) : (
                                            <>
                                                <SendIcon className="w-5 h-5 mr-3" /> <span>Send</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                                {emailSentMessage && (
                                    <p className="text-base text-green-400 text-center animate-fade-in pt-2">{emailSentMessage}</p>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
