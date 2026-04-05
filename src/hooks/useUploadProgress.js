import { useEffect, useRef, useCallback } from 'react';
import useStore from '../store/useStore';
import { getApiBaseUrl } from '../lib/apiBase.js';

export const useUploadProgress = (batchId) => {
  const eventSourceRef = useRef(null);
  const updateFileProgress = useStore((s) => s.updateFileProgress);

  useEffect(() => {
    if (!batchId) return;

    const token = localStorage.getItem('token');
    if (!token) return;

    const url = `${getApiBaseUrl()}/upload/progress/${batchId}?token=${encodeURIComponent(token)}`;

    const es = new EventSource(url);
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'connected') return;

        updateFileProgress(data.fileId, {
          stage: data.stage,
          progress: data.progress,
          taskId: data.taskId,
          error: data.error,
          fileName: data.fileName,
        });
      } catch (e) {
        console.error('[SSE] Parse error:', e);
      }
    };

    es.onerror = () => {
      es.close();
    };

    return () => {
      es.close();
    };
  }, [batchId, updateFileProgress]);

  const disconnect = useCallback(() => {
    eventSourceRef.current?.close();
  }, []);

  return { disconnect };
};

export default useUploadProgress;
