/**
 * 轨迹数据处理：平滑 + 物理特征提取
 */

import type { BarbellDetection, TrajectoryMetrics } from '../types';

/**
 * 对原始检测结果进行平滑处理
 *
 * 1. 过滤未检测到的帧（线性插值填充）
 * 2. 简化版 Savitzky-Golay 平滑（滑动窗口平均）
 *
 * @param detections 原始逐帧检测结果
 * @param videoWidth 视频宽度 (px)
 * @param videoHeight 视频高度 (px)
 * @returns 平滑后的像素坐标路径 [x, y][]
 */
export function smoothTrajectory(
    detections: BarbellDetection[],
    videoWidth: number,
    videoHeight: number,
): [number, number][] {
    // 1. 将归一化坐标 (0-1000) 转换为像素坐标，填充缺失帧
    const rawPoints: ([number, number] | null)[] = detections.map((d) => {
        if (!d.detected || !d.center) return null;
        return [
            (d.center[0] / 1000) * videoWidth,
            (d.center[1] / 1000) * videoHeight,
        ] as [number, number];
    });

    // 2. 线性插值填充缺失帧
    const interpolated = interpolateMissing(rawPoints);

    // 3. 滑动窗口平滑
    return movingAverageSmooth(interpolated, 3);
}

/**
 * 线性插值填充缺失点
 */
function interpolateMissing(
    points: ([number, number] | null)[],
): [number, number][] {
    const result: [number, number][] = [];

    // 找到第一个有效点
    let firstValidIdx = points.findIndex((p) => p !== null);
    if (firstValidIdx === -1) return [];

    // 用第一个有效点填充前面的空缺
    for (let i = 0; i < firstValidIdx; i++) {
        result.push(points[firstValidIdx]!);
    }

    let lastValid: [number, number] = points[firstValidIdx]!;
    let lastValidIndex = firstValidIdx;
    result.push(lastValid);

    for (let i = firstValidIdx + 1; i < points.length; i++) {
        if (points[i] !== null) {
            // 插值填充 lastValidIndex+1 到 i-1 之间的空缺
            const gap = i - lastValidIndex;
            for (let j = lastValidIndex + 1; j < i; j++) {
                const t = (j - lastValidIndex) / gap;
                result.push([
                    lastValid[0] + (points[i]![0] - lastValid[0]) * t,
                    lastValid[1] + (points[i]![1] - lastValid[1]) * t,
                ]);
            }
            result.push(points[i]!);
            lastValid = points[i]!;
            lastValidIndex = i;
        }
    }

    // 用最后一个有效点填充后面的空缺
    for (let i = lastValidIndex + 1; i < points.length; i++) {
        result.push(lastValid);
    }

    return result;
}

/**
 * 滑动窗口平均平滑
 */
function movingAverageSmooth(
    points: [number, number][],
    windowSize: number,
): [number, number][] {
    if (points.length <= windowSize) return points;

    const half = Math.floor(windowSize / 2);
    return points.map((_, i) => {
        const start = Math.max(0, i - half);
        const end = Math.min(points.length - 1, i + half);
        const count = end - start + 1;
        let sumX = 0;
        let sumY = 0;
        for (let j = start; j <= end; j++) {
            sumX += points[j][0];
            sumY += points[j][1];
        }
        return [sumX / count, sumY / count] as [number, number];
    });
}

/**
 * 从平滑轨迹中提取物理特征
 */
export function extractMetrics(
    smoothedPath: [number, number][],
    fps: number,
    videoHeight: number,
): TrajectoryMetrics {
    if (smoothedPath.length < 2) {
        return {
            verticalDisplacement: 0,
            horizontalDeviation: 0,
            trajectoryEfficiency: 0,
            averageLiftSpeed: 0,
            speedCurve: [],
            totalDuration: 0,
            frameCount: smoothedPath.length,
        };
    }

    // Y 坐标序列（注意：图像坐标系 Y 向下，杠铃上升时 Y 减小）
    const yValues = smoothedPath.map((p) => p[1]);
    const xValues = smoothedPath.map((p) => p[0]);

    // 垂直位移（归一化到视频高度）
    const maxY = Math.max(...yValues);
    const minY = Math.min(...yValues);
    const verticalDisplacement = (maxY - minY) / videoHeight;

    // 水平偏差（标准差，归一化）
    const meanX = xValues.reduce((a, b) => a + b, 0) / xValues.length;
    const horizontalDeviation = Math.sqrt(
        xValues.reduce((sum, x) => sum + (x - meanX) ** 2, 0) / xValues.length,
    ) / videoHeight;

    // 轨迹效率：理想直线距离 / 实际路径长度
    const startPoint = smoothedPath[0];
    const endPoint = smoothedPath[smoothedPath.length - 1];
    const idealDistance = Math.sqrt(
        (endPoint[0] - startPoint[0]) ** 2 + (endPoint[1] - startPoint[1]) ** 2,
    );
    let actualDistance = 0;
    for (let i = 1; i < smoothedPath.length; i++) {
        actualDistance += Math.sqrt(
            (smoothedPath[i][0] - smoothedPath[i - 1][0]) ** 2 +
            (smoothedPath[i][1] - smoothedPath[i - 1][1]) ** 2,
        );
    }
    const trajectoryEfficiency =
        actualDistance > 0 ? idealDistance / actualDistance : 0;

    // 速度曲线（px/帧 → px/s）
    const speedCurve: number[] = [];
    for (let i = 1; i < smoothedPath.length; i++) {
        const dist = Math.sqrt(
            (smoothedPath[i][0] - smoothedPath[i - 1][0]) ** 2 +
            (smoothedPath[i][1] - smoothedPath[i - 1][1]) ** 2,
        );
        speedCurve.push(dist * fps);
    }

    const totalDuration = smoothedPath.length / fps;
    const averageLiftSpeed =
        totalDuration > 0 ? (maxY - minY) / totalDuration : 0;

    return {
        verticalDisplacement,
        horizontalDeviation,
        trajectoryEfficiency: Math.round(trajectoryEfficiency * 100) / 100,
        averageLiftSpeed: Math.round(averageLiftSpeed * 100) / 100,
        speedCurve: speedCurve.map((s) => Math.round(s * 100) / 100),
        totalDuration: Math.round(totalDuration * 100) / 100,
        frameCount: smoothedPath.length,
    };
}
