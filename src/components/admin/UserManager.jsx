// import React, { useEffect, useState } from 'react';
// import { UserPlus, Users, CheckCircle, X, AlertCircle } from 'lucide-react';
// import api from '../../api/axios';
// import useStore from '../../store/useStore';

// const ROLE_COLORS = { ANNOTATOR: 'text-blue-400 bg-blue-900/20', REVIEWER: 'text-purple-400 bg-purple-900/20' };

// const UserManager = () => {
//   const { users, fetchUsers } = useStore();
//   const [showForm, setShowForm] = useState(false);
//   const [form, setForm] = useState({ email: '', password: '', name: '', role: 'ANNOTATOR' });
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');
//   const [success, setSuccess] = useState('');

//   useEffect(() => { fetchUsers(); }, []);

//   const handleCreate = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     setError('');
//     setSuccess('');
//     try {
//       await api.post('/admin/users', form);
//       setSuccess(`User ${form.name} created successfully`);
//       setForm({ email: '', password: '', name: '', role: 'ANNOTATOR' });
//       setShowForm(false);
//       await fetchUsers();
//     } catch (err) {
//       setError(err.response?.data?.error || 'Failed to create user');
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="space-y-6">
//       <div className="flex items-center justify-between">
//         <h2 className="text-2xl font-bold text-white">User Management</h2>
//         <button onClick={() => setShowForm(!showForm)}
//           className="flex items-center gap-2 px-4 py-2 rounded-[12px] font-semibold text-white text-sm transition-all duration-200"
//           style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
//           <UserPlus size={16} /> Add User
//         </button>
//       </div>

//       {success && (
//         <div className="flex items-center gap-2 p-3 bg-green-900/20 border border-green-800/50 rounded-[12px] text-green-400 text-sm">
//           <CheckCircle size={16} /> {success}
//         </div>
//       )}
//       {error && (
//         <div className="flex items-center gap-2 p-3 bg-red-900/20 border border-red-800/50 rounded-[12px] text-red-400 text-sm">
//           <AlertCircle size={16} /> {error}
//         </div>
//       )}

//       {showForm && (
//         <div className="bg-[#111827] border border-[#1F2937] rounded-[12px] p-6 space-y-4">
//           <div className="flex items-center justify-between">
//             <h3 className="font-semibold text-white">Create New User</h3>
//             <button onClick={() => setShowForm(false)} className="text-gray-500 hover:text-white"><X size={18}/></button>
//           </div>
//           <form onSubmit={handleCreate} className="grid grid-cols-2 gap-4">
//             {[
//               { label: 'Full Name', key: 'name', type: 'text', placeholder: 'John Doe' },
//               { label: 'Email', key: 'email', type: 'email', placeholder: 'john@example.com' },
//               { label: 'Password', key: 'password', type: 'password', placeholder: 'Min 8 characters' },
//             ].map(({ label, key, type, placeholder }) => (
//               <div key={key} className="space-y-1">
//                 <label className="text-xs text-gray-400 font-medium">{label}</label>
//                 <input type={type} required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })}
//                   placeholder={placeholder}
//                   className="w-full bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] px-3 py-2 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200" />
//               </div>
//             ))}
//             <div className="space-y-1">
//               <label className="text-xs text-gray-400 font-medium">Role</label>
//               <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}
//                 className="w-full bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] px-3 py-2 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200">
//                 <option value="ANNOTATOR">Annotator</option>
//                 <option value="REVIEWER">Reviewer</option>
//               </select>
//             </div>
//             <div className="col-span-2 flex gap-3 pt-2">
//               <button type="button" onClick={() => setShowForm(false)}
//                 className="flex-1 py-2 bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] text-sm text-gray-400 hover:text-white transition-all duration-200">
//                 Cancel
//               </button>
//               <button type="submit" disabled={loading}
//                 className="flex-1 py-2 rounded-[12px] text-sm font-semibold text-white disabled:opacity-50 transition-all duration-200"
//                 style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
//                 {loading ? 'Creating...' : 'Create User'}
//               </button>
//             </div>
//           </form>
//         </div>
//       )}

