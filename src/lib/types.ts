/**
 * 全局类型定义 — AI Fitness Copilot
 */

// ==================== 用户输入 ====================

export interface UserProfile {
  height: number;       // 身高 (cm)
  weight: number;       // 体重 (kg)
  age: number;          // 年龄
  exercise: string;     // 训练动作（MVP: "deadlift"）
  loadWeight: number;   // 负重
  loadUnit: 'kg' | 'lbs';
}

// ==================== 杠铃检测 ====================

/** 单帧杠铃检测结果 */
export interface BarbellDetection {
  frameIndex: number;
  timestamp: number;          // 秒
  detected: boolean;
  /** Bounding box [ymin, xmin, ymax, xmax]，归一化到 0-1000 */
  boundingBox: [number, number, number, number] | null;
  /** 杠铃中心点 [x, y]，像素坐标 */
  center: [number, number] | null;
  confidence: 'high' | 'medium' | 'low';
}

/** 完整轨迹数据（所有帧） */
export interface TrajectoryData {
  detections: BarbellDetection[];
  /** 平滑后的中心点序列 [x, y][] */
  smoothedPath: [number, number][];
  videoWidth: number;
  videoHeight: number;
  fps: number;
  totalFrames: number;
  duration: number;   // 秒
}

// ==================== 轨迹特征 ====================

export interface TrajectoryMetrics {
  /** 杠铃总垂直位移（归一化到身高比例） */
  verticalDisplacement: number;
  /** 水平偏差标准差（越小越好） */
  horizontalDeviation: number;
  /** 轨迹效率：理想直线 / 实际路径长度 */
  trajectoryEfficiency: number;
  /** 平均上升速度 (px/s) */
  averageLiftSpeed: number;
  /** 分段速度曲线 */
  speedCurve: number[];
  /** 总时长 (秒) */
  totalDuration: number;
  /** 分析帧数 */
  frameCount: number;
}

// ==================== AI 分析报告 ====================

export interface AnalysisReport {
  overallScore: {
    score: number;        // 0-100
    grade: 'S' | 'A' | 'B' | 'C' | 'D';
    summary: string;
    improvements: string[];
  };
  diagnosis: DiagnosisItem[];
  intensityAnalysis: {
    level: 'beginner' | 'intermediate' | 'advanced' | 'elite';
    percentile: number;    // 0-100
    strengthStandard: string;
    recommendation: string;
  };
}

export interface DiagnosisItem {
  issue: string;
  severity: 'high' | 'medium' | 'low';
  description: string;
  correction: string;
}

// ==================== 处理状态 ====================

export type ProcessingStep =
  | 'uploading'
  | 'extracting-frames'
  | 'detecting-barbell'
  | 'computing-trajectory'
  | 'rendering-video'
  | 'analyzing'
  | 'complete'
  | 'error';

export interface ProcessingProgress {
  step: ProcessingStep;
  progress: number;   // 0-100
  message: string;
}

// ==================== API 请求 / 响应 ====================

export interface ProcessVideoRequest {
  userProfile: UserProfile;
}

export interface ProcessVideoResponse {
  trajectoryVideoUrl: string;
  report: AnalysisReport;
  trajectoryMetrics: TrajectoryMetrics;
}
