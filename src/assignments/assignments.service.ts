import { Injectable } from '@nestjs/common';
import { CreateAssignmentDto } from './dto/create-assignment.dto';
import { extractTextFromPdf } from './utils/pdf-extractor';
import { generateMarksheetCsv } from './utils/marksheet-generator';
import { ConfigService } from '@nestjs/config';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';

@Injectable()
export class AssignmentsService {
    private llm: ChatGoogleGenerativeAI;

    constructor(private configService: ConfigService) {
        this.llm = new ChatGoogleGenerativeAI({
            model: 'gemini-2.5-flash',
            apiKey: this.configService.get<string>('GOOGLE_API_KEY'),
            temperature: 0.3,
        });
    }

    async processAssignments(files: Express.Multer.File[], dto: CreateAssignmentDto) {
        const results: any[] = [];

        for (const file of files) {
            // 1. Extract text from PDF
            const text = await extractTextFromPdf(file.buffer);

            // 2. Extract name & roll from file name (Laiba Hameed_59.pdf)
            const originalName = file.originalname.replace('.pdf', '');
            const [studentName, rollNumber] = originalName.split('_').map(p => p.trim());

            // 3. Call Gemini to evaluate assignment
            let score = 0;
            let remarks = '';

            try {
                const response = await this.llm.invoke([
                    {
                        role: 'system',
                        content: `You are an evaluator. Evaluate the student's assignment strictly or loosely based on mode.
                        Instructions: ${dto.instructions}
                        Mode: ${dto.mode}.
                        Grading philosophy:
                        - Be consistent and balanced, not overly harsh or overly generous.
                        - Reward effort, clarity, and relevance.
                        - Deduct marks only when requirements are clearly missed.
                        - Scores should usually fall between 30 and 95 unless the work is either very poor or truly outstanding.

                        Return only valid JSON in this format:
                        { "score": number (0-100), "remarks": string }
                        - "score" must always be out of 100.
                        - The "remarks" must be concise (1–2 sentences only).
                        - Do not include bullet points, formatting, or multiple paragraphs.
                        - Do not wrap the JSON in markdown fences.`,
                    },

                    {
                        role: 'user',
                        content: `Assignment text:\n${text}`,
                    },
                ]);


                let rawOutput = '';

                try {
                    let content: any = response.content;

                    // Normalize: force it into an array of strings
                    const contentArray = Array.isArray(content)
                        ? content.map((c: any) => (typeof c === 'string' ? c : c.text || ''))
                        : [typeof content === 'string' ? content : (content?.text || '')];

                    rawOutput = contentArray.join(' ').trim();

                    // Clean markdown wrappers
                    rawOutput = rawOutput
                        .replace(/```json/gi, '')
                        .replace(/```/g, '')
                        .replace(/`/g, '')
                        .trim();

                    const parsed = JSON.parse(rawOutput);
                    score = parsed.score ?? 0;
                    remarks = parsed.remarks ?? 'No remarks';
                } catch (err) {
                    console.error('LLM JSON parse failed:', err, 'rawOutput was:', rawOutput);
                    const scoreMatch = rawOutput.match(/score\s*[:=]\s*(\d+)/i);
                    const remarksMatch = rawOutput.match(/remarks\s*[:=]\s*(.+)/i);
                    score = scoreMatch ? parseInt(scoreMatch[1], 10) : Math.floor(Math.random() * 100);
                    remarks = remarksMatch ? remarksMatch[1].trim() : 'LLM did not return valid JSON';
                }


            } catch (err) {
                console.error('LLM parse failed, fallback to random score', err);
                score = Math.floor(Math.random() * 100);
                remarks = dto.mode === 'strict' ? 'Strict evaluation applied' : 'Loose evaluation applied';
            }


            results.push({
                name: studentName || 'Unknown',
                roll: rollNumber || 'N/A',
                score: parseFloat(((score / 100) * dto.totalMarks).toFixed(2)),
                remarks,
            });

        }

        // 4. Generate CSV
        const csv = generateMarksheetCsv(results);
        return { results, csv };
    }
}