//       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
//         {users.map((u) => (
//           <div key={u.id} className="bg-[#111827] border border-[#1F2937] rounded-[12px] p-5 space-y-4">
//             <div className="flex items-center gap-3">
//               <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm"
//                 style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
//                 {u.name.charAt(0).toUpperCase()}
//               </div>
//               <div>
//                 <p className="font-semibold text-white text-sm">{u.name}</p>
//                 <p className="text-xs text-gray-500">{u.email}</p>
//               </div>
//             </div>
//             <div className="flex items-center justify-between pt-3 border-t border-[#1F2937]">
//               <span className={`text-xs font-medium px-2 py-1 rounded-full ${ROLE_COLORS[u.role] || 'text-gray-400'}`}>
//                 {u.role}
//               </span>
//               {u.assignment ? (
//                 <span className="text-xs text-gray-500">
//                   Tasks #{u.assignment.startTaskId}–#{u.assignment.endTaskId}
//                 </span>
//               ) : (
//                 <span className="text-xs text-gray-600">No assignment</span>
//               )}
//             </div>
//             {u.progress && u.progress.total > 0 && (
//               <div className="space-y-1">
//                 <div className="flex justify-between text-xs text-gray-500">
//                   <span>Progress</span>
//                   <span>{u.progress.completed}/{u.progress.total}</span>
//                 </div>
//                 <div className="h-1.5 bg-[#1F2937] rounded-full overflow-hidden">
//                   <div className="h-full rounded-full" style={{
//                     width: `${(u.progress.completed / u.progress.total) * 100}%`,
//                     background: 'linear-gradient(90deg,#3B82F6,#8B5CF6)'
//                   }} />
//                 </div>
//               </div>
//             )}
//           </div>
//         ))}
//         {users.length === 0 && (
//           <div className="col-span-3 flex flex-col items-center justify-center py-16 text-gray-600">
//             <Users size={40} className="mb-3" />
//             <p>No users created yet</p>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default UserManager;
import React, { useEffect, useState, useCallback } from 'react';
import {
  UserPlus, Users, CheckCircle, X, AlertCircle, Copy,
  Trash2, Clock, Bell, Eye, EyeOff, RefreshCw, Shield
} from 'lucide-react';
import api from '../../api/axios';
import useStore from '../../store/useStore';

// ─── helpers ──────────────────────────────────────────────────────────────────
const ROLE_STYLE = {
  ANNOTATOR: 'text-blue-400 bg-blue-900/20 border-blue-900/40',
  REVIEWER:  'text-purple-400 bg-purple-900/20 border-purple-900/40',
  ADMIN:     'text-yellow-400 bg-yellow-900/20 border-yellow-900/40',
};

/** Mongo lean docs use _id; Prisma users use id */
const recordId = (row) => {
  if (!row) return null;
  const v = row.id ?? row._id;
  if (v == null || v === '') return null;
  return typeof v === 'object' && typeof v.toString === 'function' ? v.toString() : String(v);
};

const genPassword = () => {
  const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$';
  return Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

const CopyBtn = ({ text, label = '' }) => {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={copy} title={`Copy ${label}`}
      className="p-1.5 rounded-[6px] text-gray-500 hover:text-blue-400 hover:bg-blue-900/10 transition-all duration-200">
      {copied ? <CheckCircle size={13} className="text-green-400" /> : <Copy size={13} />}
    </button>
  );
};

