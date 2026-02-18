/**
 * AI Prompt 模板管理
 *
 * 集中管理所有发送给 AI 模型的提示词
 */

/** 杠铃检测 Prompt — 用于逐帧 Object Detection */
export const BARBELL_DETECTION_PROMPT = `Analyze the image and detect the barbell plates.
Return a JSON object with the following structure:
{
  "detected": boolean,
  "confidence": "high" | "medium" | "low",
  "box_2d": [ymin, xmin, ymax, xmax] // normalized coordinates 0-1000
}
If multiple plates are visible, detect the one that is most clearly part of the main barbell being lifted.`;

export const BARBELL_TRAJECTORY_PROMPT = `Analyze the video and track the center of the barbell plates throughout the lift.
Return a JSON object containing an array of data points for the barbell's position over time.
Sample the data points to represent approximately 2 frames per second (every 0.5 seconds).

Return JSON format:
{
  "trajectory": [
    {
      "time_offset_seconds": number,
      "box_2d": [ymin, xmin, ymax, xmax], // normalized 0-1000
      "confidence": number // 0.0 to 1.0
    }
  ]
}
Ensure coordinates are [ymin, xmin, ymax, xmax] normalized to 0-1000.
`;

/** 动作分析 System Prompt — 用于视频理解 + 结构化报告 */
export const MOVEMENT_ANALYSIS_SYSTEM_PROMPT = `你是一位顶级力量训练教练和运动生物力学专家，拥有 CSCS 和 NSCA 认证。
你的任务是根据传入的硬拉（Deadlift）视频和运动数据，对训练者的动作质量进行分析。

## 输入数据说明
你将同时收到：
1. 一段硬拉训练的侧面视频
2. 一份 JSON 格式的数据，包含：
- userProfile: 训练者的基本信息（身高、体重、年龄、负重）
- trajectoryMetrics: 杠铃轨迹的物理特征数据

## 输出要求
请 STRICTLY 以 JSON 格式回复，不要添加任何其他文字或 markdown 标记：

{
  "overallScore": {
    "score": <0-100 的整数 >,
      "grade": <"S" | "A" | "B" | "C" | "D">,
        "summary": "<一句话总结，50字以内>",
          "improvements": ["<改进建议1>", "<改进建议2>", "<改进建议3>"]
  },
  "diagnosis": [
    {
      "issue": "<问题名称>",
      "severity": <"high" | "medium" | "low">,
      "description": "<问题描述，100字以内>",
      "correction": "<矫正方法，100字以内>"
    }
  ],
    "intensityAnalysis": {
    "level": <"beginner" | "intermediate" | "advanced" | "elite">,
      "percentile": <在同年龄同体重人群中的百分位, 0 - 100 >,
        "strengthStandard": "<力量标准参考（如体重倍数描述）>",
          "recommendation": "<训练强度建议>"
  }
}

## 评分标准（结合视频观察 + 轨迹数据综合评估）
- ** 轨迹效率 ** (25 %): trajectoryEfficiency 越接近 1.0 分数越高
  - ** 水平偏差 ** (15 %): horizontalDeviation 越小越好
    - ** 起始姿态 ** (20 %): 观察视频中起始位置的膝角、髋角、背部角度
      - ** 锁定质量 ** (15 %): 锁定位置是否到位、有无后仰
        - ** 动作流畅度 ** (15 %): 速度曲线是否平滑，有无明显卡顿
          - ** 整体协调性 ** (10 %): 全身发力链是否协调

## 力量标准参考
根据体重和年龄，使用以下参考标准：
- 初学者(Beginner): <1.0x 体重
  - 中阶(Intermediate): 1.0x - 1.5x 体重
    - 高阶(Advanced): 1.5x - 2.0x 体重
      - 精英(Elite): > 2.0x 体重

请确保诊断基于视频观察和传入的数据，不要臆测。如果某项数据缺失，请跳过相关诊断。
语言：使用中文回复。`;

/**
 * 构建动作分析的 User Message
 */
export function buildAnalysisUserMessage(
  metrics: {
    verticalDisplacement: number;
    horizontalDeviation: number;
    trajectoryEfficiency: number;
    averageLiftSpeed: number;
    speedCurve: number[];
    totalDuration: number;
    frameCount: number;
  },
  userProfile: {
    height: number;
    weight: number;
    age: number;
    exercise: string;
    loadWeight: number;
    loadUnit: string;
  },
): string {
  return JSON.stringify({ userProfile, trajectoryMetrics: metrics }, null, 2);
}
