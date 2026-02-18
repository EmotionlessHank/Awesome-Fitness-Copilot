# Awesome Fitness Copilot

基于 AI 的专业硬拉动作分析平台。

## 项目简介
- **核心功能**：计算机视觉轨迹追踪、赛博朋克风格可视化、LLM 动作质量评估
- **技术栈**：Next.js 15, MediaPipe/Gemini, FFmpeg, Canvas
- **隐私保护**：MVP 阶段视频处理在本地运行

## 快速开始

### 1. 环境准备
确保已安装 Node.js 18+ 和 FFmpeg。

**FFmpeg 安装 (macOS):**
```bash
brew install ffmpeg
```

### 2. 安装依赖
```bash
npm install
```

### 3. 环境配置 (重要) ✨

本项目需要 Gemini API Key 才能运行。

1. 复制环境变量示例文件：
   ```bash
   cp .env.example .env.local
   ```

2. 打开 `.env.local` 文件，填入你的配置：
   ```env
   # 在 https://aistudio.google.com/app/apikey 获取 Key
   GEMINI_API_KEY=你的_API_Key_这里
   ```

### 4. 启动项目
```bash
npm run dev
```
访问 [http://localhost:3000](http://localhost:3000)

## 开发指南

- **/src/lib/ai**: AI Provider 实现 (Gemini)
- **/src/lib/video**: 视频处理核心 (FFmpeg/Canvas)
- **/src/app/api/process-video**: 核心业务流程
