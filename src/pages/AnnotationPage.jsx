import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useMatch, useParams, Link } from 'react-router-dom';
import { CheckCircle, AlertCircle, Download, Save, Trophy } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import useStore from '../store/useStore';
import api from '../api/axios';
import WaveformPlayer from '../components/annotation/WaveformPlayer';
import SegmentEditor from '../components/annotation/SegmentEditor';
import SegmentList from '../components/annotation/SegmentList';
import Loader from '../components/shared/Loader';

const AnnotationPage = () => {
  const adminMatch = useMatch({ path: '/admin/task/:taskId/view', end: true });
  const isAdminReadOnly = Boolean(adminMatch);
  const { taskId: routeTaskId } = useParams();

  const { currentTask, taskProgress, fetchNextTask, activeTemplate, fetchDefaultTemplate, setActiveTemplate } = useStore();

  const [adminTask, setAdminTask] = useState(null);
  const [adminTemplateConfig, setAdminTemplateConfig] = useState(null);

  const [isValid, setIsValid] = useState(true);
  const [segments, setSegments] = useState([]);
  const [selectedSegmentId, setSelectedSegmentId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [allDone, setAllDone] = useState(false);
  const [error, setError] = useState('');
  const [completionError, setCompletionError] = useState('');
  const [autoSaveTimer, setAutoSaveTimer] = useState(null);
  const wavesurferActionsRef = useRef(null);

  const effectiveTask = isAdminReadOnly ? adminTask : currentTask;
  const viewTaskId = isAdminReadOnly ? routeTaskId : null;

  useEffect(() => {
    if (!isAdminReadOnly) return undefined;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      const id = parseInt(viewTaskId, 10);
      if (Number.isNaN(id)) {
        setError('Invalid task id');
        setLoading(false);
        return;
      }
      try {
        const [{ data: task }, { data: ann }] = await Promise.all([
          api.get(`/tasks/${id}`),
          api.get(`/annotations/task/${id}`),
        ]);
        if (cancelled) return;
        setAdminTask(task);
        setIsValid(ann.isValid !== false);
        const normalized = (ann.segments || []).map((s) => ({
          ...s,
          dynamicFields:
            s.dynamicFields && typeof s.dynamicFields === 'object' && !Array.isArray(s.dynamicFields)
              ? { ...s.dynamicFields }
              : {},
          reviewChanges: s.reviewChanges || [],
        }));
        setSegments(normalized);
        setSelectedSegmentId(null);
        if (ann.templateId) {
          try {
            const { data: tmpl } = await api.get(`/templates/${ann.templateId}`);
            if (!cancelled) {
              setAdminTemplateConfig(tmpl.parsedConfig);
              setActiveTemplate(tmpl);
            }
          } catch {
            if (!cancelled) {
              setAdminTemplateConfig(null);
              await fetchDefaultTemplate();
            }
          }
        } else {
          setAdminTemplateConfig(null);
          await fetchDefaultTemplate();
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.error || err.message || 'Failed to load task');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAdminReadOnly, viewTaskId, fetchDefaultTemplate, setActiveTemplate]);

  useEffect(() => {
    if (isAdminReadOnly) return undefined;
    const init = async () => {
      setLoading(true);
      try {
        await fetchDefaultTemplate();
        const result = await fetchNextTask();
        if (result?.allDone) setAllDone(true);
      } catch {
        setError('Failed to load task. Please refresh.');
      } finally {
        setLoading(false);
      }
    };
    init();
    return undefined;
  }, [isAdminReadOnly]);

  useEffect(() => {
    if (isAdminReadOnly || !currentTask?.id) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get(`/annotations/${currentTask.id}`);
        if (cancelled) return;
        if (data.isValid === false) {
          setIsValid(false);
          setSegments([]);
          return;
        }
        if (!data?.segments?.length) return;
        const normalized = data.segments.map((s) => ({
          ...s,
          dynamicFields:
            s.dynamicFields && typeof s.dynamicFields === 'object' && !Array.isArray(s.dynamicFields)
              ? { ...s.dynamicFields }
              : {},
          reviewChanges: s.reviewChanges || [],
        }));
        setSegments(normalized);
      } catch {
        /* no saved draft yet */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAdminReadOnly, currentTask?.id]);

  const saveDraft = useCallback(async () => {
    if (isAdminReadOnly || !currentTask) return;
    try {
      await api.post('/annotations', {
        taskId: currentTask.id,
        isValid,
        templateId: activeTemplate?.id,
        segments,
        status: 'DRAFT',
      });
    } catch (_) {}
  }, [currentTask, isValid, activeTemplate, segments, isAdminReadOnly]);

  const scheduleAutoSave = useCallback(() => {
    if (isAdminReadOnly) return;
    if (autoSaveTimer) clearTimeout(autoSaveTimer);
    const timer = setTimeout(() => saveDraft(), 10000);
    setAutoSaveTimer(timer);
  }, [autoSaveTimer, isAdminReadOnly, saveDraft]);

  const handleSegmentCreate = useCallback((seg) => {
    if (isAdminReadOnly) return;
    const newSeg = {
      segmentId: seg.id || uuidv4(),
      startTime: seg.startTime,
      endTime: seg.endTime,
      category: activeTemplate?.parsedConfig?.categories?.[0]?.value || 'Speech',
      speaker: 'A',
      transcription: '',
      fillerWords: [],
      dynamicFields: {},
      annotatedAt: new Date().toISOString(),
    };
    setSegments((prev) => [...prev, newSeg]);
    setSelectedSegmentId(newSeg.segmentId);
  }, [activeTemplate, isAdminReadOnly]);

  const handleSegmentUpdate = useCallback((id, updates) => {
    if (isAdminReadOnly) return;
    setSegments((prev) => prev.map((s) => s.segmentId === id ? { ...s, ...updates } : s));
    if (updates.category) {
      wavesurferActionsRef.current?.updateRegionColor(id, updates.category);
    }
    scheduleAutoSave();
  }, [isAdminReadOnly, scheduleAutoSave]);

  const handleDeleteSegment = useCallback((id) => {
    if (isAdminReadOnly) return;
    setSegments((prev) => prev.filter((s) => s.segmentId !== id));
    wavesurferActionsRef.current?.removeRegion(id);
    setSelectedSegmentId(null);
  }, [isAdminReadOnly]);

  useEffect(() => {
    const handleKey = (e) => {
      if (isAdminReadOnly) return;
      if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;
      if (e.code === 'Space') { e.preventDefault(); wavesurferActionsRef.current?.playPause(); }
      if ((e.code === 'Delete' || e.code === 'Backspace') && selectedSegmentId) {
        handleDeleteSegment(selectedSegmentId);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedSegmentId, isAdminReadOnly, handleDeleteSegment]);

  const handleInvalidSubmit = async () => {
    if (!currentTask) return;
    if (!confirm('Mark this audio as INVALID? It will be skipped.')) return;
    setSubmitting(true);
    try {
      await api.post('/annotations', {
        taskId: currentTask.id,
        isValid: false,
        templateId: activeTemplate?.id,
        segments: [],
        status: 'SUBMITTED',
      });
      await loadNextTask();
    } catch (err) {
      setError('Submit failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (!currentTask) return;

    const template = activeTemplate?.parsedConfig;
    const customFields = template?.customFields || [];
    for (const seg of segments) {
      for (const field of customFields) {
        if (field.required) {
          const showFor = field.showFor || 'all';
          const applies = showFor === 'all' || seg.category === showFor;
          if (applies) {
            const val = seg.dynamicFields?.[field.name];
            if (val === undefined || val === null || val === '') {
              setError(`Segment at ${seg.startTime.toFixed(2)}s is missing required field: ${field.label}`);
              return;
            }
          }
        }
      }
    }

    setSubmitting(true);
    setError('');
    try {
      await api.post('/annotations', {
        taskId: currentTask.id,
        isValid: true,
        templateId: activeTemplate?.id,
        segments,
        status: 'SUBMITTED',
      });
      await loadNextTask();
    } catch (err) {
      setError('Submit failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const loadNextTask = async () => {
    setSegments([]);
    setSelectedSegmentId(null);
    setIsValid(true);
    wavesurferActionsRef.current?.clearAllRegions();
    setLoading(true);
    try {
      const result = await fetchNextTask();
      if (result?.allDone) setAllDone(true);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    if (!effectiveTask) return;
    try {
      const { data } = await api.get(`/annotations/export/${effectiveTask.id}`);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `annotation-task-${effectiveTask.id}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('Export failed');
    }
  };

  const handleDownloadAllAnnotations = async () => {
    setCompletionError('');
    try {
      const { data } = await api.get('/annotations/export/my-tasks');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `all-my-annotations-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setCompletionError(err.response?.data?.error || err.message || 'Download failed');
    }
  };

  if (loading) return <Loader message={isAdminReadOnly ? 'Loading annotation…' : 'Loading task…'} />;

  if (isAdminReadOnly) {
    if (error && !adminTask) {
      return (
        <div className="space-y-4">
          <Link to="/admin" className="text-sm text-blue-400 hover:text-blue-300">← Back to Admin</Link>
          <div className="flex items-center gap-2 p-3 bg-red-900/20 border border-red-800/50 rounded-[12px] text-red-400 text-sm">
            <AlertCircle size={16} /> {error}
          </div>
        </div>
      );
    }
    if (!adminTask) return null;

    const template = adminTemplateConfig || activeTemplate?.parsedConfig;
    const selectedSeg = segments.find((s) => s.segmentId === selectedSegmentId);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link to="/admin" className="text-sm text-blue-400 hover:text-blue-300">← Back to Admin</Link>
            <h1 className="text-2xl font-bold text-white mt-2">Task #{adminTask.id} · Admin view</h1>
            <p className="text-sm text-gray-500">{adminTask.fileName}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {!isValid && (
              <span className="px-4 py-2 rounded-[10px] text-[10px] font-bold uppercase tracking-wider bg-red-600 text-white border border-red-500 shadow-lg shadow-red-900/40">
                Invalidated by annotator
              </span>
            )}
            <button type="button" onClick={handleExport}
              className="flex items-center gap-2 px-3 py-2 bg-[#111827] border border-[#1F2937] rounded-[12px] text-sm text-gray-400 hover:text-white transition-all duration-200">
              <Download size={16} /> Export
            </button>
          </div>
        </div>

        {!isValid ? (
          <div className="bg-[#111827] border border-red-900/40 rounded-[12px] p-12 text-center space-y-4">
            <AlertCircle className="mx-auto text-red-500" size={48} />
            <p className="text-gray-300 font-medium">This task was marked invalid. There is no segment data to display.</p>
          </div>
        ) : (
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-12 lg:col-span-8 space-y-6">
              <WaveformPlayer
                audioUrl={adminTask.audioUrl}
                minSegmentDuration={template?.waveform?.minSegmentDuration || 0.15}
                playbackSpeeds={template?.waveform?.playbackSpeeds || [0.5, 1, 1.5, 2]}
                onSegmentCreate={() => {}}
                onSegmentUpdate={() => {}}
                onSegmentClick={setSelectedSegmentId}
                actionsRef={wavesurferActionsRef}
                selectedSegmentId={selectedSegmentId}
                segments={segments}
                templateConfig={template}
                readOnlyRegions
                allowDragCreate={false}
              />
              {selectedSeg ? (
                <SegmentEditor
                  segment={selectedSeg}
                  template={template}
                  onChange={() => {}}
                  onDelete={() => {}}
                  readOnly
                />
              ) : (
                <div className="bg-[#111827] border border-[#1F2937] rounded-[12px] p-12 text-center text-gray-600">
                  Select a segment in the list or on the waveform.
                </div>
              )}
            </div>
            <div className="col-span-12 lg:col-span-4">
              <SegmentList
                segments={segments}
                selectedId={selectedSegmentId}
                onSelect={(id) => { setSelectedSegmentId(id); wavesurferActionsRef.current?.playRegion(id); }}
                onDelete={() => {}}
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  if (allDone) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6 px-4">
        <div className="p-6 rounded-full bg-green-900/20">
          <Trophy size={64} className="text-green-400" />
        </div>
        <h2 className="text-3xl font-bold text-white text-center">All assigned tasks complete</h2>
        <p className="text-gray-400 text-center max-w-md">
          You have submitted every task in your range. Download a single JSON bundle with task metadata, segments, and your profile for backup or handoff.
        </p>
        {completionError && (
          <div className="flex items-center gap-2 p-3 bg-red-900/20 border border-red-800/50 rounded-[12px] text-red-400 text-sm max-w-md">
            <AlertCircle size={16} /> {completionError}
          </div>
        )}
        <button
          type="button"
          onClick={handleDownloadAllAnnotations}
          className="flex items-center gap-2 px-6 py-3 rounded-[12px] font-semibold text-white"
          style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}
        >
          <Download size={18} /> Download all annotations
        </button>
      </div>
    );
  }

  if (!currentTask) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <AlertCircle size={48} className="text-yellow-400 mb-4" />
      <p className="text-gray-400">No tasks assigned to you yet.</p>
    </div>
  );

  const selectedSeg = segments.find((s) => s.segmentId === selectedSegmentId);
  const template = activeTemplate?.parsedConfig;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Task #{currentTask.id}</h1>
          <p className="text-sm text-gray-500">{currentTask.fileName} • {taskProgress.completed}/{taskProgress.total} completed</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3 bg-[#111827] border border-[#1F2937] rounded-[12px] px-4 py-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Valid?</span>
            <button type="button" onClick={() => setIsValid(!isValid)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all duration-200 ${isValid ? 'bg-green-600' : 'bg-red-600'}`}>
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${isValid ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
          <button type="button" onClick={handleExport}
            className="flex items-center gap-2 px-3 py-2 bg-[#111827] border border-[#1F2937] rounded-[12px] text-sm text-gray-400 hover:text-white transition-all duration-200">
            <Download size={16} /> Export
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-900/20 border border-red-800/50 rounded-[12px] text-red-400 text-sm">
          <AlertCircle size={16} /> {error}
          <button type="button" onClick={() => setError('')} className="ml-auto text-red-600 hover:text-red-400">✕</button>
        </div>
      )}

      {!isValid ? (
        <div className="bg-[#111827] border border-[#1F2937] rounded-[12px] p-16 flex flex-col items-center gap-6">
          <div className="p-5 bg-red-900/20 rounded-full">
            <AlertCircle size={56} className="text-red-500" />
          </div>
          <div className="text-center">
            <h3 className="text-2xl font-bold text-white mb-2">Audio Marked as Invalid</h3>
            <p className="text-gray-400">This task will be marked as invalid and skipped.</p>
          </div>
          <button type="button" onClick={handleInvalidSubmit} disabled={submitting}
            className="px-8 py-3 bg-red-600 hover:bg-red-700 text-white rounded-[12px] font-semibold transition-all duration-200 disabled:opacity-50">
            {submitting ? 'Submitting...' : 'Confirm Invalid & Continue'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-12 lg:col-span-8 space-y-6">
            <WaveformPlayer
              audioUrl={currentTask.audioUrl}
              minSegmentDuration={template?.waveform?.minSegmentDuration || 0.15}
              playbackSpeeds={template?.waveform?.playbackSpeeds || [0.5, 1, 1.5, 2]}
              onSegmentCreate={handleSegmentCreate}
              onSegmentUpdate={handleSegmentUpdate}
              onSegmentClick={setSelectedSegmentId}
              actionsRef={wavesurferActionsRef}
              selectedSegmentId={selectedSegmentId}
              segments={segments}
              templateConfig={template}
            />

            {selectedSeg ? (
              <SegmentEditor
                segment={selectedSeg}
                template={template}
                onChange={(updates) => handleSegmentUpdate(selectedSeg.segmentId, updates)}
                onDelete={() => handleDeleteSegment(selectedSeg.segmentId)}
              />
            ) : (
              <div className="bg-[#111827] border-2 border-dashed border-[#1F2937] rounded-[12px] p-16 flex flex-col items-center text-gray-600">
                <p className="font-medium">Click & drag on the waveform to create a segment</p>
                <p className="text-xs mt-2 text-gray-700">Space = Play/Pause • Delete = Remove selected segment</p>
              </div>
            )}
          </div>

          <div className="col-span-12 lg:col-span-4 space-y-4">
            <SegmentList
              segments={segments}
              selectedId={selectedSegmentId}
              onSelect={(id) => { setSelectedSegmentId(id); wavesurferActionsRef.current?.playRegion(id); }}
              onDelete={handleDeleteSegment}
            />

            <div className="space-y-3">
              <button type="button" onClick={saveDraft}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#111827] border border-[#1F2937] rounded-[12px] text-sm font-medium text-gray-400 hover:text-white transition-all duration-200">
                <Save size={16} /> Save Draft
              </button>
              <button type="button" onClick={handleSubmit} disabled={submitting || segments.length === 0}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-[12px] font-semibold text-white transition-all duration-200 disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
                <CheckCircle size={18} />
                {submitting ? 'Submitting...' : `Submit Task (${segments.length} segments)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnnotationPage;
