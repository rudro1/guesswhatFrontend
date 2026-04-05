import React, { useState, useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { FileJson, AlertCircle, Download, Save, CheckCircle, Eye, EyeOff, ChevronLeft, ChevronRight } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import api from '../api/axios';
import useStore from '../store/useStore';
import WaveformPlayer from '../components/annotation/WaveformPlayer';
import SegmentList from '../components/annotation/SegmentList';
import SegmentEditor from '../components/annotation/SegmentEditor';
import Loader from '../components/shared/Loader';
import { extractTasksFromBundle } from '../utils/annotationBundle';

async function resolveTemplateConfig(taskRow) {
  if (taskRow.templateConfig) return taskRow.templateConfig;
  if (taskRow.templateId) {
    try {
      const { data: tmpl } = await api.get(`/templates/${taskRow.templateId}`);
      return tmpl.parsedConfig;
    } catch {
      return null;
    }
  }
  return null;
}

function normalizeSegmentsFromTask(merged) {
  const arr = Array.isArray(merged.segments) ? merged.segments : [];
  return arr.map((s) => ({
    ...s,
    segmentId: s.segmentId || uuidv4(),
    dynamicFields:
      s.dynamicFields && typeof s.dynamicFields === 'object' && !Array.isArray(s.dynamicFields)
        ? { ...s.dynamicFields }
        : {},
    reviewChanges: s.reviewChanges || [],
  }));
}

const ReviewerPage = () => {
  const { user } = useStore();
  const reviewerId = user?.id;
  const [taskQueue, setTaskQueue] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [annotation, setAnnotation] = useState(null);
  const [segments, setSegments] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showDiffOnly, setShowDiffOnly] = useState(false);
  const wavesurferActionsRef = useRef(null);
  const pendingDirtyRef = useRef(false);

  const markDirty = () => {
    pendingDirtyRef.current = true;
  };

  const applyTaskAtIndex = useCallback(async (idx, queue) => {
    const list = queue || taskQueue;
    const row = list[idx];
    if (!row) return;
    const segmentsArr = Array.isArray(row.segments) ? row.segments : [];
    let merged = { ...row, segments: segmentsArr };
    if (merged.templateId && !merged.templateConfig) {
      merged.templateConfig = await resolveTemplateConfig(merged);
    }
    setAnnotation(merged);
    setSegments(normalizeSegmentsFromTask(merged));
    setSelectedId(null);
    pendingDirtyRef.current = false;
  }, [taskQueue]);

  const goToIndex = useCallback(async (nextIdx) => {
    if (nextIdx < 0 || nextIdx >= taskQueue.length) return;
    if (pendingDirtyRef.current) {
      const ok = window.confirm('You have unsaved edits on this task. Switch anyway?');
      if (!ok) return;
    }
    setActiveIndex(nextIdx);
    setError('');
    setSuccess('');
    await applyTaskAtIndex(nextIdx, taskQueue);
  }, [taskQueue, applyTaskAtIndex]);

  const onDrop = useCallback((accepted) => {
    const file = accepted[0];
    if (!file) return;
    setLoading(true);
    setError('');
    const reader = new FileReader();
    reader.onload = (e) => {
      void (async () => {
        try {
          const data = JSON.parse(e.target.result);
          const tasks = extractTasksFromBundle(data);
          if (!tasks.length) {
            throw new Error('No tasks found in JSON (need taskId on each item)');
          }
          for (const t of tasks) {
            if (t.taskId == null || t.audioUrl == null || t.audioUrl === '') {
              throw new Error(`Invalid task in bundle: taskId and audioUrl required (task #${t.taskId ?? '?'})`);
            }
            if (!Array.isArray(t.segments)) t.segments = [];
          }
          setTaskQueue(tasks);
          setActiveIndex(0);
          const first = tasks[0];
          let merged = { ...first, segments: Array.isArray(first.segments) ? first.segments : [] };
          if (merged.templateId && !merged.templateConfig) {
            merged.templateConfig = await resolveTemplateConfig(merged);
          }
          setAnnotation(merged);
          setSegments(normalizeSegmentsFromTask(merged));
          setSelectedId(null);
          pendingDirtyRef.current = false;
        } catch (err) {
          setError('Failed to parse JSON: ' + err.message);
        } finally {
          setLoading(false);
        }
      })();
    };
    reader.readAsText(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/json': ['.json'] },
    multiple: false,
  });

  const handleSegmentChange = useCallback((id, updates) => {
    if (!reviewerId) return;
    markDirty();
    setSegments((prev) => prev.map((s) => {
      if (s.segmentId !== id) return s;

      const now = new Date().toISOString();
      const reviewChanges = [...(s.reviewChanges || [])];

      for (const [key, newVal] of Object.entries(updates)) {
        if (key === 'dynamicFields') {
          const oldDynamic = s.dynamicFields || {};
          for (const [dKey, dNewVal] of Object.entries(newVal)) {
            const dOldVal = oldDynamic[dKey];
            if (JSON.stringify(dOldVal) !== JSON.stringify(dNewVal)) {
              const filtered = reviewChanges.filter(
                (c) => !(c.field === `dynamicFields.${dKey}` && c.reviewerId === reviewerId),
              );
              filtered.push({
                reviewerId,
                reviewerName: user?.name || 'Reviewer',
                field: `dynamicFields.${dKey}`,
                oldValue: dOldVal,
                newValue: dNewVal,
                changedAt: now,
              });
              reviewChanges.length = 0;
              reviewChanges.push(...filtered);
            }
          }
        } else if (key !== 'reviewChanges') {
          const oldVal = s[key];
          if (JSON.stringify(oldVal) !== JSON.stringify(newVal)) {
            const filtered = reviewChanges.filter(
              (c) => !(c.field === key && c.reviewerId === reviewerId),
            );
            filtered.push({
              reviewerId,
              reviewerName: user?.name || 'Reviewer',
              field: key,
              oldValue: oldVal,
              newValue: newVal,
              changedAt: now,
            });
            reviewChanges.length = 0;
            reviewChanges.push(...filtered);
          }
        }
      }

      return { ...s, ...updates, reviewChanges };
    }));

    if (updates.category) {
      wavesurferActionsRef.current?.updateRegionColor(id, updates.category);
    }
  }, [reviewerId, user?.name]);

  const handleSaveReview = async () => {
    if (!annotation) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.patch(`/annotations/review/${annotation.taskId}`, { segments });
      pendingDirtyRef.current = false;
      setSuccess('Review saved successfully. Task marked as REVIEWED.');
    } catch (err) {
      setError(err.response?.data?.error || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = () => {
    if (!annotation) return;
    const uploadBatchId = annotation.uploadBatchId ?? annotation.batchId ?? '';
    const projectName = annotation.projectName ?? annotation.projectInfo?.projectName ?? '';
    const exportData = {
      ...annotation,
      segments,
      taskId: annotation.taskId,
      batchId: uploadBatchId,
      projectName: projectName || uploadBatchId,
      isValid: annotation.isValid !== false,
      uploadBatchId,
      projectInfo: annotation.projectInfo || { batchId: uploadBatchId, uploadBatchId, projectName: projectName || uploadBatchId },
      fileName: annotation.fileName ?? '',
      reviewerId,
      reviewerEmail: user?.email ?? null,
      reviewerName: user?.name ?? null,
      reviewedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reviewed-task-${annotation.taskId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalChanges = segments.reduce(
    (acc, s) => acc + (s.reviewChanges?.filter((c) => c.reviewerId === reviewerId).length || 0),
    0,
  );
  const selectedSeg = segments.find((s) => s.segmentId === selectedId);
  const templateConfig = annotation?.templateConfig || null;

  if (loading) return <Loader message="Parsing annotation file..." />;

  if (!annotation || taskQueue.length === 0) {
    return (
      <div className="space-y-6 max-w-2xl mx-auto">
        <div>
          <h1 className="text-2xl font-bold text-white">Review Annotation</h1>
          <p className="text-sm text-gray-500 mt-1">Upload exported JSON (single task or bundle with a <span className="text-gray-400">tasks</span> array)</p>
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-900/20 border border-red-800/50 rounded-[12px] text-red-400 text-sm">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-[12px] p-16 text-center cursor-pointer transition-all duration-200 ${
            isDragActive ? 'border-blue-500 bg-blue-900/10' : 'border-[#1F2937] hover:border-blue-500/50 bg-[#111827]'
          }`}>
          <input {...getInputProps()} />
          <FileJson size={48} className="mx-auto mb-4 text-purple-400" />
          <p className="text-lg font-semibold text-white mb-1">
            {isDragActive ? 'Drop annotation JSON here' : 'Upload Annotation JSON'}
          </p>
          <p className="text-sm text-gray-500">Bundle or single export — use the sidebar to switch tasks</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-12 gap-6">
        <aside className="col-span-12 lg:col-span-3 space-y-3">
          <div className="bg-[#111827] border border-[#1F2937] rounded-[12px] p-3 max-h-[70vh] flex flex-col">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Tasks in file ({taskQueue.length})</p>
            <div className="flex-1 overflow-y-auto space-y-1 pr-1">
              {taskQueue.map((t, i) => (
                <button
                  key={`${t.taskId}-${i}`}
                  type="button"
                  onClick={() => goToIndex(i)}
                  className={`w-full text-left px-3 py-2 rounded-[8px] text-xs font-mono border transition-all duration-200 ${
                    i === activeIndex
                      ? 'bg-blue-900/30 border-blue-600/50 text-white'
                      : 'bg-[#0A0A0F] border-[#1F2937] text-gray-400 hover:border-gray-600'
                  }`}
                >
                  #{t.taskId}
                  <span className="block text-[10px] text-gray-600 truncate">{t.fileName || '—'}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2 mt-3 pt-3 border-t border-[#1F2937]">
              <button
                type="button"
                disabled={activeIndex <= 0}
                onClick={() => goToIndex(activeIndex - 1)}
                className="flex-1 flex items-center justify-center gap-1 py-2 rounded-[8px] text-xs bg-[#0A0A0F] border border-[#1F2937] text-gray-300 disabled:opacity-40"
              >
                <ChevronLeft size={16} /> Prev
              </button>
              <button
                type="button"
                disabled={activeIndex >= taskQueue.length - 1}
                onClick={() => goToIndex(activeIndex + 1)}
                className="flex-1 flex items-center justify-center gap-1 py-2 rounded-[8px] text-xs bg-[#0A0A0F] border border-[#1F2937] text-gray-300 disabled:opacity-40"
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </aside>

        <div className="col-span-12 lg:col-span-9 space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-bold text-white">Reviewing Task #{annotation.taskId}</h1>
                <span className="px-2 py-1 text-xs font-medium bg-purple-900/20 text-purple-400 rounded-full">
                  {activeIndex + 1}/{taskQueue.length}
                </span>
                <span className="px-2 py-1 text-xs font-medium bg-purple-900/20 text-purple-400 rounded-full">
                  {totalChanges} change{totalChanges !== 1 ? 's' : ''}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-1">
                {annotation.fileName} · Annotated by <span className="text-gray-300">{annotation.annotatorName}</span>
              </p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => setShowDiffOnly(!showDiffOnly)}
                className={`flex items-center gap-2 px-3 py-2 rounded-[12px] text-sm font-medium border transition-all duration-200 ${
                  showDiffOnly ? 'border-yellow-500/50 text-yellow-400 bg-yellow-900/10' : 'border-[#1F2937] text-gray-400 bg-[#111827] hover:text-white'
                }`}>
                {showDiffOnly ? <Eye size={16} /> : <EyeOff size={16} />}
                {showDiffOnly ? 'Show All' : 'Changed Only'}
              </button>
              <button type="button" onClick={handleSaveReview} disabled={saving}
                className="flex items-center gap-2 px-4 py-2 rounded-[12px] text-sm font-semibold border border-[#1F2937] text-gray-300 hover:text-white bg-[#111827] transition-all duration-200 disabled:opacity-50">
                <Save size={16} /> {saving ? 'Saving...' : 'Save Review'}
              </button>
              <button type="button" onClick={handleExport}
                className="flex items-center gap-2 px-4 py-2 rounded-[12px] text-sm font-semibold text-white transition-all duration-200"
                style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
                <Download size={16} /> Export Final
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-900/20 border border-red-800/50 rounded-[12px] text-red-400 text-sm">
              <AlertCircle size={16} /> {error}
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 p-3 bg-green-900/20 border border-green-800/50 rounded-[12px] text-green-400 text-sm">
              <CheckCircle size={16} /> {success}
            </div>
          )}

          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-12 lg:col-span-8 space-y-6">
              <WaveformPlayer
                audioUrl={annotation.audioUrl}
                minSegmentDuration={0.15}
                playbackSpeeds={[0.5, 1, 1.5, 2]}
                onSegmentCreate={() => {}}
                onSegmentUpdate={(id, updates) => handleSegmentChange(id, updates)}
                onSegmentClick={setSelectedId}
                actionsRef={wavesurferActionsRef}
                selectedSegmentId={selectedId}
                segments={segments}
                templateConfig={templateConfig}
                allowDragCreate={false}
              />

              {selectedSeg ? (
                <div>
                  {selectedSeg.reviewChanges?.filter((c) => c.reviewerId === reviewerId).length > 0 && (
                    <div className="mb-3 p-3 bg-yellow-900/10 border border-yellow-800/30 rounded-[12px] space-y-1">
                      <p className="text-xs font-semibold text-yellow-400 uppercase tracking-wider">Your Changes</p>
                      {selectedSeg.reviewChanges.filter((c) => c.reviewerId === reviewerId).map((c, i) => (
                        <div key={i} className="text-xs text-gray-400 flex gap-2">
                          <span className="text-gray-600 font-mono">{c.field}:</span>
                          <span className="text-red-400 line-through">{JSON.stringify(c.oldValue)}</span>
                          <span className="text-gray-600">→</span>
                          <span className="text-green-400">{JSON.stringify(c.newValue)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <SegmentEditor
                    segment={selectedSeg}
                    template={templateConfig}
                    onChange={(updates) => handleSegmentChange(selectedSeg.segmentId, updates)}
                    onDelete={() => {}}
                    isReview
                  />
                </div>
              ) : (
                <div className="bg-[#111827] border-2 border-dashed border-[#1F2937] rounded-[12px] p-12 text-center text-gray-600">
                  <p className="font-medium">Select a segment to edit it</p>
                  <p className="text-xs mt-1 text-gray-700">All changes are tracked automatically</p>
                </div>
              )}
            </div>

            <div className="col-span-12 lg:col-span-4">
              <SegmentList
                segments={showDiffOnly ? segments.filter((s) => s.reviewChanges?.some((c) => c.reviewerId === reviewerId)) : segments}
                selectedId={selectedId}
                onSelect={(id) => { setSelectedId(id); wavesurferActionsRef.current?.playRegion(id); }}
                onDelete={() => {}}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReviewerPage;
