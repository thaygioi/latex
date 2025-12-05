import React, { useCallback } from 'react';
import { Upload, FileText, FileType, FileCode } from 'lucide-react';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  disabled: boolean;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect, disabled }) => {
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (disabled) return;
      
      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
        const file = files[0];
        // Accept docx and doc files, and xml
        if (
            file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" || 
            file.type === "application/msword" ||
            file.type === "text/xml" ||
            file.name.endsWith('.docx') ||
            file.name.endsWith('.doc') ||
            file.name.endsWith('.xml')
        ) {
          onFileSelect(file);
        } else {
            alert("Vui lòng tải lên tài liệu Word hợp lệ (.docx, .doc hoặc .xml)");
        }
      }
    },
    [onFileSelect, disabled]
  );

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      className={`relative group border-2 border-dashed rounded-xl transition-all duration-300 ease-out overflow-hidden
        ${disabled
          ? 'border-gray-200 bg-gray-50 cursor-not-allowed opacity-60'
          : 'border-indigo-200 bg-white hover:border-indigo-500 hover:shadow-lg hover:shadow-indigo-500/10 cursor-pointer'
        }`}
    >
      <input
        type="file"
        id="file-upload"
        accept=".docx,.doc,.xml,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword,text/xml"
        className="hidden"
        onChange={handleChange}
        disabled={disabled}
      />
      
      <label htmlFor="file-upload" className="relative z-10 flex flex-row items-center p-4 w-full h-full cursor-pointer gap-5">
        
        {/* Left Icon */}
        <div className={`p-3 rounded-lg shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 ${disabled ? 'bg-gray-100 text-gray-400' : 'bg-indigo-50 text-indigo-600'}`}>
          <Upload size={24} strokeWidth={2} />
        </div>
        
        {/* Middle Text */}
        <div className="flex-1 text-left min-w-0">
            <h3 className={`text-base font-bold truncate ${disabled ? 'text-gray-400' : 'text-gray-800'}`}>
            Tải lên tài liệu Word
            </h3>
            <p className="text-gray-500 text-sm truncate opacity-80">
            Kéo thả hoặc nhấn để chọn file
            </p>
        </div>

        {/* Right Badges (Desktop) */}
        <div className="hidden sm:flex items-center gap-2 opacity-80">
            <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-blue-50 text-blue-700 text-[10px] font-bold border border-blue-100 uppercase tracking-wide">
                DOCX
            </div>
            <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-orange-50 text-orange-700 text-[10px] font-bold border border-orange-100 uppercase tracking-wide">
                DOC
            </div>
             <div className="flex items-center gap-1 px-2 py-1 rounded-md bg-gray-100 text-gray-700 text-[10px] font-bold border border-gray-200 uppercase tracking-wide">
                XML
            </div>
        </div>
      </label>

      {/* Decorative background blob */}
      {!disabled && (
        <div className="absolute top-1/2 left-0 -translate-y-1/2 w-48 h-full bg-gradient-to-r from-indigo-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
      )}
    </div>
  );
};