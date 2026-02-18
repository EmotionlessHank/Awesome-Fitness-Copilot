/**
 * AI Provider 抽象接口
 *
 * 可扩展架构：一期实现 Gemini，后续可无缝接入 OpenAI / DeepSeek 等
 */

import type {
    AnalysisReport,
    BarbellDetection,
    TrajectoryMetrics,
    UserProfile,
} from '../types';

/** AI Provider 抽象接口 */
export interface AIProvider {
    readonly name: string;

    /**
     * Detect barbell in a single frame (Legacy, optional)
     */
    detectBarbell?(
        imageBuffer: Buffer,
        frameIndex: number,
        timestamp: number,
    ): Promise<BarbellDetection>;

    /**
     * Detect barbell trajectory from video file (Native Video)
     */
    detectBarbellTrajectory(videoPath: string): Promise<BarbellDetection[]>;

    /**
     * 基于整段视频 + 轨迹特征分析动作质量
     * @param videoPath - 视频文件路径
     * @param metrics - 轨迹物理特征
     * @param userProfile - 用户基本信息
     * @returns 结构化分析报告
     */
    analyzeMovement(
        videoPath: string,
        metrics: TrajectoryMetrics,
        userProfile: UserProfile,
    ): Promise<AnalysisReport>;
}

/**
 * 创建 AI Provider 实例
 *
 * 通过环境变量 AI_PROVIDER 切换（默认 gemini）
 */
export async function createAIProvider(): Promise<AIProvider> {
    const providerName = process.env.AI_PROVIDER || 'gemini';

    switch (providerName) {
        case 'gemini': {
            const { GeminiProvider } = await import('./gemini');
            return new GeminiProvider();
        }
        default:
            throw new Error(
                `Unsupported AI provider: "${providerName}". Supported: gemini`,
            );
    }
}
