import { pdf } from 'pdf-parse';
import { Readable } from 'stream';

export const extractTextFromPdf = async (buffer: Buffer): Promise<string> => {
    try {
        const data = await pdf(buffer);
        return data.text.trim();
    } catch (error) {
        console.error('PDF extraction failed:', error);
        return '';
    }
};
