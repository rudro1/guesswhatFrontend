import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Music, Mail, Lock, ArrowRight, AlertCircle, UserPlus, CheckCircle, Info } from 'lucide-react';
import api from '../api/axios';
import useStore from '../store/useStore';

// ─── tiny tab pill ────────────────────────────────────────────────────────────
const Tab = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    className={`flex-1 py-2.5 text-sm font-semibold rounded-[10px] transition-all duration-200 ${
      active ? 'text-white' : 'text-gray-500 hover:text-gray-300'
    }`}
    style={active ? { background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' } : {}}
  >
    {children}
  </button>
);

// ─── input with icon ─────────────────────────────────────────────────────────
const Field = ({ icon: Icon, ...props }) => (
  <div className="relative">
    <Icon className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" size={17} />
    <input
      {...props}
      className="w-full bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] py-2.5 pl-10 pr-4 text-white text-sm outline-none focus:border-blue-500 transition-all duration-200 placeholder:text-gray-600"
    />
  </div>
);

// ─────────────────────────────────────────────────────────────────────────────
const LoginPage = () => {
  const navigate = useNavigate();
  const setAuth = useStore((s) => s.setAuth);
  const [tab, setTab] = useState('login'); // 'login' | 'request'

  // login state
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError]     = useState('');

  // request-access state
  const [reqName,  setReqName]   = useState('');
  const [reqEmail, setReqEmail]  = useState('');
  const [reqRole,  setReqRole]   = useState('ANNOTATOR');
  const [reqNote,  setReqNote]   = useState('');
  const [reqLoading, setReqLoading] = useState(false);
  const [reqError,   setReqError]   = useState('');
  const [reqDone,    setReqDone]    = useState(false);

  // ── login ──────────────────────────────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      const { data } = await api.post('/auth/login', { email: email.trim(), password });
      setAuth(data.user, data.token, data.refreshToken);
      window.dispatchEvent(new Event('auth-change'));
      if (data.user.role === 'ADMIN')    navigate('/admin');
      else if (data.user.role === 'REVIEWER') navigate('/reviewer');
      else navigate('/annotate');
    } catch (err) {
      setLoginError(err.response?.data?.error || 'Incorrect email or password.');
    } finally {
      setLoginLoading(false);
    }
  };

  // ── request access ─────────────────────────────────────────────────────────
  const handleRequest = async (e) => {
    e.preventDefault();
    setReqLoading(true);
    setReqError('');
    try {
      await api.post('/auth/request-access', {
        name:  reqName.trim(),
        email: reqEmail.trim(),
        role:  reqRole,
        note:  reqNote.trim(),
      });
      setReqDone(true);
    } catch (err) {
      setReqError(err.response?.data?.error || 'Request failed. Please try again.');
    } finally {
      setReqLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0A0A0F] p-6">
      <div className="w-full max-w-md space-y-8">

        {/* Logo */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center p-4 rounded-2xl mb-1"
            style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
            <Music size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Guess What</h1>
          <p className="text-gray-500 text-sm">Professional Audio Annotation Platform</p>
        </div>

        {/* Card */}
        <div className="bg-[#111827] rounded-[12px] border border-[#1F2937] p-8 shadow-2xl space-y-6">

          {/* Tabs */}
          <div className="flex gap-1 bg-[#0A0A0F] rounded-[12px] p-1">
            <Tab active={tab === 'login'}   onClick={() => setTab('login')}>Sign In</Tab>
            <Tab active={tab === 'request'} onClick={() => setTab('request')}>Request Access</Tab>
          </div>

          {/* ── LOGIN FORM ── */}
          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-400">Email address</label>
                <Field icon={Mail} type="email" required autoFocus
                  value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-400">Password</label>
                <Field icon={Lock} type="password" required
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••" />
              </div>

              {loginError && (
                <div className="flex items-center gap-2 p-3 bg-red-900/20 border border-red-800/50 rounded-[12px] text-red-400 text-sm">
                  <AlertCircle size={15} /> {loginError}
                </div>
              )}

              <button type="submit" disabled={loginLoading}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-[12px] font-semibold text-white transition-all duration-200 disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
                {loginLoading ? 'Signing in…' : 'Sign In'}
                {!loginLoading && <ArrowRight size={16} />}
              </button>

              {/* hint */}
              <p className="text-center text-xs text-gray-600 pt-1">
                Don't have credentials?{' '}
                <button type="button" onClick={() => setTab('request')}
                  className="text-blue-500 hover:text-blue-400 transition-colors">
                  Request access →
                </button>
              </p>
            </form>
          )}

          {/* ── REQUEST ACCESS FORM ── */}
          {tab === 'request' && !reqDone && (
            <form onSubmit={handleRequest} className="space-y-4">
              <div className="flex items-start gap-2 p-3 bg-blue-900/10 border border-blue-900/30 rounded-[12px] text-blue-400 text-xs leading-relaxed">
                <Info size={14} className="mt-0.5 shrink-0" />
                Your request will be sent to the platform admin. Once approved, you'll
                receive your login credentials via email or directly from your admin.
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-400">Full name</label>
                <Field icon={UserPlus} type="text" required
                  value={reqName} onChange={(e) => setReqName(e.target.value)}
                  placeholder="Your full name" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-400">Email address</label>
                <Field icon={Mail} type="email" required
                  value={reqEmail} onChange={(e) => setReqEmail(e.target.value)}
                  placeholder="your@email.com" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-400">Requested role</label>
                <select required value={reqRole} onChange={(e) => setReqRole(e.target.value)}
                  className="w-full bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200">
                  <option value="ANNOTATOR">Annotator — label audio segments</option>
                  <option value="REVIEWER">Reviewer — review & audit annotations</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-400">Note to admin <span className="text-gray-600">(optional)</span></label>
                <textarea value={reqNote} onChange={(e) => setReqNote(e.target.value)}
                  rows={2} placeholder="Why do you need access? Any context..."
                  className="w-full bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] px-3 py-2 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200 resize-none placeholder:text-gray-600" />
              </div>

              {reqError && (
                <div className="flex items-center gap-2 p-3 bg-red-900/20 border border-red-800/50 rounded-[12px] text-red-400 text-sm">
                  <AlertCircle size={15} /> {reqError}
                </div>
              )}

              <button type="submit" disabled={reqLoading}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-[12px] font-semibold text-white transition-all duration-200 disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
                {reqLoading ? 'Sending…' : 'Send Request'}
                {!reqLoading && <ArrowRight size={16} />}
              </button>
            </form>
          )}

          {/* ── REQUEST SENT CONFIRMATION ── */}
          {tab === 'request' && reqDone && (
            <div className="flex flex-col items-center gap-5 py-6">
              <div className="p-4 rounded-full bg-green-900/20">
                <CheckCircle size={40} className="text-green-400" />
              </div>
              <div className="text-center space-y-1">
                <h3 className="font-bold text-white text-lg">Request Sent!</h3>
                <p className="text-gray-400 text-sm">
                  Your access request has been submitted. The admin will create your
                  account and share credentials with you.
                </p>
              </div>
              <button onClick={() => { setReqDone(false); setTab('login'); setReqName(''); setReqEmail(''); setReqNote(''); }}
                className="text-sm text-blue-400 hover:text-blue-300 transition-colors">
                ← Back to sign in
              </button>
            </div>
          )}
        </div>

        {/* Footer hint */}
        <p className="text-center text-xs text-gray-700">
          Platform accounts are provisioned by your admin only.
        </p>
      </div>
    </div>
  );
};

export default LoginPage;