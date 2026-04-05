import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { v4 as uuidv4 } from 'uuid';
import sha256 from 'js-sha256';
import { Upload, FileAudio, CheckCircle, XCircle, Loader2, AlertCircle } from 'lucide-react';
import api from '../../api/axios';
import useStore from '../../store/useStore';
import useUploadProgress from '../../hooks/useUploadProgress';

const CHUNK_SIZE = 5 * 1024 * 1024;
const FILE_HASH_SLICE = 4 * 1024 * 1024;
const ACCEPTED_FORMATS = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/flac', 'audio/mp4', 'audio/webm', 'audio/aac', 'audio/x-m4a'];

const computeFullFileSha256Hex = async (file) => {
  const h = sha256.create();
  for (let off = 0; off < file.size; off += FILE_HASH_SLICE) {
    const slice = file.slice(off, Math.min(off + FILE_HASH_SLICE, file.size));
    const ab = await slice.arrayBuffer();
    h.update(new Uint8Array(ab));
  }
  return h.hex();
};

const computeChunkSha256Hex = async (chunk) => {
  const ab = await chunk.arrayBuffer();
  return sha256(new Uint8Array(ab));
};

const STAGE_LABELS = {
  PENDING: 'Waiting...',
  UPLOADING_CHUNKS: 'Uploading chunks',
  MERGING: 'Merging file',
  VERIFYING: 'Verifying integrity',
  UPLOADING_CLOUD: 'Uploading to cloud',
  CREATING_TASK: 'Creating task',
  DONE: 'Complete',
  FAILED: 'Failed',
};

