/**
 * FFmpeg 视频抽帧 / 合成工具
 *
 * 通过 child_process 直接调用系统 FFmpeg 命令
 */

import { exec } from 'child_process';
import { mkdir, readdir, readFile } from 'fs/promises';
import { join } from 'path';
import { promisify } from 'util';

const execAsync = promisify(exec);

/** 视频元数据 */
export interface VideoMeta {
    width: number;
    height: number;
    duration: number;  // 秒
    fps: number;
}

/**
 * 获取视频元数据
 */
export async function getVideoMeta(videoPath: string): Promise<VideoMeta> {
    const { stdout } = await execAsync(
        `ffprobe -v quiet -print_format json -show_streams -show_format "${videoPath}"`,
    );
    const probe = JSON.parse(stdout);
    const videoStream = probe.streams.find(
        (s: { codec_type: string }) => s.codec_type === 'video',
    );

    if (!videoStream) throw new Error('视频中未找到视频流');

    const [num, den] = (videoStream.r_frame_rate as string).split('/').map(Number);
    const fps = den ? num / den : 30;

    return {
        width: videoStream.width,
        height: videoStream.height,
        duration: parseFloat(probe.format.duration),
        fps,
    };
}

/**
 * 将视频抽帧为 JPEG 图像序列
 *
 * @param videoPath 源视频路径
 * @param outputDir 输出帧目录
 * @param targetFps 目标 FPS（默认 5）
 * @returns 帧文件路径数组
 */
export async function extractFrames(
    videoPath: string,
    outputDir: string,
    targetFps = 5,
): Promise<string[]> {
    await mkdir(outputDir, { recursive: true });

    // 使用 FFmpeg 抽帧：-vf fps=N 控制输出帧率
    await execAsync(
        `ffmpeg -y -i "${videoPath}" -vf "fps=${targetFps}" -q:v 2 "${join(outputDir, 'frame_%04d.jpg')}"`,
    );

    // 读取并排序帧文件
    const files = await readdir(outputDir);
    return files
        .filter((f) => f.startsWith('frame_') && f.endsWith('.jpg'))
        .sort()
        .map((f) => join(outputDir, f));
}

/**
 * 将渲染后的帧图像序列合成为视频
 *
 * @param framesDir 渲染后的帧目录
 * @param outputPath 输出视频路径
 * @param fps 视频帧率
 * @param audioSourcePath 可选的原始视频路径（提取音频）
 */
export async function composeVideo(
    framesDir: string,
    outputPath: string,
    fps: number,
    audioSourcePath?: string,
): Promise<void> {
    const framePattern = join(framesDir, 'rendered_%04d.jpg');

    if (audioSourcePath) {
        // 合成视频 + 提取原音频
        await execAsync(
            `ffmpeg -y -framerate ${fps} -i "${framePattern}" -i "${audioSourcePath}" -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest "${outputPath}"`,
        );
    } else {
        // 仅合成视频
        await execAsync(
            `ffmpeg -y -framerate ${fps} -i "${framePattern}" -c:v libx264 -pix_fmt yuv420p "${outputPath}"`,
        );
    }
}

/**
 * 读取帧图像为 Buffer
 */
export async function readFrameBuffer(framePath: string): Promise<Buffer> {
    return readFile(framePath);
}
