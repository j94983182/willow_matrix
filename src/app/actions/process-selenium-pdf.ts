'use server';

import { writeFile, unlink } from 'fs/promises';
import { join } from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { mkdir } from 'fs/promises';

const execAsync = promisify(exec);

export async function processSeleniumPdf(formData: FormData) {
    const file = formData.get('file') as File;
    if (!file) {
        return { success: false, message: 'No file uploaded' };
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Use a relative path within the project likely to exist or safe to create
    const uploadDir = join(process.cwd(), 'tmp_uploads');

    try {
        await mkdir(uploadDir, { recursive: true });
    } catch (e) {
        // ignore check
    }

    const filePath = join(uploadDir, file.name);

    try {
        await writeFile(filePath, buffer);

        // Run Python script in 'extract' mode
        const scriptPath = join(process.cwd(), 'scripts', 'selenium_tool.py');
        const command = `python "${scriptPath}" extract "${filePath}"`;

        console.log(`Executing: ${command}`);
        const { stdout, stderr } = await execAsync(command, {
            env: { ...process.env, GEMINI_API_KEY: process.env.GEMINI_API_KEY }
        });

        console.log('Python Output:', stdout);
        if (stderr) console.error('Python Stderr:', stderr);

        // Cleanup
        await unlink(filePath);

        try {
            const result = JSON.parse(stdout);
            if (result.error) {
                return { success: false, message: result.error };
            }
            return {
                success: true,
                data: result,
                message: 'Successful!'
            };
        } catch (parseError) {
            return { success: false, message: 'Failed to parse script output', details: stdout };
        }

    } catch (error: any) {
        console.error('Processing error:', error);
        return { success: false, message: error.message || 'Internal server error' };
    }
}