const FileRow = ({ file, info }) => {
  const stage = info?.stage || 'PENDING';
  const progress = info?.progress || 0;

  return (
    <div className="flex items-center gap-4 p-3 bg-[#0A0A0F] rounded-[12px] border border-[#1F2937]">
      <FileAudio size={20} className="text-blue-400 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white truncate">{file.name}</p>
        <p className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
      </div>
      <div className="w-32 text-right shrink-0">
        {stage === 'DONE' ? (
          <CheckCircle size={18} className="text-green-400 ml-auto" />
        ) : stage === 'FAILED' ? (
          <span className="text-xs text-red-400 flex items-center gap-1 justify-end"><XCircle size={14}/> Failed</span>
        ) : (
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">{STAGE_LABELS[stage] || stage}</span>
              <span className="text-xs text-gray-400">{progress}%</span>
            </div>
            <div className="h-1 bg-[#1F2937] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${progress}%`, background: 'linear-gradient(90deg,#3B82F6,#8B5CF6)' }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const BulkUpload = () => {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [batchId, setBatchId] = useState(null);
  const [projectName, setProjectName] = useState('');
  const [globalError, setGlobalError] = useState('');
  const { uploadBatch, initUploadBatch, updateFileProgress } = useStore();

  useUploadProgress(batchId);

  const onDrop = useCallback((accepted) => {
    const audioFiles = accepted.filter((f) => ACCEPTED_FORMATS.some((fmt) => f.type.startsWith(fmt.split('/')[0])));
    setFiles((prev) => {
      const existingNames = new Set(prev.map((f) => f.name));
      const newFiles = audioFiles.filter((f) => !existingNames.has(f.name));
      return [...prev, ...newFiles];
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'audio/*': ['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.webm', '.aac'] },
    multiple: true,
  });

  const uploadFile = async (file, bId, fileId) => {
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    const originalChecksum = await computeFullFileSha256Hex(file);

    updateFileProgress(fileId, { stage: 'UPLOADING_CHUNKS', progress: 5, fileName: file.name });

    for (let i = 0; i < totalChunks; i++) {
      const chunk = file.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
      const chunkSha256 = await computeChunkSha256Hex(chunk);
      const formData = new FormData();
      formData.append('batchId', bId);
      formData.append('fileId', fileId);
      formData.append('chunkIndex', i.toString());
      formData.append('chunkMd5', chunkSha256);
      formData.append('totalChunks', totalChunks.toString());
      formData.append('fileName', file.name);
      formData.append('fileSize', file.size.toString());
      formData.append('originalMd5', originalChecksum);
      formData.append('mimeType', file.type || 'application/octet-stream');
      formData.append('chunk', chunk, file.name);
      let retries = 3;
      while (retries > 0) {
        try {
          await api.post('/upload/chunk', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 60000,
          });
          break;
        } catch {
          retries--;
          if (retries === 0) throw new Error(`Chunk ${i} upload failed after 3 attempts`);
          await new Promise((r) => setTimeout(r, 1000));
        }
      }

      const chunkProgress = Math.round(5 + ((i + 1) / totalChunks) * 50);
      updateFileProgress(fileId, { stage: 'UPLOADING_CHUNKS', progress: chunkProgress });
    }

    updateFileProgress(fileId, { stage: 'MERGING', progress: 55 });
    await api.post('/upload/merge', { batchId: bId, fileId });
    updateFileProgress(fileId, { stage: 'VERIFYING', progress: 60 });
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    setUploading(true);
    setGlobalError('');

    try {
      // Init batch
      const filesMeta = files.map((f) => ({
        fileId: uuidv4(),
        fileName: f.name,
        fileSize: f.size,
        totalChunks: Math.ceil(f.size / CHUNK_SIZE),
      }));

      const { data } = await api.post('/upload/batch/init', {
        files: filesMeta,
        projectName: projectName.trim() || undefined,
      });
      const newBatchId = data.batchId;
      setBatchId(newBatchId);
      initUploadBatch(newBatchId);

      const concurrency = 3;
      for (let i = 0; i < files.length; i += concurrency) {
        const batch = files.slice(i, i + concurrency);
        await Promise.allSettled(
          batch.map((file, j) => uploadFile(file, newBatchId, filesMeta[i + j].fileId))
        );
      }
    } catch (err) {
      setGlobalError(err.response?.data?.error || err.message);
    } finally {
      setUploading(false);
    }
  };

  const fileInfoMap = uploadBatch.files;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">Bulk Audio Upload</h2>

      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-[12px] p-16 text-center cursor-pointer transition-all duration-200 ${
          isDragActive ? 'border-blue-500 bg-blue-900/10' : 'border-[#1F2937] hover:border-blue-500/50 bg-[#111827]'
        }`}>
        <input {...getInputProps()} />
        <Upload size={48} className="mx-auto mb-4 text-blue-500" />
        <p className="text-lg font-semibold text-white mb-1">
          {isDragActive ? 'Drop audio files here' : 'Drag & drop audio files'}
        </p>
        <p className="text-sm text-gray-500">Supports MP3, WAV, OGG, FLAC, M4A, WebM, AAC</p>
      </div>

      {globalError && (
        <div className="flex items-center gap-2 p-3 bg-red-900/20 border border-red-800/50 rounded-[12px] text-red-400 text-sm">
          <AlertCircle size={16} /> {globalError}
        </div>
      )}

      {files.length > 0 && (
        <div className="space-y-4">
          <div>
            <label htmlFor="bulk-project-name" className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Project name (optional)</label>
            <input
              id="bulk-project-name"
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. Q1 Customer Calls"
              disabled={uploading}
              className="w-full max-w-md px-3 py-2 rounded-[12px] text-sm bg-[#0A0A0F] border border-[#1F2937] text-gray-200 placeholder:text-gray-600 disabled:opacity-50"
            />
          </div>
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-white">{files.length} file{files.length !== 1 ? 's' : ''} queued</h3>
            {!uploading && (
              <button onClick={() => setFiles([])} className="text-sm text-gray-500 hover:text-red-400 transition-colors">
                Clear all
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {files.map((file) => (
              <FileRow key={file.name} file={file} info={fileInfoMap[file.name]} />
            ))}
          </div>

          <button
            onClick={handleUpload}
            disabled={uploading}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-[12px] font-semibold text-white transition-all duration-200 disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
            {uploading ? <><Loader2 size={18} className="animate-spin" /> Uploading...</> : <><Upload size={18} /> Start Upload Pipeline</>}
          </button>
        </div>
      )}
    </div>
  );
};

export default BulkUpload;
