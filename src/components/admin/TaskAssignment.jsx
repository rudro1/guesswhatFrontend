import React, { useEffect, useState } from 'react';
import { CheckCircle, AlertCircle, ArrowRight } from 'lucide-react';
import api from '../../api/axios';
import useStore from '../../store/useStore';

const TaskAssignment = () => {
  const { users, fetchUsers } = useStore();
  const [form, setForm] = useState({ userId: '', startTaskId: '', endTaskId: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [taskRange, setTaskRange] = useState({ min: null, max: null });

  useEffect(() => {
    fetchUsers();
    fetchTaskRange();
  }, []);

  const fetchTaskRange = async () => {
    try {
      const { data } = await api.get('/tasks?limit=1&page=1');
      if (data.total > 0) {
        setTaskRange({ min: 1, max: data.total });
      }
    } catch (_) {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const { data } = await api.post('/admin/assign', {
        userId: form.userId,
        startTaskId: parseInt(form.startTaskId),
        endTaskId: parseInt(form.endTaskId),
      });
      setSuccess(data.message);
      setForm({ userId: '', startTaskId: '', endTaskId: '' });
      await fetchUsers();
    } catch (err) {
      setError(err.response?.data?.error || 'Assignment failed');
    } finally {
      setLoading(false);
    }
  };

  const annotators = users.filter((u) => u.role === 'ANNOTATOR');

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white">Task Assignment</h2>

      {taskRange.max && (
        <div className="bg-[#111827] border border-[#1F2937] rounded-[12px] p-4 text-sm text-gray-400">
          Available task range: <span className="text-white font-semibold">#{taskRange.min} – #{taskRange.max}</span>
          <span className="ml-2 text-gray-600">({taskRange.max} total tasks)</span>
        </div>
      )}

      <div className="bg-[#111827] border border-[#1F2937] rounded-[12px] p-6">
        <h3 className="font-semibold text-white mb-6">Assign Task Range</h3>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1">
            <label className="text-xs text-gray-400 font-medium">Select Annotator</label>
            <select required value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })}
              className="w-full bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200">
              <option value="">Choose an annotator...</option>
              {annotators.map((u) => (
                <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs text-gray-400 font-medium">Start Task ID</label>
              <input type="number" required min={1} value={form.startTaskId}
                onChange={(e) => setForm({ ...form, startTaskId: e.target.value })}
                className="w-full bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200"
                placeholder="e.g. 1" />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-400 font-medium">End Task ID</label>
              <input type="number" required min={1} value={form.endTaskId}
                onChange={(e) => setForm({ ...form, endTaskId: e.target.value })}
                className="w-full bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200"
                placeholder="e.g. 100" />
            </div>
          </div>

          {form.startTaskId && form.endTaskId && parseInt(form.endTaskId) >= parseInt(form.startTaskId) && (
            <div className="flex items-center gap-2 text-sm text-gray-400 bg-blue-900/10 border border-blue-900/30 rounded-[12px] p-3">
              <ArrowRight size={14} className="text-blue-400" />
              {parseInt(form.endTaskId) - parseInt(form.startTaskId) + 1} tasks will be assigned
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 p-3 bg-green-900/20 border border-green-800/50 rounded-[12px] text-green-400 text-sm">
              <CheckCircle size={16} /> {success}
            </div>
          )}
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-900/20 border border-red-800/50 rounded-[12px] text-red-400 text-sm">
              <AlertCircle size={16} /> {error}
            </div>
          )}

          <button type="submit" disabled={loading}
            className="w-full py-3 rounded-[12px] font-semibold text-white transition-all duration-200 disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
            {loading ? 'Assigning...' : 'Confirm Assignment'}
          </button>
        </form>
      </div>

      {/* Current assignments table */}
      <div className="bg-[#111827] border border-[#1F2937] rounded-[12px] p-6">
        <h3 className="font-semibold text-white mb-4">Current Assignments</h3>
        <div className="space-y-2">
          {annotators.filter((u) => u.assignment).map((u) => (
            <div key={u.id} className="flex items-center justify-between p-3 bg-[#0A0A0F] rounded-[12px]">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
                  style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
                  {u.name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{u.name}</p>
                  <p className="text-xs text-gray-500">{u.email}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-300">Tasks #{u.assignment.startTaskId} – #{u.assignment.endTaskId}</p>
                {u.progress && (
                  <p className="text-xs text-gray-500">{u.progress.completed}/{u.progress.total} done</p>
                )}
              </div>
            </div>
          ))}
          {annotators.filter((u) => u.assignment).length === 0 && (
            <p className="text-gray-600 text-sm text-center py-4">No assignments yet</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskAssignment;
