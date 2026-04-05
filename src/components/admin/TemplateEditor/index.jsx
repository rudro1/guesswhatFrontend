import React, { useState, useEffect } from 'react';
import { Eye, Code, Layout, Save, AlertCircle, CheckCircle } from 'lucide-react';
import api from '../../../api/axios';
import VisualBuilder from './VisualBuilder';
import XmlEditor from './XmlEditor';
import PreviewMode from './PreviewMode';
import { configToXml } from './xmlUtils';

const MODES = [
  { id: 'visual', label: 'Visual Builder', icon: Layout },
  { id: 'xml', label: 'XML Editor', icon: Code },
  { id: 'preview', label: 'Preview', icon: Eye },
];

const DEFAULT_CONFIG = {
  name: 'New Template',
  description: '',
  categories: [
    { value: 'Speech', visible: true, color: '#3B82F6' },
    { value: 'Noise', visible: true, color: '#EF4444' },
    { value: 'Silence', visible: true, color: '#6B7280' },
    { value: 'Overlap', visible: true, color: '#F59E0B' },
    { value: 'Music', visible: true, color: '#8B5CF6' },
    { value: 'Inaudible', visible: true, color: '#EC4899' },
  ],
  defaultFields: {
    speaker: { visible: true, required: false, showFor: 'Speech' },
    transcription: { visible: true, required: false, showFor: 'Speech' },
    fillerWords: { visible: true, showFor: 'Speech' },
  },
  fillerWords: [
    { value: 'um', insertAs: '#um' },
    { value: 'ah', insertAs: '#ah' },
    { value: 'like', insertAs: '#like' },
    { value: 'uh', insertAs: '#uh' },
  ],
  allowCustomFiller: true,
  customFields: [],
  waveform: { minSegmentDuration: 0.15, defaultZoom: 50, playbackSpeeds: [0.5, 1, 1.5, 2] },
};

const TemplateEditor = ({ editingTemplate, onSaved }) => {
  const [mode, setMode] = useState('visual');
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [xmlValue, setXmlValue] = useState('');
  const [xmlError, setXmlError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  useEffect(() => {
    if (editingTemplate) {
      setConfig({ ...DEFAULT_CONFIG, ...editingTemplate.parsedConfig, name: editingTemplate.name, description: editingTemplate.description || '' });
      setXmlValue(editingTemplate.xmlConfig);
    } else {
      const generated = configToXml(DEFAULT_CONFIG);
      setXmlValue(generated);
    }
  }, [editingTemplate]);

  // When config changes in visual mode, sync XML
  const handleConfigChange = (newConfig) => {
    setConfig(newConfig);
    setXmlValue(configToXml(newConfig));
  };

  // When XML changes, validate and sync config
  const handleXmlChange = (newXml) => {
    setXmlValue(newXml);
    // Validate on server
    api.post('/templates/validate', { xmlConfig: newXml })
      .then(({ data }) => {
        if (data.valid) {
          setXmlError('');
          setConfig((prev) => ({ ...prev, ...data.parsedConfig }));
        } else {
          setXmlError(data.error);
        }
      })
      .catch(() => setXmlError('Validation request failed'));
  };

  const handleSave = async () => {
    if (xmlError) { setSaveError('Fix XML errors before saving'); return; }
    setSaving(true);
    setSaveError('');
    setSaveSuccess('');
    try {
      const payload = { name: config.name, description: config.description, xmlConfig: xmlValue };
      if (editingTemplate) {
        await api.put(`/templates/${editingTemplate.id}`, payload);
      } else {
        await api.post('/templates', payload);
      }
      setSaveSuccess('Template saved successfully');
      onSaved && onSaved();
    } catch (err) {
      setSaveError(err.response?.data?.error || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <input value={config.name} onChange={(e) => handleConfigChange({ ...config, name: e.target.value })}
            className="text-2xl font-bold bg-transparent text-white border-b border-transparent hover:border-[#1F2937] focus:border-blue-500 outline-none transition-all duration-200 pb-1"
            placeholder="Template name..." />
          <input value={config.description || ''} onChange={(e) => handleConfigChange({ ...config, description: e.target.value })}
            className="text-sm bg-transparent text-gray-500 border-b border-transparent hover:border-[#1F2937] focus:border-blue-500 outline-none transition-all duration-200 w-full"
            placeholder="Description (optional)..." />
        </div>
        <button onClick={handleSave} disabled={saving || !!xmlError}
          className="flex items-center gap-2 px-5 py-2.5 rounded-[12px] font-semibold text-white text-sm disabled:opacity-50 transition-all duration-200"
          style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
          <Save size={16} /> {saving ? 'Saving...' : 'Save Template'}
        </button>
      </div>

      {saveSuccess && <div className="flex items-center gap-2 p-3 bg-green-900/20 border border-green-800/50 rounded-[12px] text-green-400 text-sm"><CheckCircle size={16}/>{saveSuccess}</div>}
      {saveError && <div className="flex items-center gap-2 p-3 bg-red-900/20 border border-red-800/50 rounded-[12px] text-red-400 text-sm"><AlertCircle size={16}/>{saveError}</div>}

      <div className="flex gap-1 bg-[#111827] border border-[#1F2937] rounded-[12px] p-1 w-fit">
        {MODES.map((m) => (
          <button key={m.id} onClick={() => setMode(m.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-[10px] text-sm font-medium transition-all duration-200 ${
              mode === m.id ? 'text-white' : 'text-gray-500 hover:text-gray-300'
            }`}
            style={mode === m.id ? { background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' } : {}}>
            <m.icon size={14} /> {m.label}
          </button>
        ))}
      </div>

      {mode === 'visual' && <VisualBuilder config={config} onChange={handleConfigChange} />}
      {mode === 'xml' && <XmlEditor value={xmlValue} onChange={handleXmlChange} error={xmlError} />}
      {mode === 'preview' && <PreviewMode config={config} />}
    </div>
  );
};

export default TemplateEditor;
