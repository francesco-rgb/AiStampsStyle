
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { WebcamCapture } from './components/WebcamCapture';
import { ResultDisplay } from './components/ResultDisplay';
import { stylizeImageWithTemplate } from './services/geminiService';
import { prepareImageForPrinting } from './services/imageProcessor';
import { STAMP_STYLES, STAMP_FACTS } from './constants';
import type { StampStyle, StylizedResult } from './types';
import { RefreshIcon, CheckIcon } from './components/Icons';

const App: React.FC = () => {
    const [capturedImage, setCapturedImage] = useState<string | null>(null);
    const [stylizedResults, setStylizedResults] = useState<StylizedResult[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [isCameraReady, setCameraReady] = useState<boolean>(false);
    const [generationProgress, setGenerationProgress] = useState<{current: number, total: number} | null>(null);
    const [currentFact, setCurrentFact] = useState<string>('');
    const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
    
    // State for sharing functionality
    const [selectedResultId, setSelectedResultId] = useState<string | null>(null);
    const [email, setEmail] = useState('');
    const [isSendingEmail, setIsSendingEmail] = useState(false);
    const [emailSentMessage, setEmailSentMessage] = useState<string | null>(null);
    const [isPrinting, setIsPrinting] = useState<boolean>(false);

    // State for reset confirmation
    const [isConfirmingReset, setIsConfirmingReset] = useState<boolean>(false);
    const [resetCountdown, setResetCountdown] = useState<number>(15);
    const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // Refs for scrolling
    const captureSectionRef = useRef<HTMLElement>(null);
    const resultsSectionRef = useRef<HTMLElement>(null);

    // Refs and state for hidden developer file upload
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [devClickCount, setDevClickCount] = useState(0);
    const devClickTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);


    const handleCancelReset = useCallback(() => {
        setIsConfirmingReset(false);
        if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
        }
    }, []);

    const handleReset = useCallback(() => {
        // Scroll to the top of the page smoothly when resetting.
        captureSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        
        handleCancelReset(); // Ensure any running confirmation is stopped

        setCapturedImage(null);
        setStylizedResults([]);
        setError(null);
        setIsLoading(false);
        setGenerationProgress(null);
        setSelectedResultId(null);
        setEmail('');
        setEmailSentMessage(null);
        setIsPrinting(false);
        setRegeneratingId(null);
    }, [handleCancelReset]);

     const handleStartResetConfirmation = useCallback(() => {
        setIsConfirmingReset(true);
        setResetCountdown(15);
    }, []);
    
    // Countdown effect for reset confirmation
    useEffect(() => {
        if (isConfirmingReset) {
            countdownIntervalRef.current = setInterval(() => {
                setResetCountdown(prev => {
                    if (prev <= 1) {
                        handleReset(); // Automatically reset when countdown finishes
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => { // Cleanup
            if (countdownIntervalRef.current) {
                clearInterval(countdownIntervalRef.current);
            }
        };
    }, [isConfirmingReset, handleReset]);
    
    // Idle timer to reset the app after 2 minutes of inactivity on the results screen
    useEffect(() => {
        let idleTimer: ReturnType<typeof setTimeout>;

        const resetTimer = () => {
            clearTimeout(idleTimer);
            idleTimer = setTimeout(handleStartResetConfirmation, 120000); // 2 minutes, triggers confirmation
        };

        const handleActivity = () => resetTimer();

        // Only run timer logic when results are shown and not loading
        if (stylizedResults.length > 0 && !isLoading) {
            const activityEvents: (keyof WindowEventMap)[] = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
            activityEvents.forEach(event => window.addEventListener(event, handleActivity));
            resetTimer(); // Start the timer

            // Cleanup function
            return () => {
                clearTimeout(idleTimer);
                activityEvents.forEach(event => window.removeEventListener(event, handleActivity));
            };
        }
    }, [stylizedResults, isLoading, handleStartResetConfirmation]);


    useEffect(() => {
        let factInterval: ReturnType<typeof setInterval>;
        if (isLoading) {
            // Set an initial fact immediately
            setCurrentFact(STAMP_FACTS[Math.floor(Math.random() * STAMP_FACTS.length)]);
            // Change the fact every 5 seconds
            factInterval = setInterval(() => {
                setCurrentFact(STAMP_FACTS[Math.floor(Math.random() * STAMP_FACTS.length)]);
            }, 5000);
        }
        
        return () => {
            clearInterval(factInterval); // Clean up on unmount or when isLoading changes
        };
    }, [isLoading]);

    // Auto-scroll to results when they are generated
    useEffect(() => {
        if (stylizedResults.length > 0 && !isLoading) {
            // A short delay to ensure the content is rendered before scrolling
            setTimeout(() => {
                resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 100);
        }
    }, [stylizedResults, isLoading]);


    const handleGenerateStyles = useCallback(async () => {
        if (!capturedImage) return;

        setIsLoading(true);
        setError(null);
        setStylizedResults([]);
        setSelectedResultId(null);

        try {
            const totalStyles = STAMP_STYLES.length;
            setGenerationProgress({ current: 0, total: totalStyles });
            
            console.log("Step 1: Re-enabling parallel image generation...");

            const generationPromises = STAMP_STYLES.map(style =>
                stylizeImageWithTemplate(capturedImage, style)
            );

            const imagesBase64 = await Promise.all(generationPromises);

            const results: StylizedResult[] = STAMP_STYLES.map((style, index) => ({
                ...style,
                imageUrl: `data:image/jpeg;base64,${imagesBase64[index]}`,
            }));
            
            setStylizedResults(results);

            console.log("All image generations complete.");

        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
        } finally {
            setIsLoading(false);
            setGenerationProgress(null);
        }
    }, [capturedImage]);

    const handleRegenerateStyle = useCallback(async (styleId: string) => {
        if (!capturedImage) {
            setError("Cannot regenerate. The original image is missing. Please start over.");
            return;
        }

        const styleToRegenerate = STAMP_STYLES.find(s => s.id === styleId);
        if (!styleToRegenerate) return;

        setRegeneratingId(styleId);
        setError(null);

        try {
            const imageBase64 = await stylizeImageWithTemplate(capturedImage, styleToRegenerate);
            const newImageUrl = `data:image/jpeg;base64,${imageBase64}`;

            setStylizedResults(prevResults =>
                prevResults.map(result =>
                    result.id === styleId
                        ? { ...result, imageUrl: newImageUrl }
                        : result
                )
            );
        } catch (err) {
            console.error("Regeneration failed:", err);
            setError(err instanceof Error ? err.message : 'An unknown error occurred during regeneration.');
        } finally {
            setRegeneratingId(null);
        }
    }, [capturedImage]);

    const handleRetake = () => {
        setCapturedImage(null);
    }
    
    const onWebcamCapture = (imageSrc: string) => {
        setCapturedImage(imageSrc);
        // Scroll to the confirmation section after capture
        setTimeout(() => {
            captureSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    };
    
    const handleSelectResult = (id: string) => {
        setSelectedResultId(id);
        setEmailSentMessage(null); // Clear previous message
    }

    const handleSendEmail = async () => {
        if (!email || !selectedResultId) return;

        setIsSendingEmail(true);
        setEmailSentMessage(null);
        // Simulate API call to send email
        await new Promise(resolve => setTimeout(resolve, 1500));
        setIsSendingEmail(false);
        setEmailSentMessage(`Stamp sent to ${email}! (Simulation)`);
    };

    const handlePrint = async () => {
        if (!selectedResultId || isPrinting) return;

        const selectedResult = stylizedResults.find(r => r.id === selectedResultId);
        if (!selectedResult?.imageUrl) return;

        setIsPrinting(true);

        let printFrame: HTMLIFrameElement | null = null;

        const cleanup = () => {
            setTimeout(() => {
                if (printFrame && document.body.contains(printFrame)) {
                    document.body.removeChild(printFrame);
                }
                setIsPrinting(false);
            }, 1000);
        };
        
        try {
            const processedImageUrl = await prepareImageForPrinting(selectedResult.imageUrl);

            printFrame = document.createElement('iframe');
            printFrame.style.position = 'absolute';
            printFrame.style.width = '0';
            printFrame.style.height = '0';
            printFrame.style.border = '0';
            printFrame.style.visibility = 'hidden';
            document.body.appendChild(printFrame);
            
            const printContent = `
                <html>
                    <head>
                        <title>Print Stamp</title>
                        <style>
                            @page { margin: 0; }
                            body { margin: 0; display: flex; align-items: center; justify-content: center; height: 100vh; }
                            img { max-width: 100%; max-height: 100%; object-fit: contain; }
                        </style>
                    </head>
                    <body>
                        <img src="${processedImageUrl}" />
                    </body>
                </html>
            `;
            
            const doc = printFrame.contentWindow?.document;
            if (!doc) {
                throw new Error("Could not access iframe document.");
            }

            doc.open();
            doc.write(printContent);
            doc.close();
            
            const img = doc.querySelector('img');
            
            if (img) {
                img.onload = () => {
                    try {
                        printFrame?.contentWindow?.focus();
                        printFrame?.contentWindow?.print();
                    } catch (e) {
                        console.error("Printing failed:", e);
                    } finally {
                        cleanup();
                    }
                };
                img.onerror = () => {
                    console.error("Image inside iframe failed to load.");
                    cleanup();
                }
            } else {
                 throw new Error("Could not find image element in print frame.");
            }
        } catch (error) {
            console.error("Printing process failed:", error);
            setError("Could not prepare the image for printing. Please try again.");
            cleanup();
        }
    };
    
    useEffect(() => {
        if (emailSentMessage) {
            const timer = setTimeout(() => setEmailSentMessage(null), 5000);
            return () => clearTimeout(timer);
        }
    }, [emailSentMessage]);

    // Developer feature: Hidden file upload
    const handleTitleClick = () => {
        if (devClickTimeoutRef.current) {
            clearTimeout(devClickTimeoutRef.current);
        }
        const newClickCount = devClickCount + 1;
        setDevClickCount(newClickCount);

        if (newClickCount >= 5) {
            fileInputRef.current?.click();
            setDevClickCount(0);
        } else {
            devClickTimeoutRef.current = setTimeout(() => {
                setDevClickCount(0);
            }, 1500);
        }
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = 384;
                canvas.height = 512;
                const ctx = canvas.getContext('2d');
                if (!ctx) return;

                // Add a white background to handle transparent images (e.g., PNGs)
                // which would otherwise be rendered with a black background when converted to JPEG.
                ctx.fillStyle = 'white';
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                const sourceAspectRatio = img.width / img.height;
                const targetAspectRatio = 3 / 4;

                let sx = 0, sy = 0, sWidth = img.width, sHeight = img.height;

                if (sourceAspectRatio > targetAspectRatio) {
                    sWidth = img.height * targetAspectRatio;
                    sx = (img.width - sWidth) / 2;
                } else {
                    sHeight = img.width / targetAspectRatio;
                    sy = (img.height - sHeight) / 2;
                }

                ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, canvas.width, canvas.height);
                const dataUrl = canvas.toDataURL('image/jpeg');
                onWebcamCapture(dataUrl);
            };
            img.src = e.target?.result as string;
        };
        reader.readAsDataURL(file);

        if (event.target) {
            event.target.value = '';
        }
    };


    return (
        <div className="bg-gray-900 text-gray-100 font-sans w-full">
             {/* Reset Confirmation Modal */}
            {isConfirmingReset && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                    <div className="bg-gray-800 rounded-xl p-8 shadow-2xl ring-1 ring-white/10 max-w-sm w-full text-center animate-fade-in">
                        <h3 className="text-2xl font-bold text-yellow-300 mb-4">Start Over?</h3>
                        <p className="text-gray-300 mb-6">The application will automatically reset in...</p>
                        <div className="text-6xl font-mono font-bold text-white mb-8" aria-live="polite">{resetCountdown}</div>
                        <div className="grid grid-cols-2 gap-4">
                             <button 
                                onClick={handleCancelReset} 
                                className="w-full flex items-center justify-center px-6 py-3 border border-gray-600 text-lg font-medium rounded-md shadow-sm text-white bg-gray-700 hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 focus:ring-offset-gray-900 transition-colors"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={handleReset} 
                                className="w-full flex items-center justify-center px-6 py-3 border border-transparent text-lg font-medium rounded-md shadow-sm text-white bg-yellow-600 hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 focus:ring-offset-gray-900 transition-colors"
                            >
                                Confirm Now
                            </button>
                        </div>
                    </div>
                </div>
            )}
            
            <div className="w-full max-w-lg mx-auto flex flex-col p-4 sm:p-6 lg:p-8 space-y-8">
                
                <main className="flex flex-col space-y-8">
                    {/* Upper Section: Capture / Confirm / Original */}
                    <section ref={captureSectionRef}>
                        {/* State: CAPTURE */}
                        {!capturedImage && !isLoading && (
                            <div className="bg-gray-800 rounded-xl p-6 shadow-lg ring-1 ring-white/10">
                                <h2 
                                    className="text-2xl font-semibold mb-4 text-indigo-300 text-center cursor-pointer select-none"
                                    onClick={handleTitleClick}
                                    title="Dev mode: Click 5 times to upload image"
                                >
                                    Create your personal rarity
                                </h2>
                                <WebcamCapture 
                                    onCapture={onWebcamCapture} 
                                    isCameraReady={isCameraReady} 
                                    setCameraReady={setCameraReady}
                                    isDisabled={isLoading}
                                />
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={handleFileChange}
                                    accept="image/jpeg, image/png"
                                    style={{ display: 'none' }}
                                    aria-hidden="true"
                                />
                            </div>
                        )}

                        {/* State: CONFIRM */}
                        {capturedImage && stylizedResults.length === 0 && !isLoading && (
                            <div className="bg-gray-800 rounded-xl p-6 shadow-lg ring-1 ring-white/10 animate-fade-in">
                                <h2 className="text-2xl font-semibold mb-4 text-indigo-300 text-center">1. Confirm Your Photo</h2>
                                <div className="flex flex-col items-center space-y-6">
                                    <img src={capturedImage} alt="Captured photo" className="rounded-lg w-full max-w-md aspect-[3/4] object-cover ring-2 ring-gray-700" />
                                    <div className="w-full max-w-md grid grid-cols-2 gap-4">
                                        <button 
                                            onClick={handleRetake} 
                                            className="w-full flex items-center justify-center px-6 py-4 border border-gray-600 text-lg font-medium rounded-md shadow-sm text-white bg-gray-700 hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 focus:ring-offset-gray-900 transition-colors"
                                        >
                                            <RefreshIcon className="w-6 h-6 mr-3"/>
                                            Retake
                                        </button>
                                        <button 
                                            onClick={handleGenerateStyles} 
                                            className="w-full flex items-center justify-center px-6 py-4 border border-transparent text-lg font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 focus:ring-offset-gray-900 transition-colors"
                                        >
                                            <CheckIcon className="w-6 h-6 mr-3" />
                                            Confirm
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* State: LOADING or RESULTS */}
                        {(isLoading || stylizedResults.length > 0) && capturedImage && (
                            <div className="bg-gray-800 rounded-xl p-6 shadow-lg ring-1 ring-white/10 animate-fade-in">
                                <h2 className="text-2xl font-semibold mb-4 text-indigo-300 text-center">Original Image</h2>
                                <div className="flex flex-col items-center space-y-4">
                                <img src={capturedImage} alt="Your captured photo" className="rounded-lg w-40 h-auto object-cover ring-1 ring-gray-700" />
                                <button 
                                    onClick={handleStartResetConfirmation} 
                                    disabled={isLoading || !!regeneratingId} 
                                    className="w-full max-w-xs flex items-center justify-center px-6 py-4 border border-transparent text-lg font-medium rounded-md shadow-sm text-white bg-yellow-600 hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 focus:ring-offset-gray-900 disabled:bg-yellow-800 disabled:cursor-not-allowed transition-colors"
                                >
                                    <RefreshIcon className="w-6 h-6 mr-3" />
                                    Start Over
                                </button>
                                </div>
                            </div>
                        )}
                    </section>

                    {/* Lower Section: Results */}
                    <section ref={resultsSectionRef} className="bg-gray-800 rounded-xl p-6 shadow-lg ring-1 ring-white/10">
                         <h2 className="text-2xl font-semibold mb-4 text-indigo-300 text-center">2. Your Stylized Stamps</h2>
                         <ResultDisplay 
                            capturedImage={capturedImage}
                            stylizedResults={stylizedResults}
                            isLoading={isLoading}
                            error={error}
                            onRetry={handleGenerateStyles}
                            isCameraReady={isCameraReady}
                            generationProgress={generationProgress}
                            currentFact={currentFact}
                            onSelectResult={handleSelectResult}
                            selectedResultId={selectedResultId}
                            email={email}
                            setEmail={setEmail}
                            onSendEmail={handleSendEmail}
                            isSendingEmail={isSendingEmail}
                            emailSentMessage={emailSentMessage}
                            onPrint={handlePrint}
                            isPrinting={isPrinting}
                            onRegenerate={handleRegenerateStyle}
                            regeneratingId={regeneratingId}
                         />
                    </section>
                </main>
            </div>
        </div>
    );
};

export default App;
