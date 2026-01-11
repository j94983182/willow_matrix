'use client';

import { useCallback, useState } from 'react';
import { useDropzone, type FileRejection } from 'react-dropzone';
import { Upload, FileText, CheckCircle, AlertCircle, Bot, History, Clock, FileCheck, ClipboardList, CheckCircle2, XCircle, Pencil } from 'lucide-react';
import { cn } from '@/lib/utils';
import { processSeleniumPdf } from '@/app/actions/process-selenium-pdf';
import { saveAdvisoryData, sendNigoEmail } from '@/app/actions/save-advisory-data';
import { Loader2, ArrowRight, AlertTriangle } from 'lucide-react';

interface HistoryItem {
    id: string;
    fileName: string;
    fee: string | null;
    timestamp: Date;
    status: 'success' | 'error';
    message: string;
}

interface ExtractedData {
    discretionary: string;
    wrap: string;
    clientName: string;
    effectiveDate: string;
    clientSignedP11: string;
    clientDatedP11: string;
    accountNumber: string;
    feeType: string;
    feeAmount: string;
    advReceivedDate: string;
    clientSignedP14: string;
    clientDatedP14: string;
}

export default function AdvisoryAgentsPage() {
    // State for the Tool
    const [file, setFile] = useState<File | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
    const [editingField, setEditingField] = useState<string | null>(null);
    const [editValue, setEditValue] = useState('');

    const [isPushing, setIsPushing] = useState(false);
    const [isNigoSending, setIsNigoSending] = useState(false);
    const [documentText, setDocumentText] = useState<string | null>(null);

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
        setExtractedData(null);
        setEditingField(null);
        setEditingField(null);
        setIsPushing(false);
        setIsNigoSending(false);
    };

    const handleEditStart = (fieldKey: string, currentValue: string) => {
        setEditingField(fieldKey);
        setEditValue(currentValue === 'Not Found' ? '' : currentValue);
    };

    const handleEditSave = (fieldKey: string) => {
        if (extractedData) {
            setExtractedData({
                ...extractedData,
                [fieldKey]: editValue || 'Not Found'
            });
        }
        setEditingField(null);
        setEditValue('');
    };

    const handleEditCancel = () => {
        setEditingField(null);
        setEditValue('');
    };

    const handlePush = async () => {
        if (!extractedData) return;
        setIsPushing(true);
        setStatus(null);

        try {
            const result = await saveAdvisoryData(extractedData);
            if (result.success) {
                setStatus({ type: 'success', message: 'Data pushed to Excel & Email opened!' });
            } else {
                setStatus({ type: 'error', message: result.message || 'Failed to push data.' });
            }
        } catch (e) {
            setStatus({ type: 'error', message: 'Failed to connect to server.' });
        } finally {
            setIsPushing(false);
        }
    };

    const handleNigo = async () => {
        if (!extractedData) return;
        setIsNigoSending(true);
        try {
            const result = await sendNigoEmail(extractedData);
            if (result.success) {
                setStatus({ type: 'success', message: result.message });
            } else {
                setStatus({ type: 'error', message: result.message });
            }
        } catch (error) {
            setStatus({ type: 'error', message: 'Failed to send NIGO email' });
        } finally {
            setIsNigoSending(false);
        }
    };

    const handleRun = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!file) return;

        setIsProcessing(true);
        setStatus(null);
        setExtractedData(null);
        setDocumentText(null);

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

            if (result.success && result.data?.gemini_data) {
                const geminiData = result.data.gemini_data;

                // Parse Account Type for Discretionary and Wrap status
                const accountType = geminiData['Account Type'] || '';
                const isDiscretionary = accountType.toLowerCase().includes('discretionary')
                    ? (accountType.toLowerCase().includes('non-discretionary') ? 'Non-Discretionary' : 'Discretionary')
                    : 'Not Found';
                const isWrap = accountType.toLowerCase().includes('wrap')
                    ? (accountType.toLowerCase().includes('non-wrap') ? 'Non-Wrap' : 'Wrap')
                    : 'Not Found';

                // Parse Fee Structure for flat/tiered
                const feeStructure = geminiData['Fee Structure'] || '';
                const feeType = feeStructure.toLowerCase().includes('flat')
                    ? 'Flat'
                    : feeStructure.toLowerCase().includes('tiered')
                        ? 'Tiered'
                        : 'Not Found';

                // Clean Fee Amount (numbers and % only)
                // Removes "Flat", "Tiered" text but keeps "1%" or "1.25%"
                const feeAmountClean = feeStructure.replace(/flat|tiered/gi, '').trim();

                setExtractedData({
                    discretionary: isDiscretionary,
                    wrap: isWrap,
                    clientName: geminiData['Client Entity Name'] || 'Not Found',
                    effectiveDate: geminiData['Effective Date'] || 'Not Found',
                    clientSignedP11: geminiData['Client Signed P11'] || 'Not Found',
                    clientDatedP11: geminiData['Client Dated P11'] || 'Not Found',
                    accountNumber: geminiData['Account Number'] || 'Not Found',
                    feeType: feeType,
                    feeAmount: feeAmountClean || 'Not Found',
                    advReceivedDate: geminiData['ADV Received Date'] || 'Not Found',
                    clientSignedP14: geminiData['Client Signed P14'] || 'Not Found',
                    clientDatedP14: geminiData['Client Dated P14'] || 'Not Found',
                });

                setStatus({ type: 'success', message: result.message || 'Success!' });

                // Store document text for preview
                if (result.data.document_text) {
                    setDocumentText(result.data.document_text);
                }
            } else if (result.success) {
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

    // Data points configuration for the Extracted Data card
    const dataPoints = extractedData ? [
        { label: 'Discretionary v. Non-Discretionary', value: extractedData.discretionary, key: 'discretionary' },
        { label: 'Wrap v. Non-Wrap', value: extractedData.wrap, key: 'wrap' },
        { label: "Client's Name", value: extractedData.clientName, key: 'clientName' },
        { label: 'Effective Date', value: extractedData.effectiveDate, key: 'effectiveDate' },
        { label: 'Client Signed Page 11', value: extractedData.clientSignedP11, key: 'clientSignedP11' },
        { label: 'Client Dated Page 11', value: extractedData.clientDatedP11, key: 'clientDatedP11' },
        { label: 'Account Number', value: extractedData.accountNumber, key: 'accountNumber' },
        { label: 'Flat v. Tiered', value: extractedData.feeType, key: 'feeType' },
        { label: 'Fee Amount', value: extractedData.feeAmount, key: 'feeAmount' },
        { label: 'ADV Received Date', value: extractedData.advReceivedDate, key: 'advReceivedDate' },
        { label: 'Client Signed Page 14', value: extractedData.clientSignedP14, key: 'clientSignedP14' },
        { label: 'Client Dated Page 14', value: extractedData.clientDatedP14, key: 'clientDatedP14' },
    ] : [];

    const allValid = extractedData ? Object.values(extractedData).every(val => val !== 'Not Found') : false;

    return (
        <div className="p-8 max-w-[1600px] mx-auto space-y-8">


            {/* Top Row: Upload Card + Extracted Data Card */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* 1. Upload Tool Card */}
                <div
                    {...getRootProps()}
                    className={cn(
                        "relative flex flex-col items-center justify-center w-full min-h-[400px] rounded-3xl border-2 border-dashed transition-all duration-200 cursor-pointer overflow-hidden group",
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

                                {/* Document Preview after processing */}
                                {documentText && (
                                    <div className="mt-6 w-full">
                                        <div className="flex items-center gap-2 mb-3">
                                            <FileText className="w-4 h-4 text-muted-foreground" />
                                            <span className="text-sm font-medium text-muted-foreground">Document Preview</span>
                                        </div>
                                        <div className="max-h-[300px] overflow-y-auto rounded-xl border border-border bg-muted/20 p-4">
                                            <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-mono leading-relaxed">
                                                {documentText}
                                            </pre>
                                        </div>
                                    </div>
                                )}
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

                {/* 2. Extracted Data Card */}
                <div className="rounded-3xl border border-border bg-card shadow-sm p-6 min-h-[400px] flex flex-col">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-semibold">Extracted Data</h2>
                        <div className="flex gap-3">
                            <button
                                onClick={handleNigo}
                                disabled={allValid || isNigoSending}
                                className={cn(
                                    "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                                    !allValid && extractedData
                                        ? "bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 border border-amber-200 shadow-sm"
                                        : "bg-muted text-muted-foreground opacity-50 cursor-not-allowed"
                                )}
                            >
                                {isNigoSending ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Sending...
                                    </>
                                ) : (
                                    <>
                                        <AlertTriangle className="w-4 h-4" />
                                        NIGO
                                    </>
                                )}
                            </button>
                            <button
                                onClick={handlePush}
                                disabled={!allValid || isPushing}
                                className={cn(
                                    "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                                    allValid
                                        ? "bg-emerald-500 text-white hover:bg-emerald-600 shadow-lg shadow-emerald-500/20"
                                        : "bg-muted text-muted-foreground opacity-50 cursor-not-allowed"
                                )}
                            >
                                {isPushing ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Pushing...
                                    </>
                                ) : (
                                    "Push"
                                )}
                            </button>
                        </div>
                    </div>

                    {extractedData ? (
                        <div className="flex-1 overflow-auto">
                            <div className="grid gap-2">
                                {dataPoints.map((point, index) => {
                                    const isFound = point.value !== 'Not Found';
                                    const isEditing = editingField === point.key;

                                    return (
                                        <div
                                            key={index}
                                            className={cn(
                                                "flex items-center gap-3 p-3 rounded-xl border transition-all group",
                                                isFound
                                                    ? "bg-emerald-500/5 border-emerald-500/20"
                                                    : "bg-destructive/5 border-destructive/20"
                                            )}
                                        >
                                            {/* Status Icon */}
                                            <div className="shrink-0">
                                                {isFound ? (
                                                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                                ) : (
                                                    <XCircle className="w-4 h-4 text-destructive" />
                                                )}
                                            </div>

                                            {/* Label */}
                                            <span className="text-sm text-muted-foreground min-w-[160px] shrink-0">
                                                {point.label}
                                            </span>

                                            {/* Value or Edit Input */}
                                            <div className="flex-1 flex items-center justify-end gap-2">
                                                {isEditing ? (
                                                    <>
                                                        {(() => {
                                                            const dropdownOptions: Record<string, string[]> = {
                                                                'discretionary': ['Discretionary', 'Non-Discretionary'],
                                                                'wrap': ['Wrap', 'Non-WRAP'],
                                                                'feeType': ['Flat', 'Tiered'],
                                                                'clientSignedP11': ['Yes', 'No'],
                                                                'clientDatedP11': ['Yes', 'No'],
                                                                'clientSignedP14': ['Yes', 'No'],
                                                                'clientDatedP14': ['Yes', 'No']
                                                            };
                                                            const options = dropdownOptions[point.key];

                                                            if (options) {
                                                                return (
                                                                    <select
                                                                        value={editValue}
                                                                        onChange={(e) => setEditValue(e.target.value)}
                                                                        className="flex-1 h-8 px-3 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                                                                        autoFocus
                                                                        onKeyDown={(e) => {
                                                                            if (e.key === 'Enter') handleEditSave(point.key);
                                                                            if (e.key === 'Escape') handleEditCancel();
                                                                        }}
                                                                    >
                                                                        <option value="" disabled>Select option</option>
                                                                        {options.map((opt) => (
                                                                            <option key={opt} value={opt}>{opt}</option>
                                                                        ))}
                                                                    </select>
                                                                );
                                                            } else {
                                                                return (
                                                                    <input
                                                                        type="text"
                                                                        value={editValue}
                                                                        onChange={(e) => setEditValue(e.target.value)}
                                                                        className="flex-1 h-8 px-3 rounded-lg border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                                                                        autoFocus
                                                                        onKeyDown={(e) => {
                                                                            if (e.key === 'Enter') handleEditSave(point.key);
                                                                            if (e.key === 'Escape') handleEditCancel();
                                                                        }}
                                                                    />
                                                                );
                                                            }
                                                        })()}
                                                        <button
                                                            onClick={() => handleEditSave(point.key)}
                                                            className="px-2 py-1 text-xs bg-emerald-500/10 text-emerald-500 rounded hover:bg-emerald-500/20 transition-colors"
                                                        >
                                                            Save
                                                        </button>
                                                        <button
                                                            onClick={handleEditCancel}
                                                            className="px-2 py-1 text-xs bg-muted text-muted-foreground rounded hover:bg-muted/80 transition-colors"
                                                        >
                                                            Cancel
                                                        </button>
                                                    </>
                                                ) : (
                                                    <>
                                                        <span className={cn(
                                                            "text-sm font-medium",
                                                            isFound ? "text-foreground" : "text-destructive/70 italic"
                                                        )}>
                                                            {point.value}
                                                        </span>
                                                        <button
                                                            onClick={() => handleEditStart(point.key, point.value)}
                                                            className="p-1.5 rounded-lg bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                                                            title="Edit value"
                                                        >
                                                            <Pencil className="w-3.5 h-3.5" />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground/50 gap-3 border-2 border-dashed border-muted-foreground/10 rounded-2xl">
                            <ClipboardList className="w-12 h-12 opacity-20" />
                            <p className="text-sm text-center max-w-[200px]">
                                Upload and process a document to see extracted data points
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Bottom Row: History Card (Full Width) */}
            <div className="w-full rounded-3xl border border-border bg-card shadow-sm p-8">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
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
    );
}
