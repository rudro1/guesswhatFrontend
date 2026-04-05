import React, { useEffect, useState } from 'react';
import { Plus, Star, Edit2, Copy, Trash2 } from 'lucide-react';
import api from '../../../api/axios';
import useStore from '../../../store/useStore';
import TemplateEditor from './index';

const TemplateLibrary = () => {
  const { templates, fetchTemplates } = useStore();
  const [editing, setEditing] = useState(null); // null=list, 'new'=new, template=edit
  const [error, setError] = useState('');

  useEffect(() => { fetchTemplates(); }, []);

  const handleSetDefault = async (id) => {
    try {
      await api.post(`/templates/${id}/default`);
      await fetchTemplates();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed');
    }
  };

  const handleCopy = async (id) => {
    try {
      await api.post(`/templates/${id}/copy`);
      await fetchTemplates();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this template? This cannot be undone.')) return;
    try {
      await api.delete(`/templates/${id}`);
      await fetchTemplates();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete template');
    }
  };

  if (editing !== null) {
    return (
      <div className="space-y-4">
        <button onClick={() => { setEditing(null); fetchTemplates(); }}
          className="text-sm text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1">
          ← Back to Template Library
        </button>
        <TemplateEditor editingTemplate={editing === 'new' ? null : editing} onSaved={() => { setEditing(null); fetchTemplates(); }} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">Template Library</h2>
        <button onClick={() => setEditing('new')}
          className="flex items-center gap-2 px-4 py-2 rounded-[12px] font-semibold text-white text-sm transition-all duration-200"
          style={{ background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' }}>
          <Plus size={16} /> Create New Template
        </button>
      </div>

      {error && (
        <div className="p-3 bg-red-900/20 border border-red-800/50 rounded-[12px] text-red-400 text-sm">{error}</div>
      )}

      <div className="space-y-3">
        {templates.map((t) => (
          <div key={t.id} className="bg-[#111827] border border-[#1F2937] rounded-[12px] p-5">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-white">{t.name}</h3>
                  {t.isDefault && (
                    <span className="flex items-center gap-1 text-xs text-yellow-400 bg-yellow-900/20 px-2 py-0.5 rounded-full">
                      <Star size={10} fill="currentColor" /> Default
                    </span>
                  )}
                </div>
                {t.description && <p className="text-sm text-gray-500">{t.description}</p>}
                <p className="text-xs text-gray-600">
                  Created {new Date(t.createdAt).toLocaleDateString()} · Used {t.usageCount} times
                </p>
              </div>

              <div className="flex items-center gap-2">
                {!t.isDefault && (
                  <button onClick={() => handleSetDefault(t.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-400 bg-[#0A0A0F] border border-[#1F2937] rounded-[8px] hover:text-yellow-400 hover:border-yellow-800/50 transition-all duration-200">
                    <Star size={12} /> Set Default
                  </button>
                )}
                <button onClick={() => setEditing(t)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-400 bg-[#0A0A0F] border border-[#1F2937] rounded-[8px] hover:text-white transition-all duration-200">
                  <Edit2 size={12} /> Edit
                </button>
                <button onClick={() => handleCopy(t.id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-400 bg-[#0A0A0F] border border-[#1F2937] rounded-[8px] hover:text-white transition-all duration-200">
                  <Copy size={12} /> Copy
                </button>
                {!t.isDefault && t.usageCount === 0 && (
                  <button onClick={() => handleDelete(t.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-[#0A0A0F] border border-[#1F2937] rounded-[8px] hover:text-red-400 hover:border-red-900/50 transition-all duration-200">
                    <Trash2 size={12} /> Delete
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {templates.length === 0 && (
          <div className="bg-[#111827] border-2 border-dashed border-[#1F2937] rounded-[12px] p-12 text-center text-gray-600">
            No templates yet. Create your first template to customize the annotation interface.
          </div>
        )}
      </div>
    </div>
  );
};

export default TemplateLibrary;
