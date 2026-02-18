import { AnalysisReport, TrajectoryMetrics } from '@/lib/types';

interface ResultViewProps {
    videoUrl: string;
    report: AnalysisReport;
    metrics: TrajectoryMetrics;
    onRetry: () => void;
}

export function ResultView({ videoUrl, report, metrics, onRetry }: ResultViewProps) {
    const { overallScore, diagnosis, intensityAnalysis } = report;

    return (
        <div className="animate-fade-in space-y-8">
            {/* 顶部：视频 + 评分 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

                {/* 左侧：视频播放器 */}
                <div className="cyber-card p-4 rounded-xl flex items-center justify-center bg-black/50 aspect-video relative overflow-hidden group">
                    <video
                        src={videoUrl}
                        controls
                        className="w-full h-full object-contain rounded-lg"
                        autoPlay
                        loop
                        playsInline
                    />
                    <div className="absolute top-4 left-4 bg-black/70 px-3 py-1 rounded text-xs text-[var(--neon-green)] border border-[var(--neon-green)] backdrop-blur">
                        轨迹追踪 ON
                    </div>
                </div>

                {/* 右侧：总评分 */}
                <div className="cyber-card p-8 rounded-xl flex flex-col justify-center relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--neon-blue)] rounded-full blur-[80px] opacity-20 pointer-events-none"></div>

                    <h2 className="text-sm text-[var(--text-secondary)] uppercase tracking-widest mb-2">动作质量评分</h2>

                    <div className="flex items-baseline gap-4 mb-6">
                        <span className="text-8xl font-black text-[var(--neon-green)] neon-glow-green leading-none">
                            {overallScore.score}
                        </span>
                        <span className="text-4xl font-bold text-white/80">/ 100</span>
                        <span className={`text-2xl font-bold ml-auto px-4 py-1 rounded border ${overallScore.grade === 'S' || overallScore.grade === 'A' ? 'border-[var(--neon-green)] text-[var(--neon-green)]'
                                : 'border-yellow-500 text-yellow-500'
                            }`}>
                            {overallScore.grade} 级
                        </span>
                    </div>

                    <p className="text-lg text-white mb-6 border-l-4 border-[var(--neon-blue)] pl-4">
                        {overallScore.summary}
                    </p>

                    <div className="space-y-2">
                        <h3 className="text-sm text-[var(--text-secondary)]">改进建议：</h3>
                        <ul className="list-disc list-inside space-y-1 text-sm text-[var(--text-primary)]">
                            {overallScore.improvements.map((imp, idx) => (
                                <li key={idx}>{imp}</li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>

            {/* 底部：详细报告 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                {/* 问题诊断 */}
                <div className="cyber-card p-6 rounded-xl">
                    <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                        <span className="w-2 h-6 bg-[var(--neon-pink)] rounded-full"></span>
                        动作诊断
                    </h3>
                    <div className="space-y-4">
                        {diagnosis.map((item, idx) => (
                            <div key={idx} className="bg-white/5 p-4 rounded border-l-2 border-[var(--neon-pink)]">
                                <div className="flex justify-between items-start mb-2">
                                    <span className="font-bold text-lg">{item.issue}</span>
                                    <span className={`text-xs px-2 py-0.5 rounded uppercase ${item.severity === 'high' ? 'bg-red-500/20 text-red-400' : 'bg-yellow-500/20 text-yellow-400'
                                        }`}>
                                        {item.severity} Risk
                                    </span>
                                </div>
                                <p className="text-sm text-[var(--text-secondary)] mb-2">{item.description}</p>
                                <p className="text-sm text-[var(--neon-green)]">💡 矫正：{item.correction}</p>
                            </div>
                        ))}
                        {diagnosis.length === 0 && (
                            <p className="text-[var(--text-secondary)] italic">未发现明显动作问题，继续保持！</p>
                        )}
                    </div>
                </div>

                {/* 数据面板 */}
                <div className="cyber-card p-6 rounded-xl">
                    <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                        <span className="w-2 h-6 bg-[var(--neon-blue)] rounded-full"></span>
                        数据分析
                    </h3>

                    <div className="grid grid-cols-2 gap-4 mb-6">
                        <div className="bg-white/5 p-4 rounded text-center">
                            <div className="text-xs text-[var(--text-secondary)] mb-1">轨迹效率</div>
                            <div className="text-2xl font-mono text-[var(--neon-blue)]">
                                {(metrics.trajectoryEfficiency * 100).toFixed(0)}%
                            </div>
                        </div>
                        <div className="bg-white/5 p-4 rounded text-center">
                            <div className="text-xs text-[var(--text-secondary)] mb-1">水平偏差</div>
                            <div className="text-2xl font-mono text-[var(--neon-blue)]">
                                {(metrics.horizontalDeviation * 100).toFixed(1)}%
                            </div>
                        </div>
                        <div className="bg-white/5 p-4 rounded text-center">
                            <div className="text-xs text-[var(--text-secondary)] mb-1">平均速度</div>
                            <div className="text-2xl font-mono text-[var(--neon-blue)]">
                                {metrics.averageLiftSpeed.toFixed(2)} m/s
                            </div>
                        </div>
                        <div className="bg-white/5 p-4 rounded text-center">
                            <div className="text-xs text-[var(--text-secondary)] mb-1">总耗时</div>
                            <div className="text-2xl font-mono text-[var(--neon-blue)]">
                                {metrics.totalDuration.toFixed(1)} s
                            </div>
                        </div>
                    </div>

                    <div className="border-t border-white/10 pt-4">
                        <h4 className="text-sm font-bold mb-2">强度评估 ({intensityAnalysis.level})</h4>
                        <p className="text-sm text-[var(--text-secondary)] mb-1">
                            击败了同级别 {intensityAnalysis.percentile}% 的训练者
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] bg-white/5 p-2 rounded">
                            {intensityAnalysis.recommendation}
                        </p>
                    </div>
                </div>
            </div>

            <div className="text-center pt-8">
                <button
                    onClick={onRetry}
                    className="border border-[var(--text-secondary)] text-[var(--text-secondary)] hover:text-white hover:border-white px-8 py-3 rounded transition-colors"
                >
                    分析另一个视频
                </button>
            </div>
        </div>
    );
}
