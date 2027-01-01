import React, { useEffect, useRef } from "react";
import { UploadCloud } from "lucide-react";
import FileCard from "./FileCard";
import { XMarkIcon } from "@heroicons/react/24/outline";

interface FileUploadGlassProps {
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  multiple?: boolean;
  compact?: boolean;
  label?: string;
  uploadFile: () => Promise<boolean> | void;
  setOpen: any;
  fileInfos: any[] | null | undefined;
  isUploading?: boolean;
  uploadError?: string | null;
}

const FileUpload: React.FC<FileUploadGlassProps> = ({
  onFileChange,
  multiple = true,
  compact = true,
  fileInfos,
  uploadFile,
  setOpen,
  isUploading = false,
  uploadError = null,
  label = "Click or drag files here",
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const triggerFileInput = () => inputRef.current?.click();

  useEffect(() => {
    console.log("file infos changed : ", fileInfos);
  }, [fileInfos]);

  return (
    <div
      className={`z-50 w-full h-full flex flex-col justify-center items-center  rounded-[2rem] border border-white/20 
                  bg-white/10 backdrop-blur-lg shadow-[0_4px_30px_rgba(0,0,0,0.1)]
                  transition-all duration-300 ease-in-out hover:bg-white/20
                  ${compact ? "p-3" : "p-6"}`}
    >
      <div
        className={`w-8 h-8 p-1.5 text-red-500 absolute top-3 right-3 flex items-center justify-center ${
          isUploading ? "opacity-40 cursor-not-allowed" : "cursor-pointer"
        }`}
        onClick={() => {
          if (!isUploading) setOpen(false);
        }}
        title={isUploading ? "Upload in progress" : "Close"}
      >
        <XMarkIcon className="w-5 h-5" />
      </div>

      <div
        className={`grid overflow-y-auto pb-16 mt-5 place-items-center ${
          fileInfos?.length == 1 ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
        } gap-3`}
      >
        {fileInfos?.map((file, idx) => (
          <FileCard
            key={`${file.name}-${idx}`}
            showFade={true}
            name={file.name}
            logo={file.logo}
            firstFiveLines={file.firstFiveLines}
          />
        ))}
      </div>

      {isUploading && (
        <p className="absolute bottom-14 px-4 text-center text-[0.72rem] font-medium text-muted-foreground">
          Uploading &amp; indexing document for search...
        </p>
      )}
      {!isUploading && uploadError && (
        <p className="absolute bottom-14 px-4 text-center text-[0.72rem] font-medium text-red-600">
          {uploadError}
        </p>
      )}

      {fileInfos && fileInfos.length > 0 ? (
        <button
          type="button"
          disabled={isUploading}
          className={`absolute bottom-3 z-50 text-[0.7rem] px-3 py-2 rounded-[2rem] border border-black/20 
                  bg-white/70 backdrop-blur-lg shadow-[0_4px_30px_rgba(0,0,0,0.1)] transition ${
                    isUploading
                      ? "opacity-60 cursor-not-allowed"
                      : "cursor-pointer hover:bg-white/90"
                  }`}
          onClick={() => {
            if (!isUploading) uploadFile();
          }}
        >
          {isUploading ? "Uploading..." : "Upload Files"}
        </button>
      ) : (
        <div className="cursor-pointer" onClick={triggerFileInput}>
          <input
            ref={inputRef}
            type="file"
            multiple={multiple}
            onChange={onFileChange}
            className="hidden"
          />

          <div className="flex flex-col items-center justify-center text-black select-none">
            <UploadCloud size={40} className="mb-2 opacity-80" />
            <p className="text-sm font-medium text-black">{label}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileUpload;
