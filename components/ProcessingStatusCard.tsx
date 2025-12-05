
import React from 'react';
import { Loader2, CheckCircle, FileText, Download, XCircle, Info, FileType, ArrowRight, BrainCircuit } from 'lucide-react';
import { ProcessingState, ProcessingStatus } from '../types';

interface ProcessingStatusCardProps {
  state: ProcessingState;
  onDownload: () => void;
  onReset: () => void;
}

export const ProcessingStatusCard: React.FC<ProcessingStatusCardProps> = ({ state, onDownload, onReset }) => {
  
  // Use progress directly from state if available, otherwise fallback to defaults
  const currentProgress = state.progress > 0 ? state.progress : 0;
  
  const isProcessing = state.status !== ProcessingStatus.COMPLETED && state.status !== ProcessingStatus.ERROR && state.status !== ProcessingStatus.LEGACY_DOC_DETECTED;

  // Render Logic for Legacy Doc Instructions
  if (state.status === ProcessingStatus.LEGACY_DOC_DETECTED) {
    return (
      <div className="bg-amber-50 rounded-xl border border-amber-100 p-4 animate-in fade-in slide-in-from-bottom-2">
        <div className="flex items-start gap-3">
          <FileType size={20} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
             <h4 className="text-sm font-bold text-gray-900 mb-1">Định dạng cũ (.doc)</h4>
             <p className="text-xs text-gray-600 mb-3 leading-relaxed">
                Không hỗ trợ xử lý trực tiếp Binary file. Vui lòng mở bằng Word và lưu lại dưới dạng <strong>.docx</strong>.
             </p>
             <button
                onClick={onReset}
                className="w-full py-2 rounded-lg text-xs font-bold text-amber-700 bg-white border border-amber-200 hover:bg-amber-50 transition-colors"
            >
                Đã hiểu, quay lại
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Error State
  if (state.status === ProcessingStatus.ERROR) {
    return (
        <div className="bg-red-50 rounded-xl border border-red-100 p-4 flex flex-col gap-3 animate-in zoom-in-95">
             <div className="flex items-center gap-3">
                <XCircle size={20} className="text-red-500 shrink-0" />
                <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-gray-900">Lỗi xử lý</h3>
                    <p className="text-xs text-gray-500 truncate">{state.errorMessage || "Lỗi không xác định"}</p>
                </div>
             </div>
             <button
              onClick={onReset}
              className="w-full py-2 rounded-lg text-xs text-white bg-red-600 hover:bg-red-700 font-bold transition-colors"
            >
              Thử lại
            </button>
        </div>
    );
  }

  // Processing & Completed State
  return (
    <div className="w-full animate-in fade-in slide-in-from-bottom-2">
      
      {/* Status Bar */}
      <div className="flex items-center gap-3 mb-4">
        <div className={`p-2 rounded-lg shrink-0 ${state.status === ProcessingStatus.COMPLETED ? 'bg-green-100 text-green-600' : 'bg-indigo-50 text-indigo-600'}`}>
          {state.status === ProcessingStatus.COMPLETED ? <CheckCircle size={18} /> : <Loader2 size={18} className={isProcessing ? "animate-spin" : ""} />}
        </div>
        
        <div className="flex-1 min-w-0">
           <div className="flex justify-between items-center mb-1.5">
                <h4 className="font-bold text-gray-800 text-sm truncate pr-2">
                    {state.fileName}
                </h4>
                <span className="text-[10px] font-bold text-gray-400 shrink-0 bg-gray-50 px-1.5 py-0.5 rounded">{currentProgress}%</span>
           </div>
           
           <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-500 ease-out rounded-full relative ${state.status === ProcessingStatus.COMPLETED ? 'bg-green-500' : 'bg-indigo-500'}`}
                    style={{ width: `${currentProgress}%` }}
                  ></div>
           </div>
        </div>
      </div>

      {/* Action Area */}
      <div>
          {state.status === ProcessingStatus.COMPLETED ? (
            <div className="flex gap-2">
                <button
                onClick={onReset}
                className="px-3 py-2 rounded-lg text-xs text-gray-600 bg-gray-50 hover:bg-gray-100 font-bold border border-gray-200 transition-colors"
                >
                Quay lại
                </button>
                <button
                onClick={onDownload}
                className="flex-1 px-3 py-2 rounded-lg text-xs text-white bg-indigo-600 hover:bg-indigo-700 font-bold shadow-md shadow-indigo-500/20 transition-all flex items-center justify-center gap-2"
                >
                <Download size={14} />
                Tải xuống kết quả
                </button>
            </div>
          ) : (
             <div className="flex items-center justify-center py-2">
                 <p className="text-xs text-indigo-600 font-medium animate-pulse flex items-center gap-2">
                    <BrainCircuit size={12} />
                    {state.status === ProcessingStatus.READING && "Đang đọc file..."}
                    {state.status === ProcessingStatus.ANALYZING && "Đang quét công thức..."}
                    {state.status === ProcessingStatus.CONVERTING && `AI đang chuyển đổi (${Math.round((currentProgress - 30) / 0.6)}%)...`}
                    {state.status === ProcessingStatus.REBUILDING && "Đang đóng gói file..."}
                 </p>
             </div>
          )}
      </div>
    </div>
  );
};
