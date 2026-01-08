'use client';

import { useCallback, useState } from 'react';
import { useDropzone, type FileRejection } from 'react-dropzone';
import { Upload, FileText, CheckCircle, AlertCircle, Bot } from 'lucide-react';
import { cn } from '@/lib/utils';

import { processSeleniumPdf } from '@/app/actions/process-selenium-pdf';
import { Loader2 } from 'lucide-react';

export default function AdvisoryAgentsPage() {
    // State for the Tool (formerly Selenium Tool)
    const [file, setFile] = useState<File | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);

    // Handlers
    const onDrop = useCallback((acceptedFiles: File[]) => {
        if (acceptedFiles.length > 0) {
            setFile(acceptedFiles[0]);
            setStatus(null);
        }
    }, []);

    const removeFile = (e: React.MouseEvent) => {
        e.stopPropagation();
        setFile(null);
        setStatus(null);
    };

    const handleRun = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!file) return;

        setIsProcessing(true);
        setStatus(null);

        try {
            const formData = new FormData();
            formData.append('file', file);

            const result = await processSeleniumPdf(formData);

            if (result.success) {
                setStatus({ type: 'success', message: result.message || 'Success!' });
            } else {
                setStatus({ type: 'error', message: result.message || 'Failed to process.' });
            }
        } catch (error) {
            setStatus({ type: 'error', message: 'An unexpected error occurred.' });
        } finally {
            setIsProcessing(false);
        }
    };

    const {
        getRootProps,
        getInputProps,
        isDragActive,
        isDragReject
    } = useDropzone({
        onDrop,
        accept: { 'application/pdf': ['.pdf'] },
        maxFiles: 1,
        multiple: false,
    });

    return (
        <div className="p-8 max-w-4xl mx-auto space-y-12">
            <div>
                <div className="mb-8">
                    <h1 className="text-3xl font-bold tracking-tight mb-2">Advisory Agent</h1>
                    <p className="text-muted-foreground">
                        Upload advisory documents to extract Rep Code and Fees.
                    </p>
                </div>

                <div
                    {...getRootProps()}
                    className={cn(
                        "relative flex flex-col items-center justify-center w-full min-h-[300px] rounded-3xl border-2 border-dashed transition-all duration-200 cursor-pointer overflow-hidden group",
                        isDragActive
                            ? "border-violet-500 bg-violet-500/5 scale-[0.99]"
                            : "border-muted-foreground/25 hover:border-violet-500/50 hover:bg-muted/5",
                        isDragReject && "border-destructive bg-destructive/5",
                        file ? "border-solid border-violet-500/50 bg-violet-500/5" : ""
                    )}
                >
                    <input {...getInputProps()} />

                    {/* Glow Effects */}
                    <div className={cn(
                        "absolute inset-0 opacity-0 transition-opacity duration-500 pointer-events-none",
                        isDragActive ? "opacity-100" : "group-hover:opacity-50"
                    )}>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-violet-500/20 blur-[100px] rounded-full" />
                    </div>

                    <div className="relative z-10 flex flex-col items-center gap-4 p-6">
                        {file ? (
                            <>
                                <div className="w-16 h-16 rounded-2xl bg-violet-500/10 flex items-center justify-center text-violet-500 mb-2">
                                    <Bot className="w-8 h-8" />
                                </div>
                                <div className="text-center">
                                    <p className="text-lg font-semibold text-foreground">{file.name}</p>
                                    <p className="text-sm text-muted-foreground mt-1">
                                        {(file.size / 1024 / 1024).toFixed(2)} MB
                                    </p>
                                </div>

                                {status && (
                                    <div className={cn(
                                        "flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium",
                                        status.type === 'success' ? "bg-emerald-500/10 text-emerald-500" : "bg-destructive/10 text-destructive"
                                    )}>
                                        {status.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                                        {status.message}
                                    </div>
                                )}

                                <div className="flex gap-3 mt-4">
                                    <button
                                        onClick={handleRun}
                                        disabled={isProcessing}
                                        className="px-6 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 transition-colors shadow-sm shadow-violet-500/20 disabled:opacity-50 flex items-center gap-2"
                                    >
                                        {isProcessing ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                Processing...
                                            </>
                                        ) : (
                                            "Run Agent"
                                        )}
                                    </button>
                                    <button
                                        onClick={removeFile}
                                        disabled={isProcessing}
                                        className="px-4 py-2 bg-destructive/10 text-destructive rounded-lg text-sm font-medium hover:bg-destructive/20 transition-colors disabled:opacity-50"
                                    >
                                        Remove
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className={cn(
                                    "w-20 h-20 rounded-3xl flex items-center justify-center transition-all duration-300 mb-2",
                                    isDragActive ? "bg-violet-500 text-white scale-110 rotate-3" : "bg-muted text-muted-foreground group-hover:bg-violet-500/10 group-hover:text-violet-500"
                                )}>
                                    <Upload className="w-10 h-10" />
                                </div>
                                <div className="text-center space-y-2">
                                    <p className="text-xl font-medium">
                                        {isDragActive ? "Drop the PDF here" : "Upload Advisory Document"}
                                    </p>
                                    <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                                        Drag and drop your PDF file here, or click to browse.
                                    </p>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
