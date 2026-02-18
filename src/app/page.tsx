'use client';

import { ResultView } from '@/components/ResultView';
import { VideoUploader } from '@/components/VideoUploader';
import type { ProcessVideoResponse, UserProfile } from '@/lib/types';
import { useState } from 'react';

export default function Home() {
  const [step, setStep] = useState<'onboarding' | 'processing' | 'result'>('onboarding');
  const [userProfile, setUserProfile] = useState<UserProfile>({
    height: 175,
    weight: 75,
    age: 28,
    exercise: 'deadlift',
    loadWeight: 60,
    loadUnit: 'kg'
  });
  const [processingStatus, setProcessingStatus] = useState<string>('');
  const [result, setResult] = useState<ProcessVideoResponse | null>(null);

  const handleUpload = async (file: File) => {
    setStep('processing');
    setProcessingStatus('正在上传视频...');

    try {
      const formData = new FormData();
      formData.append('video', file);
      formData.append('userProfile', JSON.stringify(userProfile));

      setProcessingStatus('AI 正在逐帧分析杠铃轨迹... (可能需要 1-2 分钟)');

      const res = await fetch('/api/process-video', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        throw new Error('API request failed');
      }

      const data: ProcessVideoResponse = await res.json();
      setResult(data);
      setStep('result');
    } catch (error) {
      console.error(error);
      alert('分析失败，请重试');
      setStep('onboarding');
    }
  };

  return (
    <main className="min-h-screen p-8 pb-20">
      <div className="container">

        {/* Header */}
        <header className="mb-12 text-center">
          <h1 className="text-4xl font-black mb-2 neon-glow-green text-[var(--neon-green)] tracking-tighter">
            AI FITNESS COPILOT
          </h1>
          <p className="text-[var(--text-secondary)]">
            基于计算机视觉与 LLM 的专业力量训练分析
          </p>
        </header>

        {/* Content */}
        {step === 'onboarding' && (
          <div className="space-y-8 animate-fade-in">
            {/* 简单的用户信息表单 (MVP) */}
            <div className="cyber-card p-6 max-w-xl mx-auto rounded-xl">
              <h2 className="text-xl font-bold mb-4 border-b border-white/10 pb-2">基础数据录入</h2>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">身高 (cm)</label>
                  <input
                    type="number"
                    value={userProfile.height}
                    onChange={(e) => setUserProfile({ ...userProfile, height: Number(e.target.value) })}
                    className="w-full bg-black/30 border border-white/20 rounded p-2 text-white focus:border-[var(--neon-green)] outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">体重 (kg)</label>
                  <input
                    type="number"
                    value={userProfile.weight}
                    onChange={(e) => setUserProfile({ ...userProfile, weight: Number(e.target.value) })}
                    className="w-full bg-black/30 border border-white/20 rounded p-2 text-white focus:border-[var(--neon-green)] outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">年龄</label>
                  <input
                    type="number"
                    value={userProfile.age}
                    onChange={(e) => setUserProfile({ ...userProfile, age: Number(e.target.value) })}
                    className="w-full bg-black/30 border border-white/20 rounded p-2 text-white focus:border-[var(--neon-green)] outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-secondary)] mb-1">负重 (kg)</label>
                  <input
                    type="number"
                    value={userProfile.loadWeight}
                    onChange={(e) => setUserProfile({ ...userProfile, loadWeight: Number(e.target.value) })}
                    className="w-full bg-black/30 border border-white/20 rounded p-2 text-white focus:border-[var(--neon-green)] outline-none transition-colors"
                  />
                </div>
              </div>
            </div>

            <VideoUploader
              onUpload={handleUpload}
              isProcessing={false}
            />
          </div>
        )}

        {step === 'processing' && (
          <div className="text-center py-20 animate-fade-in">
            <div className="cyber-spinner mx-auto mb-8"></div>
            <h3 className="text-2xl font-bold mb-2">正在处理视频</h3>
            <p className="text-[var(--text-secondary)] animate-pulse">{processingStatus}</p>
            <div className="mt-8 max-w-md mx-auto h-1 bg-gray-800 rounded overflow-hidden">
              <div className="h-full bg-[var(--neon-green)] w-1/3 animate-[loading_2s_infinite]"></div>
            </div>
            <p className="mt-4 text-xs text-gray-500">仅使用本地 CPU 处理，请耐心等待...</p>
          </div>
        )}

        {step === 'result' && result && (
          <ResultView
            videoUrl={result.trajectoryVideoUrl}
            report={result.report}
            metrics={result.trajectoryMetrics}
            onRetry={() => setStep('onboarding')}
          />
        )}

      </div>

      {/* Footer */}
      <footer className="fixed bottom-4 w-full text-center text-xs text-gray-600 pointer-events-none">
        POWERED BY GEMINI 2.0 FLASH & FFmpeg
      </footer>
    </main>
  );
}
