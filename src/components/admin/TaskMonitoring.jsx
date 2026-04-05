import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FileJson,
  CheckCircle,
  XCircle,
  RefreshCw,
  Download,
  RotateCcw,
  Eye,
  Package,
} from 'lucide-react';
import api from '../../api/axios';

function formatWhen(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
  } catch {
    return '—';
  }
}

function safeFileName(name) {
  const base = (name || 'Project').replace(/[^a-z0-9-_]+/gi, '_').replace(/_+/g, '_').slice(0, 80);
  return base || 'Project';
}

const TaskMonitoring = () => {
  const [batches, setBatches] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [batchesLoading, setBatchesLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [jsonModal, setJsonModal] = useState(null);
  const [batchExporting, setBatchExporting] = useState(false);
  const [masterExportingId, setMasterExportingId] = useState(null);

  const loadBatches = useCallback(async () => {
    setBatchesLoading(true);
    try {
      const { data } = await api.get('/admin/batches');
      const list = data.batches || [];
      setBatches(list);
      setSelectedBatchId((prev) => {
        if (prev && list.some((b) => b.uploadBatchId === prev)) return prev;
        return list[0]?.uploadBatchId ?? null;
      });
    } catch {
      setError('Failed to load project list');
    } finally {
      setBatchesLoading(false);
    }
  }, []);

  const loadTasks = useCallback(async () => {
    if (!selectedBatchId) {
      setTasks([]);
      setTotal(0);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/monitoring-tasks', {
        params: { limit: 500, page: 1, batchId: selectedBatchId },
      });
      setTasks(data.tasks || []);
      setTotal(data.total ?? 0);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, [selectedBatchId]);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const selectedBatch = batches.find((b) => b.uploadBatchId === selectedBatchId);

  const viewJson = async (taskId) => {
    setBusyId(taskId);
    setError('');
    try {
      const { data } = await api.get(`/admin/tasks/${taskId}/annotation-export`);
      setJsonModal(data);
    } catch (err) {
      if (err.response?.status === 404) {
        setError(`No annotation export for task #${taskId} yet.`);
      } else {
        setError(err.response?.data?.error || 'Failed to load annotation');
      }
    } finally {
      setBusyId(null);
    }
  };

  const downloadJson = () => {
    if (!jsonModal) return;
    const blob = new Blob([JSON.stringify(jsonModal, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `task-${jsonModal.taskId}-annotation.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const decision = async (taskId, decisionType) => {
    setBusyId(taskId);
    setError('');
    try {
      await api.patch(`/admin/tasks/${taskId}/decision`, { decision: decisionType });
      await loadTasks();
      await loadBatches();
      setJsonModal(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

  const recheck = async (taskId) => {
    setBusyId(taskId);
    setError('');
    try {
      await api.patch(`/admin/tasks/${taskId}/recheck`);
      await loadTasks();
      await loadBatches();
      setJsonModal(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Recheck failed');
    } finally {
      setBusyId(null);
    }
  };

  const downloadBatchAudit = async () => {
    if (!selectedBatchId) return;
    setBatchExporting(true);
    setError('');
    try {
      const { data } = await api.get(`/admin/export-batch/${encodeURIComponent(selectedBatchId)}`);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `batch-${selectedBatchId}-audit.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.error || 'Batch export failed');
    } finally {
      setBatchExporting(false);
    }
  };

  const downloadMasterDelivery = async () => {
    if (!selectedBatch?.fullyReviewed || !selectedBatchId) return;
    setMasterExportingId(selectedBatchId);
    setError('');
    try {
      const { data } = await api.get(`/admin/export-project/${encodeURIComponent(selectedBatchId)}`);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeFileName(selectedBatch.batchName)}_Final_Delivery.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Master export failed';
      setError(msg);
    } finally {
      setMasterExportingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Task monitoring</h2>
          <p className="text-sm text-gray-500 mt-1">
            {selectedBatchId ? `${total} task${total !== 1 ? 's' : ''} in project` : 'Select a project'} · audit, view work, decisions
          </p>
        </div>
        <button
          type="button"
          onClick={() => { loadBatches(); loadTasks(); }}
          disabled={loading || batchesLoading}
          className="flex items-center gap-2 px-4 py-2 rounded-[12px] text-sm font-medium bg-[#111827] border border-[#1F2937] text-gray-300 hover:text-white transition-all duration-200 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading || batchesLoading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-[12px] bg-red-900/20 border border-red-800/50 text-red-400 text-sm">{error}</div>
      )}

      <div className="grid grid-cols-12 gap-6">
        <aside className="col-span-12 lg:col-span-4 xl:col-span-3 space-y-3">
          <div className="bg-[#111827] border border-[#1F2937] rounded-[12px] p-3 max-h-[520px] flex flex-col">
            <div className="flex items-center gap-2 text-gray-500 text-xs font-semibold uppercase tracking-wider mb-2">
              <Package size={14} /> Projects / batches
            </div>
            {batchesLoading ? (
              <p className="text-sm text-gray-600 py-4">Loading…</p>
            ) : batches.length === 0 ? (
              <p className="text-sm text-gray-600 py-4">No uploads yet.</p>
            ) : (
              <div className="overflow-y-auto flex-1 space-y-1 pr-1">
                {batches.map((b) => (
                  <button
                    key={b.uploadBatchId}
                    type="button"
                    onClick={() => setSelectedBatchId(b.uploadBatchId)}
                    className={`w-full text-left rounded-[10px] border px-3 py-2 transition-all duration-200 ${
                      selectedBatchId === b.uploadBatchId
                        ? 'bg-[#0A0A0F] border-blue-600/50 text-white'
                        : 'bg-[#0A0A0F]/80 border-[#1F2937] text-gray-400 hover:border-gray-600'
                    }`}
                  >
                    <p className="text-sm font-medium text-white truncate">{b.batchName}</p>
                    <p className="text-[10px] font-mono text-gray-600 truncate mt-0.5">{b.uploadBatchId}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {b.reviewedCount}/{b.totalTasks} reviewed · {b.clientReadinessPct}% ready
                    </p>
                    <div className="h-1.5 bg-[#1F2937] rounded-full mt-2 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-500 transition-all duration-300"
                        style={{ width: `${Math.min(100, b.clientReadinessPct)}%` }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedBatch && (
            <div className="bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] p-4 space-y-3">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Project health</p>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="text-gray-500">Total</div>
                <div className="text-white font-mono text-right">{selectedBatch.totalTasks}</div>
                <div className="text-gray-500">Annotated</div>
                <div className="text-green-400 font-mono text-right">{selectedBatch.annotatedCount}</div>
                <div className="text-gray-500">Reviewed</div>
                <div className="text-purple-400 font-mono text-right">{selectedBatch.reviewedCount}</div>
                <div className="text-gray-500">Remaining</div>
                <div className="text-amber-400 font-mono text-right">{selectedBatch.remainingCount}</div>
              </div>
              <p className="text-xs text-gray-600">Client readiness: {selectedBatch.clientReadinessPct}% reviewed</p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={downloadBatchAudit}
                  disabled={batchExporting}
                  className="flex items-center justify-center gap-2 px-3 py-2 rounded-[10px] text-xs font-medium bg-[#111827] border border-[#1F2937] text-gray-300 hover:text-white disabled:opacity-50"
                >
                  <Download size={14} /> Audit export (batch)
                </button>
                <button
                  type="button"
                  onClick={downloadMasterDelivery}
                  disabled={!selectedBatch.fullyReviewed || masterExportingId === selectedBatchId}
                  className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-[10px] text-xs font-semibold border transition-all duration-200 ${
                    selectedBatch.fullyReviewed
                      ? 'bg-green-900/40 border-green-600/50 text-green-400 hover:bg-green-900/55'
                      : 'bg-[#111827] border-[#1F2937] text-gray-600 cursor-not-allowed'
                  } disabled:opacity-50`}
                >
                  <Download size={14} />
                  {masterExportingId === selectedBatchId ? 'Preparing…' : 'Download client delivery'}
                </button>
                {!selectedBatch.fullyReviewed && (
                  <p className="text-[10px] text-gray-600">100% reviewed required for master JSON.</p>
                )}
              </div>
            </div>
          )}
        </aside>

        <div className="col-span-12 lg:col-span-8 xl:col-span-9 overflow-x-auto rounded-[12px] border border-[#1F2937] bg-[#111827]">
          {!selectedBatchId ? (
            <p className="p-8 text-center text-gray-600 text-sm">Select a project to view tasks.</p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#1F2937] text-gray-500">
                  <th className="p-3 font-semibold">ID</th>
                  <th className="p-3 font-semibold">Valid</th>
                  <th className="p-3 font-semibold">Annotator</th>
                  <th className="p-3 font-semibold">Reviewer</th>
                  <th className="p-3 font-semibold">Submitted</th>
                  <th className="p-3 font-semibold">Reviewed</th>
                  <th className="p-3 font-semibold">Status</th>
                  <th className="p-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id} className="border-b border-[#1F2937]/80 hover:bg-[#0A0A0F]/50">
                    <td className="p-3 font-mono text-gray-300">#{t.id}</td>
                    <td className="p-3">
                      {t.annotationIsValid === false ? (
                        <span className="text-[10px] font-bold uppercase text-red-400 bg-red-900/25 px-2 py-0.5 rounded">Invalid</span>
                      ) : t.annotationIsValid === true ? (
                        <span className="text-[10px] text-green-500/90">Valid</span>
                      ) : (
                        <span className="text-[10px] text-gray-600">—</span>
                      )}
                    </td>
                    <td className="p-3 text-gray-400 max-w-[100px] truncate" title={t.annotatorEmail || ''}>
                      {t.annotatorName || '—'}
                    </td>
                    <td className="p-3 text-gray-400 max-w-[100px] truncate" title={t.reviewerEmail || ''}>
                      {t.reviewerName || '—'}
                    </td>
                    <td className="p-3 text-gray-500 text-xs whitespace-nowrap">{formatWhen(t.submittedAt)}</td>
                    <td className="p-3 text-gray-500 text-xs whitespace-nowrap">{formatWhen(t.reviewedAt)}</td>
                    <td className="p-3">
                      <span
                        className={`text-xs px-2 py-1 rounded-full font-medium ${
                          t.status === 'REVIEWED'
                            ? 'bg-purple-900/30 text-purple-400'
                            : t.status === 'COMPLETED'
                              ? 'bg-green-900/30 text-green-400'
                              : t.status === 'IN_PROGRESS'
                                ? 'bg-blue-900/30 text-blue-400'
                                : 'bg-yellow-900/30 text-yellow-400'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex justify-end flex-wrap gap-2">
                        <Link
                          to={`/admin/task/${t.id}/view`}
                          className="flex items-center gap-1 px-2 py-1.5 rounded-[8px] text-xs bg-[#0A0A0F] border border-blue-900/40 text-blue-400 hover:text-blue-300"
                        >
                          <Eye size={14} /> View work
                        </Link>
                        <button
                          type="button"
                          disabled={busyId === t.id}
                          onClick={() => viewJson(t.id)}
                          className="flex items-center gap-1 px-2 py-1.5 rounded-[8px] text-xs bg-[#0A0A0F] border border-[#1F2937] text-gray-400 hover:text-white disabled:opacity-50"
                        >
                          <FileJson size={14} /> JSON
                        </button>
                        {(t.status === 'COMPLETED' || t.status === 'REVIEWED') && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === t.id}
                              onClick={() => decision(t.id, 'approve')}
                              className="flex items-center gap-1 px-2 py-1.5 rounded-[8px] text-xs bg-green-900/20 border border-green-800/40 text-green-400 hover:bg-green-900/30 disabled:opacity-50"
                            >
                              <CheckCircle size={14} /> Approve
                            </button>
                            <button
                              type="button"
                              disabled={busyId === t.id}
                              onClick={() => decision(t.id, 'reject')}
                              className="flex items-center gap-1 px-2 py-1.5 rounded-[8px] text-xs bg-red-900/20 border border-red-800/40 text-red-400 hover:bg-red-900/30 disabled:opacity-50"
                            >
                              <XCircle size={14} /> Reject
                            </button>
                            <button
                              type="button"
                              disabled={busyId === t.id}
                              onClick={() => recheck(t.id)}
                              className="flex items-center gap-1 px-2 py-1.5 rounded-[8px] text-xs bg-amber-900/20 border border-amber-800/40 text-amber-400 hover:bg-amber-900/30 disabled:opacity-50"
                              title="Send back for recheck"
                            >
                              <RotateCcw size={14} /> Re-check
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!loading && selectedBatchId && tasks.length === 0 && (
            <p className="p-8 text-center text-gray-600 text-sm">No tasks in this project.</p>
          )}
        </div>
      </div>

      {jsonModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#111827] border border-[#1F2937] rounded-[16px] w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#1F2937]">
              <div>
                <h3 className="font-bold text-white">Annotation export · Task #{jsonModal.taskId}</h3>
                <p className="text-xs text-gray-500 mt-1">
                  {jsonModal.annotatorName && <span>Annotator: {jsonModal.annotatorName}</span>}
                  {jsonModal.annotatorEmail && <span className="text-gray-600"> · {jsonModal.annotatorEmail}</span>}
                  {jsonModal.isValid === false && (
                    <span className="block text-red-400 font-semibold mt-1">Invalid annotation (annotator flagged)</span>
                  )}
                  {jsonModal.submittedAt && (
                    <span className="block text-gray-600">Submitted: {formatWhen(jsonModal.submittedAt)}</span>
                  )}
                  {jsonModal.reviewerName && (
                    <span className="block text-gray-600">
                      Reviewer: {jsonModal.reviewerName}
                      {jsonModal.reviewedAt ? ` · ${formatWhen(jsonModal.reviewedAt)}` : ''}
                    </span>
                  )}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={downloadJson}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-[8px] text-xs text-white"
                  style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}
                >
                  <Download size={14} /> Download
                </button>
                <button
                  type="button"
                  onClick={() => setJsonModal(null)}
                  className="px-3 py-1.5 rounded-[8px] text-xs text-gray-400 hover:text-white bg-[#0A0A0F] border border-[#1F2937]"
                >
                  Close
                </button>
              </div>
            </div>
            <pre className="flex-1 overflow-auto p-4 text-xs text-gray-400 font-mono whitespace-pre-wrap">
              {JSON.stringify(jsonModal, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskMonitoring;
