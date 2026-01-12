'use server';

import { exec } from 'child_process';
import { promisify } from 'util';
import { join } from 'path';

const execAsync = promisify(exec);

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

export async function saveAdvisoryData(data: ExtractedData) {
    // Transform frontend data to backend expected format
    // Transform frontend data to backend expected format
    const backendData = {
        "Discretion": data.discretionary,
        "WRAP": data.wrap,
        "Clients name": data.clientName,
        "Effective date": data.effectiveDate,
        "Client signature page 11": data.clientSignedP11,
        "client date page 11": data.clientDatedP11,
        "account number": data.accountNumber,
        "Fee type": data.feeType,
        "Fee amount": data.feeAmount,
        "ADV received date": data.advReceivedDate,
        "Client signature page 14": data.clientSignedP14,
        "client date page 14": data.clientDatedP14
    };

    const scriptPath = join(process.cwd(), 'scripts', 'selenium_tool.py');

    // Escape JSON string for command line
    const jsonPayload = JSON.stringify(backendData).replace(/"/g, '\\"');
    const command = `python "${scriptPath}" save "${jsonPayload}"`;

    console.log(`Executing Save Command`);

    try {
        const { stdout, stderr } = await execAsync(command, {
            env: { ...process.env, GEMINI_API_KEY: process.env.GEMINI_API_KEY }
        });

        console.log('Python Save Output:', stdout);
        if (stderr) console.error('Python Save Stderr:', stderr);

        try {
            const result = JSON.parse(stdout);
            if (result.error) {
                return { success: false, message: result.error };
            }
            return {
                success: true,
                message: 'Successfully saved to Excel and opened Email!'
            };
        } catch (parseError) {
            return { success: false, message: 'Failed to parse save output' };
        }

    } catch (error: any) {
        console.error('Save processing error:', error);
        return { success: false, message: error.message || 'Internal server error during save' };
    }
}

// Action for "NIGO" (Email mode)
export async function sendNigoEmail(data: ExtractedData) {
    try {
        console.log("Sending NIGO email for:", data);

        // Transform frontend data to backend expected format (Same as saveAdvisoryData)
        const backendData = {
            "Discretion": data.discretionary,
            "WRAP": data.wrap,
            "Clients name": data.clientName,
            "Effective date": data.effectiveDate,
            "Client signature page 11": data.clientSignedP11,
            "client date page 11": data.clientDatedP11,
            "account number": data.accountNumber,
            "Fee type": data.feeType,
            "Fee amount": data.feeAmount,
            "ADV received date": data.advReceivedDate,
            "Client signature page 14": data.clientSignedP14,
            "client date page 14": data.clientDatedP14
        };

        const scriptPath = join(process.cwd(), 'scripts', 'selenium_tool.py');

        // Use double quotes and escape internal quotes for Windows compatibility
        const jsonPayload = JSON.stringify(backendData).replace(/"/g, '\\"');

        const runPythonScript = () => new Promise<{ success: boolean; message: string }>((resolve) => {
            exec(`python "${scriptPath}" nigo "${jsonPayload}"`, (error, stdout, stderr) => {
                if (error) {
                    console.error("Python script error:", error);
                    resolve({ success: false, message: `Script error: ${error.message}` });
                    return;
                }
                try {
                    const result = JSON.parse(stdout);
                    if (result.status === 'success') {
                        resolve({ success: true, message: 'NIGO Email opened!' });
                    } else {
                        resolve({ success: false, message: result.error || 'Failed to open NIGO email' });
                    }
                } catch (e) {
                    resolve({ success: false, message: 'Invalid output from script' });
                }
            });
        });

        return await runPythonScript();

    } catch (error) {
        console.error("Server action error:", error);
        return { success: false, message: 'Failed to trigger NIGO email' };
    }
}
