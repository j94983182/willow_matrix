'use client';

import { useCallback, useState } from 'react';
import { useDropzone, type FileRejection } from 'react-dropzone';
import { Upload, FileText, CheckCircle, AlertCircle, Bot, History, Clock, FileCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { processSeleniumPdf } from '@/app/actions/process-selenium-pdf';
import { Loader2 } from 'lucide-react';

interface HistoryItem {
    id: string;
    fileName: string;
    fee: string | null;
    timestamp: Date;
    status: 'success' | 'error';
    message: string;
}

export default function AdvisoryAgentsPage() {
    // State for the Tool
    const [file, setFile] = useState<File | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [searchQuery, setSearchQuery] = useState('');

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

            const newItem: HistoryItem = {
                id: Math.random().toString(36).substring(7),
                fileName: file.name,
                fee: result.success && result.data && result.data.fee ? result.data.fee : null,
                timestamp: new Date(),
                status: result.success ? 'success' : 'error',
                message: result.message || (result.success ? 'Success' : 'Failed')
            };

            setHistory(prev => [newItem, ...prev]);

            if (result.success) {
                setStatus({ type: 'success', message: result.message || 'Success!' });
            } else {
                setStatus({ type: 'error', message: result.message || 'Failed to process.' });
            }
        } catch (error) {
            const newItem: HistoryItem = {
                id: Math.random().toString(36).substring(7),
                fileName: file.name,
                fee: null,
                timestamp: new Date(),
                status: 'error',
                message: 'Unexpected error'
            };
            setHistory(prev => [newItem, ...prev]);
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
        accept: { 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] },
        maxFiles: 1,
        multiple: false,
    });

    const filteredHistory = history.filter(item =>
        item.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.fee && item.fee.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    return (
        <div className="p-8 max-w-5xl mx-auto space-y-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight mb-2">Advisory Agent</h1>
            </div>

            {/* Layout: Stacked Vertical */}
            <div className="flex flex-col gap-8">

                {/* 1. Upload Tool Card */}
                <div className="w-full">
                    <div
                        {...getRootProps()}
                        className={cn(
                            "relative flex flex-col items-center justify-center w-full min-h-[350px] rounded-3xl border-2 border-dashed transition-all duration-200 cursor-pointer overflow-hidden group",
                            isDragActive
                                ? "border-primary bg-primary/5 scale-[0.99]"
                                : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/5",
                            isDragReject && "border-destructive bg-destructive/5",
                            file ? "border-solid border-emerald-500/50 bg-emerald-500/5" : ""
                        )}
                    >
                        <input {...getInputProps()} />

                        {/* Glow Effects */}
                        <div className={cn(
                            "absolute inset-0 opacity-0 transition-opacity duration-500 pointer-events-none",
                            isDragActive ? "opacity-100" : "group-hover:opacity-50"
                        )}>
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-primary/20 blur-[100px] rounded-full" />
                        </div>

                        <div className="relative z-10 flex flex-col items-center gap-4 p-6 text-center">
                            {file ? (
                                <>
                                    <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-2">
                                        <Bot className="w-8 h-8" />
                                    </div>
                                    <div>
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
                                            className="px-6 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20 disabled:opacity-50 flex items-center gap-2"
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
                                        isDragActive ? "bg-primary text-primary-foreground scale-110 rotate-3" : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
                                    )}>
                                        <Upload className="w-10 h-10" />
                                    </div>
                                    <div className="space-y-2">
                                        <p className="text-xl font-medium">
                                            {isDragActive ? "Drop the file here" : "Upload Advisory Document"}
                                        </p>
                                        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                                            Drag and drop your Word Document (.docx) here, or click to browse.
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* 2. History Card (Below) */}
                <div className="w-full rounded-3xl border border-border bg-card shadow-sm p-8">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-muted/30 flex items-center justify-center text-muted-foreground">
                                <History className="w-5 h-5" />
                            </div>
                            <h2 className="text-xl font-semibold">History</h2>
                        </div>

                        {/* Search Bar */}
                        <div className="relative w-64">
                            <input
                                type="text"
                                placeholder="Search history..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full h-10 pl-4 pr-10 rounded-xl border border-border bg-muted/20 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-muted-foreground/50"
                            />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground/50">
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {filteredHistory.length === 0 ? (
                            <div className="py-12 flex flex-col items-center justify-center text-muted-foreground/50 gap-2 border-2 border-dashed border-muted-foreground/10 rounded-2xl">
                                <History className="w-10 h-10 opacity-20" />
                                <p className="text-sm">
                                    {searchQuery ? "No matching records found" : "No files processed yet"}
                                </p>
                            </div>
                        ) : (
                            filteredHistory.map((item) => (
                                <div key={item.id} className="group flex items-center justify-between p-5 rounded-2xl border border-border/50 bg-muted/20 hover:bg-muted/40 transition-all">
                                    <div className="flex items-start gap-4">
                                        <div className={cn(
                                            "w-10 h-10 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                                            item.status === 'success' ? "bg-emerald-500/10 text-emerald-500" : "bg-destructive/10 text-destructive"
                                        )}>
                                            {item.status === 'success' ? <FileCheck className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                                        </div>
                                        <div>
                                            <p className="font-semibold text-lg text-foreground mb-1">
                                                {item.fileName}
                                            </p>
                                            {item.fee && (
                                                <p className="text-sm text-muted-foreground">
                                                    Fee updated to: <span className="text-emerald-500 font-medium">{item.fee}</span>
                                                </p>
                                            )}
                                            {!item.fee && item.status === 'error' && (
                                                <p className="text-sm text-destructive">
                                                    Processing failed
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="text-right pl-4 border-l border-border/10 ml-4">
                                        <p className="text-sm font-medium text-foreground">
                                            {item.timestamp.toLocaleDateString()}
                                        </p>
                                        <p className="text-xs text-muted-foreground flex items-center justify-end gap-1 mt-0.5">
                                            <Clock className="w-3 h-3" />
                                            {item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
