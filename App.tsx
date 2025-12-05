
import React, { useState, useEffect } from 'react';
import { FileUpload } from './components/FileUpload';
import { ProcessingStatusCard } from './components/ProcessingStatusCard';
import { ProcessingState, ProcessingStatus } from './types';
import { processDocxFile } from './services/docxProcessor';
import saveAs from 'file-saver';
import { Sparkles, KeyRound } from 'lucide-react';

const INITIAL_STATE: ProcessingState = {
  status: ProcessingStatus.IDLE,
  progress: 0,
  fileName: null,
  fileSize: null,
  totalMatches: 0,
  processedCount: 0,
  downloadUrl: null,
  errorMessage: null,
};

export default function App() {
  const [state, setState] = useState<ProcessingState>(INITIAL_STATE);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [apiKey, setApiKey] = useState<string>('');

  // Load API Key from local storage on mount
  useEffect(() => {
    const savedKey = localStorage.getItem('gemini_api_key');
    if (savedKey) {
      setApiKey(savedKey);
    }
  }, []);

  const handleApiKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newKey = e.target.value;
    setApiKey(newKey);
    localStorage.setItem('gemini_api_key', newKey);
  };

  const handleFileSelect = async (file: File) => {
    if (!apiKey.trim()) {
        alert("Vui lòng nhập Gemini API Key để bắt đầu.");
        return;
    }

    setState({
      ...INITIAL_STATE,
      status: ProcessingStatus.READING,
      progress: 5,
      fileName: file.name,
      fileSize: file.size,
    });

    try {
      const processedBlob = await processDocxFile(file, apiKey, (status, progress) => {
        let mappedStatus = ProcessingStatus.READING;
        let visualProgress = 0;

        // Map internal status to UI status and calculate continuous progress curve
        if (status === 'READING_FILE') {
             mappedStatus = ProcessingStatus.READING;
             visualProgress = 10;
        } else if (status === 'ANALYZING_CONTENT') {
             mappedStatus = ProcessingStatus.ANALYZING;
             visualProgress = 25;
        } else if (status === 'CONVERTING_AI') {
             mappedStatus = ProcessingStatus.CONVERTING;
             // Scale AI conversion (0-100) to fit into the 30% -> 90% range of total progress
             const p = progress || 0;
             visualProgress = 30 + (p * 0.6);
        } else if (status === 'REBUILDING_DOC') {
             mappedStatus = ProcessingStatus.REBUILDING;
             visualProgress = 95;
        }
        
        setState(prev => ({ 
            ...prev, 
            status: mappedStatus,
            progress: Math.floor(visualProgress) 
        }));
      });

      setResultBlob(processedBlob);
      setState(prev => ({ ...prev, status: ProcessingStatus.COMPLETED, progress: 100 }));
    } catch (error: any) {
      const errorMessage = error.message || (typeof error === 'string' ? error : "");

      // Xử lý trường hợp file doc cũ một cách nhẹ nhàng
      if (
          errorMessage === 'LEGACY_DOC_DETECTED' || 
          errorMessage.includes('LEGACY_DOC_DETECTED')
      ) {
        setState(prev => ({
            ...prev,
            status: ProcessingStatus.LEGACY_DOC_DETECTED,
            errorMessage: null
        }));
      } else {
        console.error("Processing error:", error);
        
        setState(prev => ({
            ...prev,
            status: ProcessingStatus.ERROR,
            errorMessage: errorMessage || "Không thể xử lý tài liệu."
        }));
      }
    }
  };

  const handleDownload = () => {
    if (resultBlob && state.fileName) {
      const newName = state.fileName.replace('.docx', '_converted.docx');
      saveAs(resultBlob, newName);
    }
  };

  const handleReset = () => {
    setState(INITIAL_STATE);
    setResultBlob(null);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 font-sans text-gray-800">
      
      {/* Background Ambience */}
      <div className="fixed inset-0 -z-10 bg-slate-50">
         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-indigo-200/40 rounded-full blur-[120px]"></div>
      </div>

      {/* Main Compact Card */}
      <div className="w-full max-w-[480px] bg-white/80 backdrop-blur-xl border border-white/50 shadow-2xl shadow-indigo-500/10 rounded-2xl overflow-hidden transition-all duration-500">
        
        {/* Compact Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white/50">
            <div className="flex items-center gap-2">
                <div className="bg-indigo-600 p-1.5 rounded-lg text-white shadow-sm">
                    <Sparkles size={16} fill="currentColor" className="text-white" />
                </div>
                <h1 className="text-base font-bold text-gray-800 tracking-tight">Latex To Math</h1>
            </div>
            <div className="flex items-center gap-2">
                 <span className="text-[10px] font-bold px-2 py-0.5 bg-green-100 text-green-700 rounded-full border border-green-200">
                    GEMINI AI
                 </span>
            </div>
        </div>

        {/* Content Body */}
        <div className="p-6">
            {state.status === ProcessingStatus.IDLE ? (
                <div className="animate-in fade-in zoom-in-95 duration-300">
                    <div className="text-center mb-6">
                        <h2 className="text-lg font-bold text-gray-900">Công cụ chuyển đổi Latex sang Math</h2>
                        <p className="text-xs text-gray-500 mt-1">Giữ nguyên định dạng Word, chỉ đổi công thức.</p>
                    </div>

                    {/* API Key Input */}
                    <div className="mb-4 relative">
                        <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-gray-400">
                            <KeyRound size={14} />
                        </div>
                        <input 
                            type="password"
                            placeholder="Nhập Gemini API Key của bạn..."
                            value={apiKey}
                            onChange={handleApiKeyChange}
                            className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all outline-none"
                        />
                         <div className="mt-1 flex justify-end">
                            <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-[10px] text-indigo-500 hover:text-indigo-700 font-medium">
                                Lấy API Key tại đây
                            </a>
                        </div>
                    </div>

                    <FileUpload onFileSelect={handleFileSelect} disabled={false} />
                </div>
            ) : (
                <ProcessingStatusCard 
                    state={state} 
                    onDownload={handleDownload} 
                    onReset={handleReset} 
                />
            )}
        </div>

        {/* Ultra-compact Footer */}
        {state.status === ProcessingStatus.IDLE && (
            <div className="px-6 py-3 bg-gray-50/50 border-t border-gray-100 text-[10px] text-center font-medium flex flex-col gap-1">
                <p className="text-gray-400">Hỗ trợ .docx, .doc (Word 97-2003) & .xml</p>
                <p className="text-indigo-600 font-semibold">Phát triển tháng 12/2025. Thầy Giới - 0972.300.864</p>
            </div>
        )}
      </div>
    </div>
  );
}
