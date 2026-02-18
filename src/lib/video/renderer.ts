/**
 * 轨迹渲染器
 *
 * 将分析得到的轨迹数据绘制回每一帧图像上
 * 使用 node-canvas 在服务端进行绘制
 */

import { createCanvas, loadImage } from 'canvas';
import { writeFile } from 'fs/promises';
import { join } from 'path';
import type { BarbellDetection } from '../types';

// 赛博朋克配色
const COLORS = {
    primary: '#00FF41',      // 荧光绿
    secondary: '#00D4FF',    // 霓虹蓝
    accent: '#FF006E',       // 荧光粉
    bgOverlay: 'rgba(0, 0, 0, 0.4)', // 暗化背景
    glow: '#00FF41',
};

/**
 * 渲染单帧并保存
 */
export async function renderFrame(
    framePath: string,
    outputPath: string,
    detections: BarbellDetection[],
    currentFrameIndex: number,
    smoothedPath: [number, number][],
): Promise<void> {
    // 1. 加载原图
    const image = await loadImage(framePath);
    const width = image.width;
    const height = image.height;

    // 2. 创建 Canvas
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    // 3. 绘制原图
    ctx.drawImage(image, 0, 0, width, height);

    // 4. 暗化背景滤镜 (增强赛博朋克感)
    ctx.fillStyle = COLORS.bgOverlay;
    ctx.fillRect(0, 0, width, height);

    // 5. 绘制轨迹历史
    // 只绘制到当前帧为止的轨迹
    const currentPath = smoothedPath.slice(0, currentFrameIndex + 1);

    if (currentPath.length > 1) {
        ctx.beginPath();
        ctx.moveTo(currentPath[0][0], currentPath[0][1]);

        // 使用二次贝塞尔曲线连接点，使线条更平滑
        for (let i = 1; i < currentPath.length - 1; i++) {
            const xc = (currentPath[i][0] + currentPath[i + 1][0]) / 2;
            const yc = (currentPath[i][1] + currentPath[i + 1][1]) / 2;
            ctx.quadraticCurveTo(currentPath[i][0], currentPath[i][1], xc, yc);
        }
        // 连接最后一个点
        if (currentPath.length > 1) {
            const last = currentPath[currentPath.length - 1];
            ctx.lineTo(last[0], last[1]);
        }

        // 设置发光效果
        ctx.shadowBlur = 15;
        ctx.shadowColor = COLORS.glow;
        ctx.lineWidth = 6;
        ctx.strokeStyle = COLORS.primary;
        ctx.stroke();

        // 重置 Shadow
        ctx.shadowBlur = 0;
    }

    // 6. 绘制当前杠铃点（如果有检测到）
    const currentDetection = detections.find(d => d.frameIndex === currentFrameIndex);
    if (currentDetection && currentDetection.detected && currentDetection.center) {
        const [cx, cy] = smoothedPath[currentFrameIndex] || currentDetection.center; // 优先使用平滑后的点

        // 绘制外圈光晕
        const gradient = ctx.createRadialGradient(cx, cy, 5, cx, cy, 20);
        gradient.addColorStop(0, COLORS.primary);
        gradient.addColorStop(1, 'rgba(0, 255, 65, 0)');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.fill();

        // 绘制核心点
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(cx, cy, 6, 0, Math.PI * 2);
        ctx.fill();
    }

    // 7. 保存渲染后的帧
    const buffer = canvas.toBuffer('image/jpeg');
    await writeFile(outputPath, buffer);
}

/**
 * 批量渲染所有帧（串行或并行）
 */
export async function renderAllFrames(
    sourceFramePaths: string[],
    outputFrameDir: string,
    detections: BarbellDetection[],
    smoothedPath: [number, number][],
): Promise<void> {
    // 为了不阻塞太多资源，这里使用简单的循环 await
    // 如果性能不足可以改为 Promise.all 分批处理
    for (let i = 0; i < sourceFramePaths.length; i++) {
        const frameName = `rendered_${String(i).padStart(4, '0')}.jpg`;
        const outputPath = join(outputFrameDir, frameName);

        await renderFrame(
            sourceFramePaths[i],
            outputPath,
            detections,
            i,
            smoothedPath
        );
    }
}