// ─── Create User Modal ────────────────────────────────────────────────────────
const CreateModal = ({ onClose, onCreated }) => {
  const [form, setForm] = useState({ name: '', email: '', role: 'ANNOTATOR', password: genPassword() });
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [done, setDone]       = useState(null); // created user creds

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data } = await api.post('/admin/users', form);
      setDone({ ...data, password: form.password });
      onCreated();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create user');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[#111827] border border-[#1F2937] rounded-[16px] w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1F2937]">
          <h3 className="font-bold text-white">{done ? 'User Created' : 'Create New User'}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors"><X size={18} /></button>
        </div>

        {!done ? (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Name */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-400">Full name</label>
              <input required value={form.name} onChange={(e) => set('name', e.target.value)}
                placeholder="e.g. Sarah Ahmed"
                className="w-full bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] px-3 py-2 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200" />
            </div>
            {/* Email */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-400">Email address</label>
              <input required type="email" value={form.email} onChange={(e) => set('email', e.target.value)}
                placeholder="sarah@example.com"
                className="w-full bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] px-3 py-2 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200" />
            </div>
            {/* Role */}
            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-400">Role</label>
              <div className="grid grid-cols-2 gap-2">
                {['ANNOTATOR', 'REVIEWER'].map((r) => (
                  <button key={r} type="button" onClick={() => set('role', r)}
                    className={`py-2 rounded-[10px] text-xs font-semibold border transition-all duration-200 ${
                      form.role === r
                        ? 'text-white border-transparent'
                        : 'bg-[#0A0A0F] border-[#1F2937] text-gray-500 hover:text-gray-300'
                    }`}
                    style={form.role === r ? { background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' } : {}}>
                    {r}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-600 mt-1">
                {form.role === 'ANNOTATOR'
                  ? 'Can label audio segments in their assigned task range.'
                  : 'Can review and audit completed annotations.'}
              </p>
            </div>
            {/* Password */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-gray-400">Password</label>
                <button type="button" onClick={() => set('password', genPassword())}
                  className="text-xs text-blue-500 hover:text-blue-400 flex items-center gap-1 transition-colors">
                  <RefreshCw size={11} /> Generate new
                </button>
              </div>
              <div className="relative">
                <input
                  required type={showPw ? 'text' : 'password'}
                  value={form.password} onChange={(e) => set('password', e.target.value)}
                  className="w-full bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] px-3 py-2 pr-9 text-sm text-white font-mono outline-none focus:border-blue-500 transition-all duration-200"
                />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <p className="text-xs text-gray-600">Share this password securely with the user after creation.</p>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-900/20 border border-red-800/50 rounded-[12px] text-red-400 text-sm">
                <AlertCircle size={14} /> {error}
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <button type="button" onClick={onClose}
                className="flex-1 py-2.5 bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] text-sm text-gray-400 hover:text-white transition-all duration-200">
                Cancel
              </button>
              <button type="submit" disabled={loading}
                className="flex-1 py-2.5 rounded-[12px] text-sm font-semibold text-white disabled:opacity-50 transition-all duration-200"
                style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
                {loading ? 'Creating…' : 'Create User'}
              </button>
            </div>
          </form>
        ) : (
          /* ── SUCCESS: show copyable credentials ── */
          <div className="p-6 space-y-5">
            <div className="flex flex-col items-center gap-3 py-2">
              <div className="p-3 bg-green-900/20 rounded-full">
                <CheckCircle size={32} className="text-green-400" />
              </div>
              <p className="text-sm text-gray-400 text-center">
                Account created for <span className="text-white font-semibold">{done.name}</span>.
                Share these credentials with them securely.
              </p>
            </div>

            <div className="bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] p-4 space-y-3">
              <div>
                <p className="text-xs text-gray-500 mb-1">Email</p>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white font-mono">{done.email}</span>
                  <CopyBtn text={done.email} label="email" />
                </div>
              </div>
              <div className="border-t border-[#1F2937]" />
              <div>
                <p className="text-xs text-gray-500 mb-1">Password</p>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white font-mono tracking-wider">{done.password}</span>
                  <CopyBtn text={done.password} label="password" />
                </div>
              </div>
              <div className="border-t border-[#1F2937]" />
              <div>
                <p className="text-xs text-gray-500 mb-1">Role</p>
                <span className={`text-xs font-medium px-2 py-1 rounded-full border ${ROLE_STYLE[done.role]}`}>
                  {done.role}
                </span>
              </div>
            </div>

            {/* Copy all at once */}
            <button
              onClick={() => navigator.clipboard.writeText(`Email: ${done.email}\nPassword: ${done.password}\nRole: ${done.role}\nLogin at: ${window.location.origin}/login`)}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] text-sm text-gray-400 hover:text-white transition-all duration-200">
              <Copy size={14} /> Copy All Credentials
            </button>

            <button onClick={onClose}
              className="w-full py-2.5 rounded-[12px] text-sm font-semibold text-white transition-all duration-200"
              style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Approve Request Modal ────────────────────────────────────────────────────
const ApproveModal = ({ request, onClose, onApproved }) => {
  const [role, setRole]       = useState(request.role || 'ANNOTATOR');
  const [password, setPassword] = useState(genPassword());
  const [loading, setLoading]  = useState(false);
  const [error, setError]      = useState('');
  const [done, setDone]        = useState(null);

  const handleApprove = async () => {
    const requestId = recordId(request);
    if (!requestId) {
      setError('Invalid request: missing id');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.post('/admin/users', {
        name:     request.name,
        email:    request.email,
        role,
        password,
      });
      await api.delete(`/auth/request-access/${requestId}`);
      setDone({ name: request.name, email: request.email, password, role });
      onApproved();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to approve');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-[#111827] border border-[#1F2937] rounded-[16px] w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1F2937]">
          <h3 className="font-bold text-white">{done ? 'Request Approved' : 'Approve Access Request'}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors"><X size={18} /></button>
        </div>

        {!done ? (
          <div className="p-6 space-y-4">
            <div className="bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] p-4 space-y-2">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm"
                  style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
                  {request.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{request.name}</p>
                  <p className="text-xs text-gray-500">{request.email}</p>
                </div>
              </div>
              {request.note && (
                <p className="text-xs text-gray-400 bg-[#111827] rounded-[8px] p-2 mt-2 italic">
                  "{request.note}"
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-gray-400">Assign role</label>
              <div className="grid grid-cols-2 gap-2">
                {['ANNOTATOR', 'REVIEWER'].map((r) => (
                  <button key={r} type="button" onClick={() => setRole(r)}
                    className={`py-2 rounded-[10px] text-xs font-semibold border transition-all duration-200 ${
                      role === r ? 'text-white border-transparent' : 'bg-[#0A0A0F] border-[#1F2937] text-gray-500 hover:text-gray-300'
                    }`}
                    style={role === r ? { background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' } : {}}>
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-gray-400">Initial password</label>
                <button type="button" onClick={() => setPassword(genPassword())}
                  className="text-xs text-blue-500 hover:text-blue-400 flex items-center gap-1 transition-colors">
                  <RefreshCw size={11} /> Regenerate
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex-1 font-mono text-sm text-white bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] px-3 py-2">
                  {password}
                </span>
                <CopyBtn text={password} label="password" />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-900/20 border border-red-800/50 rounded-[12px] text-red-400 text-sm">
                <AlertCircle size={14} /> {error}
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <button onClick={onClose}
                className="flex-1 py-2.5 bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] text-sm text-gray-400 hover:text-white transition-all duration-200">
                Cancel
              </button>
              <button onClick={handleApprove} disabled={loading}
                className="flex-1 py-2.5 rounded-[12px] text-sm font-semibold text-white disabled:opacity-50 transition-all duration-200"
                style={{ background: 'linear-gradient(135deg,#10B981,#3B82F6)' }}>
                {loading ? 'Approving…' : 'Approve & Create Account'}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-4">
            <div className="flex flex-col items-center gap-3 py-2">
              <div className="p-3 bg-green-900/20 rounded-full">
                <CheckCircle size={32} className="text-green-400" />
              </div>
              <p className="text-sm text-gray-400 text-center">
                Account created for <span className="text-white font-semibold">{done.name}</span>.
              </p>
            </div>
            <div className="bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] p-4 space-y-3 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Email</span>
                <div className="flex items-center gap-1">
                  <span className="text-white font-mono">{done.email}</span>
                  <CopyBtn text={done.email} />
                </div>
              </div>
              <div className="border-t border-[#1F2937]" />
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Password</span>
                <div className="flex items-center gap-1">
                  <span className="text-white font-mono tracking-wider">{done.password}</span>
                  <CopyBtn text={done.password} />
                </div>
              </div>
            </div>
            <button onClick={onClose}
              className="w-full py-2.5 rounded-[12px] text-sm font-semibold text-white"
              style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
const UserManager = () => {
  const { users, fetchUsers } = useStore();
  const [requests, setRequests]         = useState([]);
  const [showCreate, setShowCreate]     = useState(false);
  const [approvingReq, setApprovingReq] = useState(null);
  const [deleting, setDeleting]         = useState(false);
  const [tab, setTab]                   = useState('users'); // 'users' | 'requests'
  const [globalMsg, setGlobalMsg]       = useState({ type: '', text: '' });

  const flash = (type, text) => {
    setGlobalMsg({ type, text });
    setTimeout(() => setGlobalMsg({ type: '', text: '' }), 4000);
  };

  const loadRequests = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/request-access');
      setRequests(data);
    } catch (_) {
      setRequests([]);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
    loadRequests();
  }, []);

  const handleDelete = async (userId, userName) => {
    if (!userId) return;
    if (!confirm(`Delete user "${userName}"? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/users/${userId}`);
      flash('success', `${userName} deleted.`);
      fetchUsers();
    } catch (err) {
      flash('error', err.response?.data?.error || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-2xl font-bold text-white">User Management</h2>
        <button onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-[12px] font-semibold text-white text-sm transition-all duration-200"
          style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
          <UserPlus size={15} /> Create User
        </button>
      </div>

      {/* Global flash */}
      {globalMsg.text && (
        <div className={`flex items-center gap-2 p-3 rounded-[12px] text-sm border ${
          globalMsg.type === 'success'
            ? 'bg-green-900/20 border-green-800/50 text-green-400'
            : 'bg-red-900/20 border-red-800/50 text-red-400'
        }`}>
          {globalMsg.type === 'success' ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
          {globalMsg.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-[#111827] border border-[#1F2937] rounded-[12px] p-1 w-fit">
        {[
          { id: 'users', label: `Users (${users.length})`, icon: Users },
          { id: 'requests', label: `Access Requests`, icon: Bell,
            badge: pendingCount > 0 ? pendingCount : null },
        ].map(({ id, label, icon: Icon, badge }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`relative flex items-center gap-2 px-4 py-2 rounded-[10px] text-sm font-medium transition-all duration-200 ${
              tab === id ? 'text-white' : 'text-gray-500 hover:text-gray-300'
            }`}
            style={tab === id ? { background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' } : {}}>
            <Icon size={15} /> {label}
            {badge && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-white text-[10px] font-bold flex items-center justify-center">
                {badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── USERS TAB ── */}
      {tab === 'users' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {users.map((u) => (
            <div key={recordId(u) || u.email} className="bg-[#111827] border border-[#1F2937] rounded-[12px] p-5 space-y-4 group">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                    style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-white text-sm leading-tight">{u.name}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <p className="text-xs text-gray-500">{u.email}</p>
                      <CopyBtn text={u.email} label="email" />
                    </div>
                  </div>
                </div>
                {u.role !== 'ADMIN' && (
                  <button onClick={() => handleDelete(recordId(u), u.name)} disabled={deleting}
                    className="opacity-0 group-hover:opacity-100 p-1.5 text-gray-600 hover:text-red-400 hover:bg-red-900/10 rounded-[8px] transition-all duration-200">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#1F2937]">
                <span className={`text-xs font-medium px-2 py-1 rounded-full border ${ROLE_STYLE[u.role] || 'text-gray-400 bg-gray-800 border-gray-700'}`}>
                  {u.role === 'ADMIN' && <Shield size={10} className="inline mr-1" />}
                  {u.role}
                </span>
                {u.assignment ? (
                  <span className="text-xs text-gray-500">
                    Tasks #{u.assignment.startTaskId}–#{u.assignment.endTaskId}
                  </span>
                ) : u.role !== 'ADMIN' ? (
                  <span className="text-xs text-gray-700 italic">No assignment</span>
                ) : null}
              </div>

              {u.progress && u.progress.total > 0 && (
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Progress</span>
                    <span>{u.progress.completed}/{u.progress.total}</span>
                  </div>
                  <div className="h-1.5 bg-[#0A0A0F] rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${(u.progress.completed / u.progress.total) * 100}%`,
                        background: 'linear-gradient(90deg,#3B82F6,#8B5CF6)'
                      }} />
                  </div>
                </div>
              )}
            </div>
          ))}

          {users.length === 0 && (
            <div className="col-span-3 flex flex-col items-center justify-center py-16 text-gray-600 bg-[#111827] border-2 border-dashed border-[#1F2937] rounded-[12px]">
              <Users size={40} className="mb-3" />
              <p className="font-medium">No users yet</p>
              <p className="text-sm mt-1">Click "Create User" to add your first annotator or reviewer.</p>
            </div>
          )}
        </div>
      )}

      {/* ── ACCESS REQUESTS TAB ── */}
      {tab === 'requests' && (
        <div className="space-y-3">
          {requests.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-gray-600 bg-[#111827] border-2 border-dashed border-[#1F2937] rounded-[12px]">
              <Bell size={40} className="mb-3" />
              <p className="font-medium">No access requests</p>
              <p className="text-sm mt-1">New requests from the login page will appear here.</p>
            </div>
          )}

          {requests.map((req) => (
            <div key={recordId(req) || req.email}
              className={`bg-[#111827] border rounded-[12px] p-5 flex items-center justify-between gap-4 ${
                req.status === 'PENDING' ? 'border-yellow-900/40' : 'border-[#1F2937] opacity-60'
              }`}>
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                  style={{ background: 'linear-gradient(135deg,#F59E0B,#EF4444)' }}>
                  {req.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-white text-sm">{req.name}</p>
                    <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${ROLE_STYLE[req.role] || ''}`}>
                      {req.role}
                    </span>
                    {req.status === 'APPROVED' && (
                      <span className="text-xs text-green-400 bg-green-900/20 px-1.5 py-0.5 rounded-full">Approved</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 truncate">{req.email}</p>
                  {req.note && <p className="text-xs text-gray-600 mt-1 italic truncate">"{req.note}"</p>}
                  <div className="flex items-center gap-1 mt-1 text-xs text-gray-700">
                    <Clock size={10} />
                    {new Date(req.createdAt).toLocaleDateString()} {new Date(req.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>

              {req.status === 'PENDING' && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={async () => {
                      const rid = recordId(req);
                      if (!rid) return;
                      try {
                        await api.delete(`/auth/request-access/${rid}`);
                        flash('success', 'Request dismissed.');
                        loadRequests();
                      } catch (_) {}
                    }}
                    className="px-3 py-1.5 text-xs text-gray-500 bg-[#0A0A0F] border border-[#1F2937] rounded-[8px] hover:text-red-400 hover:border-red-900/50 transition-all duration-200">
                    Dismiss
                  </button>
                  <button onClick={() => setApprovingReq(req)}
                    className="px-3 py-1.5 text-xs font-semibold text-white rounded-[8px] transition-all duration-200"
                    style={{ background: 'linear-gradient(135deg,#10B981,#3B82F6)' }}>
                    Approve →
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      {showCreate && (
        <CreateModal
          onClose={() => setShowCreate(false)}
          onCreated={() => { fetchUsers(); flash('success', 'User account created successfully.'); }}
        />
      )}
      {approvingReq && (
        <ApproveModal
          request={approvingReq}
          onClose={() => setApprovingReq(null)}
          onApproved={() => { fetchUsers(); loadRequests(); flash('success', 'Request approved and account created.'); }}
        />
      )}
    </div>
  );
};

export default UserManager;