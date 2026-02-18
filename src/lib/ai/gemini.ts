import { GoogleGenerativeAI } from '@google/generative-ai';
import { FileState, GoogleAIFileManager } from '@google/generative-ai/server';
import { AnalysisReport, BarbellDetection, TrajectoryMetrics, UserProfile } from '../types';
import { BARBELL_TRAJECTORY_PROMPT, MOVEMENT_ANALYSIS_SYSTEM_PROMPT, buildAnalysisUserMessage } from './prompts';
import { AIProvider } from './provider';

const GEMINI_MODEL = 'gemini-flash-latest';

export class GeminiProvider implements AIProvider {
    readonly name = 'gemini';
    private genAI: GoogleGenerativeAI;
    private fileManager: GoogleAIFileManager;

    constructor() {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            throw new Error('GEMINI_API_KEY 环境变量未设置。请在 .env.local 中配置。');
        }
        console.log('GeminiProvider initialized with model:', GEMINI_MODEL);
        this.genAI = new GoogleGenerativeAI(apiKey);
        this.fileManager = new GoogleAIFileManager(apiKey);
    }

    private async uploadVideo(videoPath: string): Promise<string> {
        console.log('Uploading video to Gemini...');
        const uploadResponse = await this.fileManager.uploadFile(videoPath, {
            mimeType: "video/mp4",
            displayName: "Gym Video Upload",
        });
        const name = uploadResponse.file.name;
        console.log(`Video uploaded: ${name}. Waiting for processing...`);

        // Wait for processing
        let file = await this.fileManager.getFile(name);
        while (file.state === FileState.PROCESSING) {
            await new Promise((resolve) => setTimeout(resolve, 2000));
            file = await this.fileManager.getFile(name);
            console.log(`Processing state: ${file.state}`);
        }

        if (file.state === FileState.FAILED) {
            throw new Error("Video processing failed by Google AI.");
        }
        console.log(`Video processing complete. URI: ${file.uri}`);
        return file.uri;
    }

    async detectBarbellTrajectory(videoPath: string): Promise<BarbellDetection[]> {
        const fileUri = await this.uploadVideo(videoPath);
        const model = this.genAI.getGenerativeModel({ model: GEMINI_MODEL });

        console.log('Requesting trajectory analysis...');

        const result = await this.retryWithBackoff(() =>
            model.generateContent([
                {
                    fileData: {
                        mimeType: "video/mp4",
                        fileUri: fileUri
                    }
                },
                { text: BARBELL_TRAJECTORY_PROMPT }
            ])
        );

        const responseText = result.response.text();
        const jsonText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();

        try {
            const data = JSON.parse(jsonText);
            const trajectory = data.trajectory || [];

            // Map to BarbellDetection format
            return trajectory.map((point: any, index: number) => {
                const box = point.box_2d; // [ymin, xmin, ymax, xmax]
                let center: [number, number] | null = null;
                if (box && box.length === 4) {
                    const centerX = (box[1] + box[3]) / 2;
                    const centerY = (box[0] + box[2]) / 2;
                    center = [centerX, centerY];
                }

                return {
                    frameIndex: index, // Approximate index, mainly for order
                    timestamp: point.time_offset_seconds,
                    detected: !!point.box_2d,
                    boundingBox: point.box_2d,
                    center: center,
                    confidence: point.confidence > 0.5 ? 'high' : 'low'
                } as BarbellDetection;
            });
        } catch (e) {
            console.error('Failed to parse trajectory JSON:', e);
            throw new Error('Failed to parse AI trajectory response');
        }
    }

    // Legacy method optional implementation (stub or remove)
    detectBarbell?(): Promise<BarbellDetection> {
        throw new Error("detectBarbell (single frame) is deprecated. Use detectBarbellTrajectory.");
    }

    async analyzeMovement(
        videoPath: string,
        metrics: TrajectoryMetrics,
        userProfile: UserProfile,
    ): Promise<AnalysisReport> {
        // Reuse upload if cached? For now, we might re-upload or pass URI if we refactor deeper.
        // For MVP simplicity, we re-upload or (better) we should have cached the URI.
        // But the previous flow uploads separately.
        // To save time, we will just implementation separate upload for now as per interface.
        // Optimization: In real app, we should pass the fileUri between methods.

        // However, since we already implemented uploadVideo helper, we can use it.
        // Note: Gemini Files expire after 48h.

        const fileUri = await this.uploadVideo(videoPath);
        const userMessage = buildAnalysisUserMessage(metrics, userProfile);

        const model = this.genAI.getGenerativeModel({ model: GEMINI_MODEL });

        console.log('Requesting movement analysis...');
        const result = await this.retryWithBackoff(() =>
            model.generateContent([
                {
                    fileData: {
                        mimeType: "video/mp4",
                        fileUri: fileUri
                    }
                },
                { text: MOVEMENT_ANALYSIS_SYSTEM_PROMPT + "\n\n" + userMessage }
            ])
        );

        const text = result.response.text();
        const jsonText = text.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(jsonText) as AnalysisReport;
    }

    private async retryWithBackoff<T>(fn: () => Promise<T>, retries = 5, delay = 5000): Promise<T> {
        try {
            return await fn();
        } catch (error: any) {
            console.log(`[GeminiProvider] Error caught. Status: ${error.status}, Message: ${error.message}`);

            if (retries > 0 && (error.status === 429 || error.status === 503 || error.message?.includes('429'))) {
                console.warn(`API Rate Limit hit. Retrying in ${delay}ms... (${retries} retries left)`);
                await new Promise(resolve => setTimeout(resolve, delay));
                return this.retryWithBackoff(fn, retries - 1, delay * 2);
            }
            throw error;
        }
    }
}
