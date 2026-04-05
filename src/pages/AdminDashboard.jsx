import React, { useEffect, useState } from 'react';
import { LayoutDashboard, Upload, Users, ClipboardList, Layers, ListTree, Activity } from 'lucide-react';
import useStore from '../store/useStore';
import api from '../api/axios';
import BulkUpload from '../components/admin/BulkUpload';
import UserManager from '../components/admin/UserManager';
import TaskAssignment from '../components/admin/TaskAssignment';
import TemplateLibrary from '../components/admin/TemplateEditor/TemplateLibrary';
import TaskMonitoring from '../components/admin/TaskMonitoring';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Bulk Upload', icon: Upload },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'assign', label: 'Assignments', icon: ClipboardList },
  { id: 'tasks', label: 'Task Monitor', icon: ListTree },
  { id: 'templates', label: 'Templates', icon: Layers },
];

const StatCard = ({ label, value, color }) => (
  <div className="bg-[#111827] rounded-[12px] border border-[#1F2937] p-6">
    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">{label}</p>
    <p className={`text-3xl font-bold ${color}`}>{value ?? '—'}</p>
  </div>
);

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const { adminStats, fetchAdminStats } = useStore();
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    if (activeTab !== 'dashboard') return undefined;
    fetchAdminStats();
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get('/admin/batches');
        if (!cancelled) setProjects(data.batches || []);
      } catch {
        if (!cancelled) setProjects([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab, fetchAdminStats]);

  return (
    <div className="space-y-8">
      <div className="flex gap-1 bg-[#111827] border border-[#1F2937] rounded-[12px] p-1 w-fit">
        {TABS.map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-[10px] text-sm font-medium transition-all duration-200 ${
              activeTab === tab.id
                ? 'text-white'
                : 'text-gray-500 hover:text-gray-300'
            }`}
            style={activeTab === tab.id ? { background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' } : {}}>
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'dashboard' && (
        <div className="space-y-8">
          <h2 className="text-2xl font-bold text-white">Overview</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard label="Total Tasks" value={adminStats?.tasks?.total} color="text-white" />
            <StatCard label="Pending" value={adminStats?.tasks?.pending} color="text-yellow-400" />
            <StatCard label="Completed" value={adminStats?.tasks?.completed} color="text-green-400" />
            <StatCard label="Reviewed" value={adminStats?.tasks?.reviewed} color="text-purple-400" />
          </div>
          {projects.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <Activity size={20} className="text-blue-400" /> Project health
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {projects.map((p) => (
                  <div
                    key={p.uploadBatchId}
                    className="bg-[#111827] rounded-[12px] border border-[#1F2937] p-4 space-y-3"
                  >
                    <p className="text-sm font-semibold text-white truncate" title={p.batchName}>{p.batchName}</p>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-xs">
                      <span className="text-gray-500">Total</span>
                      <span className="text-gray-300 font-mono text-right">{p.totalTasks}</span>
                      <span className="text-gray-500">Annotated</span>
                      <span className="text-green-400 font-mono text-right">{p.annotatedCount}</span>
                      <span className="text-gray-500">Reviewed</span>
                      <span className="text-purple-400 font-mono text-right">{p.reviewedCount}</span>
                      <span className="text-gray-500">Remaining</span>
                      <span className="text-amber-400 font-mono text-right">{p.remainingCount}</span>
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-gray-600 mb-1">
                        <span>Client readiness</span>
                        <span>{p.clientReadinessPct}%</span>
                      </div>
                      <div className="h-2 bg-[#0A0A0F] rounded-full overflow-hidden border border-[#1F2937]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500"
                          style={{ width: `${Math.min(100, p.clientReadinessPct)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-[#111827] rounded-[12px] border border-[#1F2937] p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Recent Activity</h3>
            {adminStats?.recent?.length > 0 ? (
              <div className="space-y-2">
                {adminStats.recent.map((a, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-[#1F2937] last:border-0">
                    <span className="text-sm text-gray-400">Task #{a.taskId}</span>
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      a.status === 'REVIEWED' ? 'bg-purple-900/30 text-purple-400' :
                      a.status === 'SUBMITTED' ? 'bg-green-900/30 text-green-400' :
                      'bg-yellow-900/30 text-yellow-400'
                    }`}>{a.status}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600 text-sm">No recent activity</p>
            )}
          </div>
        </div>
      )}

      {activeTab === 'upload' && <BulkUpload />}
      {activeTab === 'users' && <UserManager />}
      {activeTab === 'assign' && <TaskAssignment />}
      {activeTab === 'tasks' && <TaskMonitoring />}
      {activeTab === 'templates' && (
        <div className="space-y-8">
          <TemplateLibrary />
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
