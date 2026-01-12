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
    timestamp: Date;
    status: 'success' | 'error';
    message: string;
    // Excel data fields
    discretion: string;
    wrap: string;
    clientsName: string;
    effectiveDate: string;
    clientSignaturePage11: string;
    clientDatePage11: string;
    accountNumber: string;
    feeType: string;
    feeAmount: string;
    advReceivedDate: string;
    clientSignaturePage14: string;
    clientDatePage14: string;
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

const dropdownOptions: Record<string, string[]> = {
    'discretionary': ['Discretionary', 'Non-Discretionary', 'Missing', 'Error'],
    'wrap': ['WRAP', 'Non-WRAP', 'Missing', 'Error'],
    'feeType': ['Flat', 'Tiered', 'Missing', 'Error'],
    'clientSignedP11': ['Yes', 'No', 'Missing', 'Error'],
    'clientDatedP11': ['Yes', 'No', 'Missing', 'Error'],
    'clientSignedP14': ['Yes', 'No', 'Missing', 'Error'],
    'clientDatedP14': ['Yes', 'No', 'Missing', 'Error']
};

export default function AdvisoryAgentsPage() {
    // ... (State declarations remain the same)
    const [file, setFile] = useState<File | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
    const [editingField, setEditingField] = useState<string | null>(null);
    const [editValue, setEditValue] = useState('');
    const [historyFilter, setHistoryFilter] = useState<'all' | 'igo' | 'nigo'>('all');

    const [isPushing, setIsPushing] = useState(false);
    const [isNigoSending, setIsNigoSending] = useState(false);
    const [documentText, setDocumentText] = useState<string | null>(null);

    // Handlers
    // ... (onDrop, removeFile remain the same)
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
        setIsPushing(false);
        setIsNigoSending(false);
    };

    const handleEditStart = (fieldKey: string, currentValue: string) => {
        setEditingField(fieldKey);
        // If the field has dropdown options and the value is invalid ('Not Found'), 
        // default to the first option so the state matches the visual default.
        const options = dropdownOptions[fieldKey];
        if (options && (currentValue === 'Not Found' || !currentValue)) {
            setEditValue(options[0]);
        } else {
            setEditValue(currentValue === 'Not Found' ? '' : currentValue);
        }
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
        if (!extractedData || !file) return;
        setIsPushing(true);
        setStatus(null);

        try {
            const result = await saveAdvisoryData(extractedData);
            if (result.success) {
                // Add to history on successful push
                const newItem: HistoryItem = {
                    id: Math.random().toString(36).substring(7),
                    fileName: file.name,
                    timestamp: new Date(),
                    status: 'success',
                    message: 'Data pushed to Excel',
                    discretion: extractedData.discretionary,
                    wrap: extractedData.wrap,
                    clientsName: extractedData.clientName,
                    effectiveDate: extractedData.effectiveDate,
                    clientSignaturePage11: extractedData.clientSignedP11,
                    clientDatePage11: extractedData.clientDatedP11,
                    accountNumber: extractedData.accountNumber,
                    feeType: extractedData.feeType,
                    feeAmount: extractedData.feeAmount,
                    advReceivedDate: extractedData.advReceivedDate,
                    clientSignaturePage14: extractedData.clientSignedP14,
                    clientDatePage14: extractedData.clientDatedP14,
                };
                setHistory(prev => [newItem, ...prev]);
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
        if (!extractedData || !file) return;
        setIsNigoSending(true);
        try {
            const result = await sendNigoEmail(extractedData);
            if (result.success) {
                // Add to history on successful NIGO send
                const newItem: HistoryItem = {
                    id: Math.random().toString(36).substring(7),
                    fileName: file.name,
                    timestamp: new Date(),
                    status: 'success',
                    message: 'NIGO email sent',
                    discretion: extractedData.discretionary,
                    wrap: extractedData.wrap,
                    clientsName: extractedData.clientName,
                    effectiveDate: extractedData.effectiveDate,
                    clientSignaturePage11: extractedData.clientSignedP11,
                    clientDatePage11: extractedData.clientDatedP11,
                    accountNumber: extractedData.accountNumber,
                    feeType: extractedData.feeType,
                    feeAmount: extractedData.feeAmount,
                    advReceivedDate: extractedData.advReceivedDate,
                    clientSignaturePage14: extractedData.clientSignedP14,
                    clientDatePage14: extractedData.clientDatedP14,
                };
                setHistory(prev => [newItem, ...prev]);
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

            if (result.success && result.data?.gemini_data) {
                const geminiData = result.data.gemini_data;

                // Parse Account Type for Discretionary and Wrap status
                const accountType = geminiData['Account Type'] || '';
                const isDiscretionary = accountType.toLowerCase().includes('discretionary')
                    ? (accountType.toLowerCase().includes('non-discretionary') ? 'Non-Discretionary' : 'Discretionary')
                    : 'Not Found';
                const isWrap = accountType.toLowerCase().includes('wrap')
                    ? (accountType.toLowerCase().includes('non-wrap') ? 'Non-WRAP' : 'WRAP')
                    : 'Not Found';

                // Parse Fee Structure for flat/tiered
                const feeStructure = geminiData['Fee Structure'] || '';
                const feeType = feeStructure.toLowerCase().includes('flat')
                    ? 'Flat'
                    : feeStructure.toLowerCase().includes('tiered')
                        ? 'Tiered'
                        : 'Not Found';

                // Clean Fee Amount (numbers and % only)
                const feeAmountClean = feeStructure.replace(/flat|tiered/gi, '').trim();

                const extractedDataObj = {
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
                };

                setExtractedData(extractedDataObj);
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

    // Helper function to check if a history item is NIGO
    const isHistoryItemNigo = (item: HistoryItem): boolean => {
        const nigoValues = ['Missing', 'Error', 'Not Found'];
        const signatureDateFields = ['clientSignaturePage11', 'clientDatePage11', 'clientSignaturePage14', 'clientDatePage14'];

        // Check all fields
        const fields: (keyof HistoryItem)[] = [
            'discretion', 'wrap', 'clientsName', 'effectiveDate',
            'clientSignaturePage11', 'clientDatePage11', 'accountNumber',
            'feeType', 'feeAmount', 'advReceivedDate',
            'clientSignaturePage14', 'clientDatePage14'
        ];

        return fields.some(field => {
            const value = item[field] as string;
            // For signature/date fields, only "Yes" is valid
            if (signatureDateFields.includes(field as string)) {
                return value !== 'Yes';
            }
            // For other fields, check if it's a NIGO value
            return nigoValues.includes(value);
        });
    };

    const filteredHistory = history
        .filter(item => {
            // Filter by search query
            const matchesSearch = item.fileName.toLowerCase().includes(searchQuery.toLowerCase());

            // Filter by IGO/NIGO status
            if (historyFilter === 'igo') {
                return matchesSearch && !isHistoryItemNigo(item);
            } else if (historyFilter === 'nigo') {
                return matchesSearch && isHistoryItemNigo(item);
            }

            return matchesSearch;
        });
    // Data points configuration for the Extracted Data card
    const dataPoints = extractedData ? [
        { label: 'Discretionary v. Non-Discretionary', value: extractedData.discretionary, key: 'discretionary' },
        { label: 'WRAP v. Non-WRAP', value: extractedData.wrap, key: 'wrap' },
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

    // Helper to check if a value is valid
    const isValidValue = (key: string, value: string) => {
        const lowerVal = value?.toLowerCase() || '';

        // General invalid values
        if (!value || value === 'Not Found' || value === 'Missing' || value === 'Error') return false;

        // Specific field validation
        const yesNoFields = ['clientSignedP11', 'clientDatedP11', 'clientSignedP14', 'clientDatedP14'];
        if (yesNoFields.includes(key)) {
            return value === 'Yes';
        }

        // For other fields, as long as it's not in the general invalid list, it's valid
        // (Discretionary, Wrap, Fee Type, Fee Amount etc.)
        return true;
    };

    const allValid = extractedData ? Object.entries(extractedData).every(([key, val]) => isValidValue(key, val)) : false;

    return (
        <div className="p-8 max-w-[1600px] mx-auto space-y-8">


            {/* Top Row: Upload Card + Extracted Data Card */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* 1. Upload Tool Card */}
                <div className="rounded-3xl border border-border bg-card shadow-sm overflow-hidden min-h-[400px] flex flex-col">
                    {/* Header */}
                    <div className="p-4 border-b border-zinc-200 dark:border-zinc-800/30 flex items-center justify-between">
                        <h2 className="text-base font-semibold text-foreground">Document Review</h2>
                        <div className="flex gap-3">
                            <button
                                onClick={handleRun}
                                disabled={!file || isProcessing}
                                className={cn(
                                    "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                                    file && !isProcessing
                                        ? "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border border-emerald-200 shadow-sm"
                                        : "bg-muted text-muted-foreground opacity-50 cursor-not-allowed"
                                )}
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
                                disabled={!file || isProcessing}
                                className={cn(
                                    "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                                    file && !isProcessing
                                        ? "bg-red-500/10 text-red-600 hover:bg-red-500/20 border border-red-200 shadow-sm"
                                        : "bg-muted text-muted-foreground opacity-50 cursor-not-allowed"
                                )}
                            >
                                Remove
                            </button>
                        </div>
                    </div>

                    {/* Body - Dropzone */}
                    <div
                        {...getRootProps()}
                        className={cn(
                            "relative flex flex-col items-center flex-1 transition-all duration-200 cursor-pointer group",
                            file ? "justify-start pt-8" : "justify-center",
                            isDragActive && "bg-primary/5 scale-[0.99]",
                            isDragReject && "bg-destructive/5"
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

                        <div className={cn(
                            "relative z-10 flex flex-col items-center gap-4 text-center",
                            file ? "px-4 pb-4 pt-1" : "p-6"
                        )}>
                            {file ? (
                                <>
                                    <div>
                                        <p className="text-lg font-semibold text-foreground">{file.name}</p>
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

                                    {/* Document Preview after processing */}
                                    {documentText && (
                                        <div className="mt-4 w-full">
                                            <div className="flex items-center gap-2 mb-3">
                                                <span className="text-sm font-medium text-foreground">Document Preview</span>
                                            </div>
                                            <div className="max-h-[550px] overflow-y-auto rounded-xl border border-border bg-muted/20 p-4">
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
                                        isDragActive ? "bg-emerald-500/20 text-emerald-600 scale-110 rotate-3" : "bg-emerald-500/10 text-emerald-600 group-hover:bg-emerald-500/20"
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

                {/* 2. Extracted Data Card */}
                <div className="rounded-3xl border border-border bg-card shadow-sm overflow-hidden min-h-[400px] flex flex-col">
                    <div className="p-4 border-b border-zinc-200 dark:border-zinc-800/30 flex items-center justify-between">
                        <h2 className="text-base font-semibold text-foreground">Extracted Data</h2>
                        <div className="flex gap-3">
                            <button
                                onClick={handleNigo}
                                disabled={allValid || isNigoSending}
                                className={cn(
                                    "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                                    !allValid && extractedData
                                        ? "bg-red-500/10 text-red-600 hover:bg-red-500/20 border border-red-200 shadow-sm"
                                        : "bg-muted text-muted-foreground opacity-50 cursor-not-allowed"
                                )}
                            >
                                {isNigoSending ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Sending...
                                    </>
                                ) : (
                                    "NIGO"
                                )}
                            </button>
                            <button
                                onClick={handlePush}
                                disabled={!allValid || isPushing}
                                className={cn(
                                    "px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2",
                                    allValid
                                        ? "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border border-emerald-200 shadow-sm"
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
                        <div className="flex-1 overflow-auto p-4">
                            <div className="grid gap-2">
                                {dataPoints.map((point, index) => {
                                    const isFound = isValidValue(point.key, point.value);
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
                                                                'discretionary': ['Discretionary', 'Non-Discretionary', 'Missing', 'Error'],
                                                                'wrap': ['Wrap', 'Non-WRAP', 'Missing', 'Error'],
                                                                'feeType': ['Flat', 'Tiered', 'Missing', 'Error'],
                                                                'clientSignedP11': ['Yes', 'No', 'Missing', 'Error'],
                                                                'clientDatedP11': ['Yes', 'No', 'Missing', 'Error'],
                                                                'clientSignedP14': ['Yes', 'No', 'Missing', 'Error'],
                                                                'clientDatedP14': ['Yes', 'No', 'Missing', 'Error']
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
                        <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground/50 gap-3">
                            <ClipboardList className="w-12 h-12 opacity-20" />
                            <p className="text-sm text-center max-w-[200px]">
                                Upload and process a document to see extracted data points
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Bottom Row: History Card (Full Width) */}
            <div className="w-full rounded-3xl border border-border bg-card shadow-sm overflow-hidden">
                {/* Header with Title and Search */}
                <div className="p-4 border-b border-zinc-200 dark:border-zinc-800/30 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <h2 className="text-base font-semibold text-foreground">History</h2>

                        {/* Filter Buttons */}
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setHistoryFilter('all')}
                                className={cn(
                                    "px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                                    historyFilter === 'all'
                                        ? "bg-primary text-primary-foreground"
                                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                                )}
                            >
                                All
                            </button>
                            <button
                                onClick={() => setHistoryFilter('igo')}
                                className={cn(
                                    "px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                                    historyFilter === 'igo'
                                        ? "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border border-emerald-200 shadow-sm"
                                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                                )}
                            >
                                IGO
                            </button>
                            <button
                                onClick={() => setHistoryFilter('nigo')}
                                className={cn(
                                    "px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                                    historyFilter === 'nigo'
                                        ? "bg-red-500/10 text-red-600 hover:bg-red-500/20 border border-red-200 shadow-sm"
                                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                                )}
                            >
                                NIGO
                            </button>
                        </div>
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

                {/* Body - History Table */}
                <div className="p-4">
                    {filteredHistory.length === 0 ? (
                        <div className="py-12 flex flex-col items-center justify-center text-muted-foreground/50 gap-2 border-2 border-dashed border-muted-foreground/10 rounded-2xl">
                            <History className="w-10 h-10 opacity-20" />
                            <p className="text-sm">
                                {searchQuery ? "No matching records found" : "No files processed yet"}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto rounded-lg border border-border">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="bg-muted/50 border-b border-border">
                                        <th className="text-left p-3 font-semibold text-foreground">Discretion</th>
                                        <th className="text-left p-3 font-semibold text-foreground">WRAP</th>
                                        <th className="text-left p-3 font-semibold text-foreground">Name</th>
                                        <th className="text-left p-3 font-semibold text-foreground">Eft Date</th>
                                        <th className="text-left p-3 font-semibold text-foreground">Sig page 11</th>
                                        <th className="text-left p-3 font-semibold text-foreground">Date page 11</th>
                                        <th className="text-left p-3 font-semibold text-foreground">account</th>
                                        <th className="text-left p-3 font-semibold text-foreground">Fee type</th>
                                        <th className="text-left p-3 font-semibold text-foreground">BPS</th>
                                        <th className="text-left p-3 font-semibold text-foreground">ADV received</th>
                                        <th className="text-left p-3 font-semibold text-foreground">Sig page 14</th>
                                        <th className="text-left p-3 font-semibold text-foreground">Date page 14</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredHistory.map((item, idx) => (
                                        <tr key={item.id} className={cn(
                                            "border-b border-border/40 dark:border-white/5 hover:bg-muted/20 transition-colors",
                                            idx === filteredHistory.length - 1 && "border-b-0"
                                        )}>
                                            <td className="p-3 text-muted-foreground">{item.discretion}</td>
                                            <td className="p-3 text-muted-foreground">{item.wrap}</td>
                                            <td className="p-3 text-muted-foreground">{item.clientsName}</td>
                                            <td className="p-3 text-muted-foreground">{item.effectiveDate}</td>
                                            <td className="p-3 text-muted-foreground">{item.clientSignaturePage11}</td>
                                            <td className="p-3 text-muted-foreground">{item.clientDatePage11}</td>
                                            <td className="p-3 text-muted-foreground">{item.accountNumber}</td>
                                            <td className="p-3 text-muted-foreground">{item.feeType}</td>
                                            <td className="p-3 text-muted-foreground">{item.feeAmount}</td>
                                            <td className="p-3 text-muted-foreground">{item.advReceivedDate}</td>
                                            <td className="p-3 text-muted-foreground">{item.clientSignaturePage14}</td>
                                            <td className="p-3 text-muted-foreground">{item.clientDatePage14}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
