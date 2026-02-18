import { createAIProvider } from '@/lib/ai/provider';
import { extractMetrics, smoothTrajectory } from '@/lib/trajectory/analysis';
import type { BarbellDetection, ProcessVideoResponse } from '@/lib/types';
import { composeVideo, extractFrames, getVideoMeta } from '@/lib/video/ffmpeg';
import { renderAllFrames } from '@/lib/video/renderer';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { NextRequest, NextResponse } from 'next/server';
import { tmpdir } from 'os';
import { join } from 'path';

export const maxDuration = 300; // 设置最大执行时间 5分钟 (Vercel 需要 Pro/Enterprise, 本地无所谓)

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const videoFile = formData.get('video') as File;
        const userProfileStr = formData.get('userProfile') as string;

        if (!videoFile || !userProfileStr) {
            return NextResponse.json(
                { error: 'Missing video or userProfile' },
                { status: 400 }
            );
        }

        const userProfile = JSON.parse(userProfileStr);

        // 1. 保存上传的视频到临时目录
        const processingId = randomUUID();
        const workDir = join(tmpdir(), 'fitness-copilot', processingId);
        await mkdir(workDir, { recursive: true });

        const inputVideoPath = join(workDir, 'input.mp4');
        const buffer = Buffer.from(await videoFile.arrayBuffer());
        await writeFile(inputVideoPath, buffer);

        // 2. FFmpeg 抽帧 (降低为 2 FPS 以适配 API 限流)
        const framesDir = join(workDir, 'frames');
        const frames = await extractFrames(inputVideoPath, framesDir, 2);
        const videoMeta = await getVideoMeta(inputVideoPath);

        // 3. AI 轨迹检测 (Native Video Analysis)
        const aiProvider = await createAIProvider();

        console.log('Starting native video trajectory analysis via Gemini...');
        // 使用 Native Video 能力一次性获取轨迹
        const rawDetections = await aiProvider.detectBarbellTrajectory(inputVideoPath);
        console.log(`Trajectory analysis complete. Received ${rawDetections.length} points.`);

        // 将 AI 返回的轨迹点映射到抽取的每一帧
        // FFmpeg 抽帧 FPS = 2.0
        const FPS = 2.0;
        const detections: BarbellDetection[] = frames.map((framePath, i) => {
            const timestamp = i / FPS;

            // 寻找时间戳最接近的检测点 (阈值 0.25s)
            // Gemini 返回的 timestamp 是 time_offset_seconds
            const match = rawDetections.find(d => Math.abs(d.timestamp - timestamp) < (0.5 / FPS));

            if (match) {
                return {
                    ...match,
                    frameIndex: i,
                    timestamp: timestamp
                };
            }

            return {
                frameIndex: i,
                timestamp: timestamp,
                detected: false,
                boundingBox: null,
                center: null,
                confidence: 'low'
            };
        });

        // 4. 轨迹平滑与特征提取
        const smoothedPath = smoothTrajectory(detections, videoMeta.width, videoMeta.height);
        const metrics = extractMetrics(smoothedPath, 2, videoMeta.height);

        // 5. 渲染轨迹视频帧
        const renderedFramesDir = join(workDir, 'rendered_frames');
        await mkdir(renderedFramesDir, { recursive: true });
        await renderAllFrames(frames, renderedFramesDir, detections, smoothedPath);

        // 6. 合成最终视频
        // 注意：public 目录在 Next.js 构建后是静态的，但在 dev 模式可以直接写入
        // 生产环境应该上传到 S3 / OSS
        // 这里为了演示简单，写入到 public/uploads (需确保存在)
        const publicUploadsDir = join(process.cwd(), 'public', 'uploads');
        await mkdir(publicUploadsDir, { recursive: true });

        const outputFileName = `result-${processingId}.mp4`;
        const relativeUrl = `/uploads/${outputFileName}`;
        const outputVideoPath = join(publicUploadsDir, outputFileName);

        // 合成视频 (保持 2 FPS 还原原速)
        await composeVideo(renderedFramesDir, outputVideoPath, 2);

        // 7. AI 动作分析
        const report = await aiProvider.analyzeMovement(inputVideoPath, metrics, userProfile);

        // 8. 返回结果
        const response: ProcessVideoResponse = {
            trajectoryVideoUrl: relativeUrl,
            report,
            trajectoryMetrics: metrics
        };

        // 9. 清理临时文件 (可选，但这儿我们可以保留排查问题)
        // await rm(workDir, { recursive: true, force: true });

        return NextResponse.json(response);

    } catch (error) {
        console.error('Video processing failed:', error);
        return NextResponse.json(
            { error: 'Internal Server Error', details: (error as Error).message },
            { status: 500 }
        );
    }
}
