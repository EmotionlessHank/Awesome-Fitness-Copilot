'use client';

import { useState } from 'react';

interface VideoUploaderProps {
    onUpload: (file: File) => void;
    isProcessing: boolean;
}

export function VideoUploader({ onUpload, isProcessing }: VideoUploaderProps) {
    const [dragActive, setDragActive] = useState(false);
    const [file, setFile] = useState<File | null>(null);

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
        }
    };

    const handleFile = (file: File) => {
        if (file.type.startsWith('video/')) {
            setFile(file);
        } else {
            alert('⚠️ 请上传视频文件');
        }
    };

    const handleSubmit = () => {
        if (file) onUpload(file);
    };

    return (
        <div className="cyber-card p-8 rounded-xl w-full max-w-xl mx-auto text-center">
            <div
                className={`border-2 border-dashed rounded-lg p-10 transition-all duration-300
          ${dragActive ? 'border-[var(--neon-green)] bg-[rgba(0,255,65,0.05)]' : 'border-gray-700 bg-[rgba(255,255,255,0.02)]'}
        `}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
            >
                {!file ? (
                    <div className="flex flex-col items-center">
                        <svg className="w-12 h-12 mb-4 text-[var(--neon-blue)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                        </svg>
                        <p className="text-lg font-medium mb-1">拖拽视频到此处</p>
                        <p className="text-sm text-[var(--text-secondary)] mb-4">或者点击选择 (建议 ≤ 30s)</p>
                        <label className="bg-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.2)] text-white font-bold py-2 px-6 rounded cursor-pointer transition-colors">
                            选择文件
                            <input type="file" className="hidden" accept="video/*" onChange={handleChange} />
                        </label>
                    </div>
                ) : (
                    <div className="flex flex-col items-center">
                        <svg className="w-12 h-12 mb-4 text-[var(--neon-green)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <p className="text-lg font-medium mb-2">{file.name}</p>
                        <p className="text-sm text-[var(--text-secondary)] mb-6">{(file.size / 1024 / 1024).toFixed(1)} MB</p>

                        <div className="flex gap-4">
                            <button
                                onClick={() => setFile(null)}
                                className="text-sm text-[var(--text-secondary)] hover:text-white underline"
                            >
                                重新选择
                            </button>
                            <button
                                onClick={handleSubmit}
                                disabled={isProcessing}
                                className="bg-[var(--neon-green)] text-black font-bold py-2 px-8 rounded shadow-[0_0_15px_rgba(0,255,65,0.4)] hover:shadow-[0_0_25px_rgba(0,255,65,0.6)] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                            >
                                {isProcessing ? '处理中...' : '开始分析'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
