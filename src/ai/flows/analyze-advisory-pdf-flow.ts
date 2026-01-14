'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { PDFDocument } from 'pdf-lib';
import fs from 'fs/promises';

// Output schema matching the advisory page fields
const AdvisoryAnalysisOutputSchema = z.object({
    discretionary: z.enum(['Discretionary', 'Non-Discretionary', 'Missing']).describe('Whether the account is Discretionary or Non-Discretionary'),
    wrap: z.enum(['WRAP', 'Non-WRAP', 'Missing']).describe('Whether the account is WRAP or Non-WRAP'),
    clientName: z.string().describe('The client name extracted from the document, or "Missing" if not found'),
    effectiveDate: z.string().describe('The effective date in MM/DD/YYYY format, or "Missing" if not found'),
    clientSignedP11: z.enum(['Yes', 'No', 'Missing']).describe('Whether the client signed page 11'),
    clientDatedP11: z.enum(['Yes', 'No', 'Missing']).describe('Whether the client dated page 11'),
    accountNumber: z.string().describe('The account number, or "Missing" if not found'),
    feeType: z.enum(['Flat', 'Tiered', 'Missing']).describe('Whether the fee structure is Flat or Tiered'),
    feeAmount: z.string().describe('The fee amount/percentage, or "Missing" if not found'),
    advReceivedDate: z.string().describe('The ADV received date in MM/DD/YYYY format, or "Missing" if not found'),
    clientSignedP14: z.enum(['Yes', 'No', 'Missing']).describe('Whether the client signed page 14'),
    clientDatedP14: z.enum(['Yes', 'No', 'Missing']).describe('Whether the client dated page 14'),
});

export type AdvisoryAnalysisOutput = z.infer<typeof AdvisoryAnalysisOutputSchema>;

/**
 * Extract form field values directly from PDF
 */
async function extractPdfFormFields(pdfPath: string): Promise<Record<string, string>> {
    try {
        const pdfBuffer = await fs.readFile(pdfPath);
        const pdfDoc = await PDFDocument.load(pdfBuffer);
        const form = pdfDoc.getForm();
        const fields = form.getFields();

        const fieldValues: Record<string, string> = {};

        fields.forEach(field => {
            const name = field.getName();
            try {
                const fieldType = field.constructor.name;
                if (fieldType === 'PDFTextField') {
                    const textField = field as any;
                    const value = textField.getText();
                    if (value && value.trim()) {
                        fieldValues[name] = value.trim();
                    }
                }
            } catch (e) {
                // Skip fields that can't be read
            }
        });

        console.log('[PDF Extract] Extracted', Object.keys(fieldValues).length, 'form fields');
        return fieldValues;
    } catch (error) {
        console.error('[PDF Extract] Error:', error);
        return {};
    }
}

/**
 * AI prompt to analyze PDF and fill in missing fields
 */
const aiAnalysisPrompt = ai.definePrompt({
    name: 'aiAdvisoryAnalysisPrompt',
    input: {
        schema: z.object({
            pdfData: z.string(),
            formFields: z.string(),
        })
    },
    output: { schema: AdvisoryAnalysisOutputSchema },
    prompt: `You are analyzing an advisory fee agreement PDF. Some data has already been extracted from form fields, but many fields are still missing.

ALREADY EXTRACTED FORM FIELDS:
{{formFields}}

YOUR TASK: Analyze the PDF document to fill in ANY missing fields. For fields already found above, you can refine them if needed.

Extract these fields:
1. **discretionary**: "Discretionary" or "Non-Discretionary" or "Missing"
2. **wrap**: "WRAP" or "Non-WRAP" or "Missing"
3. **clientName**: Full client name or "Missing"
4. **effectiveDate**: Date in MM/DD/YYYY format or "Missing"
5. **clientSignedP11**: "Yes" if page 11 has signature, "No" if blank, "Missing" if unclear
6. **clientDatedP11**: "Yes" if page 11 has date, "No" if blank, "Missing" if unclear
7. **accountNumber**: Account number or "Missing"
8. **feeType**: "Flat" or "Tiered" or "Missing"
9. **feeAmount**: Fee percentage (e.g., "1.25%") or "Missing"
10. **advReceivedDate**: Date in MM/DD/YYYY format or "Missing"
11. **clientSignedP14**: "Yes" if page 14 has signature, "No" if blank, "Missing" if unclear
12. **clientDatedP14**: "Yes" if page 14 has date, "No" if blank, "Missing" if unclear

PDF Document: {{media url=pdfData}}`,
});

/**
 * Map extracted PDF fields to our schema with AI enhancement
 */
async function analyzeWithAI(pdfPath: string, formFields: Record<string, string>): Promise<AdvisoryAnalysisOutput> {
    try {
        const pdfBuffer = await fs.readFile(pdfPath);
        const pdfBase64 = `data:application/pdf;base64,${pdfBuffer.toString('base64')}`;

        const formFieldsStr = Object.entries(formFields)
            .map(([key, value]) => `- ${key}: ${value}`)
            .join('\n') || 'No form fields extracted';

        console.log('[AI Analysis] Calling Gemini with form fields:', formFieldsStr.substring(0, 200));

        const { output } = await aiAnalysisPrompt({
            pdfData: pdfBase64,
            formFields: formFieldsStr,
        });

        console.log('[AI Analysis] AI result:', output);
        return output;
    } catch (error) {
        console.error('[AI Analysis] Error:', error);
        throw error;
    }
}

/**
 * Main analysis function - combines form extraction + AI
 */
export async function analyzeAdvisoryPdf(pdfPath: string): Promise<AdvisoryAnalysisOutput> {
    try {
        console.log('[Analyze] Starting hybrid analysis for:', pdfPath);

        // Step 1: Extract form fields
        const formFields = await extractPdfFormFields(pdfPath);

        // Step 2: Use AI to analyze and fill gaps
        const aiResult = await analyzeWithAI(pdfPath, formFields);

        console.log('[Analyze] Final result:', aiResult);
        return aiResult;
    } catch (error) {
        console.error('[Analyze] Error in hybrid analysis:', error);
        // Return all Missing on error
        return {
            discretionary: 'Missing',
            wrap: 'Missing',
            clientName: 'Missing',
            effectiveDate: 'Missing',
            clientSignedP11: 'Missing',
            clientDatedP11: 'Missing',
            accountNumber: 'Missing',
            feeType: 'Missing',
            feeAmount: 'Missing',
            advReceivedDate: 'Missing',
            clientSignedP14: 'Missing',
            clientDatedP14: 'Missing',
        };
    }
}
