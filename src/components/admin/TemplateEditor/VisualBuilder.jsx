import React, { useState } from 'react';
import { Plus, Trash2, GripVertical, ChevronDown, ChevronUp } from 'lucide-react';
import FieldConfigPanel from './FieldConfigPanel';

const FIELD_TYPES = [
  { type: 'dropdown', label: 'Dropdown', icon: '▾' },
  { type: 'radio', label: 'Radio Buttons', icon: '◉' },
  { type: 'checkbox', label: 'Checkbox Group', icon: '☑' },
  { type: 'text', label: 'Text Input', icon: 'T' },
  { type: 'textarea', label: 'Textarea', icon: '¶' },
  { type: 'number', label: 'Number Input', icon: '#' },
  { type: 'rating', label: 'Star Rating', icon: '★' },
  { type: 'slider', label: 'Slider', icon: '⊶' },
  { type: 'buttonGroup', label: 'Button Group', icon: '⊞' },
];

const VisualBuilder = ({ config, onChange }) => {
  const [expandedField, setExpandedField] = useState(null);

  const addField = (type) => {
    const name = `${type}_${Date.now()}`;
    const newField = {
      type,
      name,
      label: `New ${type} field`,
      required: false,
      showFor: 'all',
      options: ['dropdown', 'radio', 'checkbox', 'buttonGroup'].includes(type)
        ? [{ value: 'option1', label: 'Option 1' }]
        : undefined,
      maxStars: type === 'rating' ? 5 : undefined,
      min: type === 'slider' ? 0 : undefined,
      max: type === 'slider' ? 10 : undefined,
      step: type === 'slider' ? 1 : undefined,
      defaultValue: type === 'slider' ? '0' : undefined,
    };
    onChange({ ...config, customFields: [...(config.customFields || []), newField] });
    setExpandedField(name);
  };

  const updateField = (idx, updates) => {
    const fields = [...config.customFields];
    fields[idx] = { ...fields[idx], ...updates };
    onChange({ ...config, customFields: fields });
  };

  const removeField = (idx) => {
    const fields = config.customFields.filter((_, i) => i !== idx);
    onChange({ ...config, customFields: fields });
  };

  const moveField = (from, to) => {
    if (to < 0 || to >= config.customFields.length) return;
    const fields = [...config.customFields];
    const [item] = fields.splice(from, 1);
    fields.splice(to, 0, item);
    onChange({ ...config, customFields: fields });
  };

  return (
    <div className="grid grid-cols-12 gap-6">
      {/* Left: Field type palette */}
      <div className="col-span-12 lg:col-span-3 space-y-3">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Add Field</h3>
        <div className="space-y-2">
          {FIELD_TYPES.map((ft) => (
            <button key={ft.type} onClick={() => addField(ft.type)}
              className="w-full flex items-center gap-3 px-3 py-2.5 bg-[#111827] border border-[#1F2937] rounded-[12px] text-sm text-gray-300 hover:text-white hover:border-blue-500/50 transition-all duration-200">
              <span className="text-blue-400 font-mono text-lg w-6 text-center">{ft.icon}</span>
              {ft.label}
              <Plus size={14} className="ml-auto text-gray-600" />
            </button>
          ))}
        </div>

        {/* Default fields toggles */}
        <div className="pt-4 border-t border-[#1F2937] space-y-3">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Default Fields</h3>
          {Object.entries(config.defaultFields || {}).map(([name, field]) => (
            <div key={name} className="flex items-center justify-between px-3 py-2 bg-[#111827] border border-[#1F2937] rounded-[12px]">
              <span className="text-sm text-gray-300 capitalize">{name}</span>
              <button onClick={() => onChange({
                ...config,
                defaultFields: { ...config.defaultFields, [name]: { ...field, visible: !field.visible } }
              })}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-all duration-200 ${field.visible ? 'bg-blue-600' : 'bg-gray-700'}`}>
                <span className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform duration-200 ${field.visible ? 'translate-x-5' : 'translate-x-1'}`} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Right: Template canvas */}
      <div className="col-span-12 lg:col-span-9 space-y-3">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">Template Canvas ({config.customFields?.length || 0} custom fields)</h3>

        {(!config.customFields || config.customFields.length === 0) && (
          <div className="bg-[#111827] border-2 border-dashed border-[#1F2937] rounded-[12px] p-12 text-center text-gray-600">
            Click a field type on the left to add it to your template
          </div>
        )}

        <div className="space-y-3">
          {(config.customFields || []).map((field, idx) => (
            <div key={field.name} className="bg-[#111827] border border-[#1F2937] rounded-[12px] overflow-hidden">
              <div className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-[#0A0A0F]/50 transition-all duration-200"
                onClick={() => setExpandedField(expandedField === field.name ? null : field.name)}>
                <GripVertical size={16} className="text-gray-600" />
                <div className="flex-1">
                  <span className="text-sm font-medium text-white">{field.label}</span>
                  <span className="ml-2 text-xs text-gray-600">({field.type}) · {field.showFor === 'all' ? 'Always' : `${field.showFor} only`}</span>
                  {field.required && <span className="ml-2 text-xs text-red-400">required</span>}
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={(e) => { e.stopPropagation(); moveField(idx, idx - 1); }}
                    className="p-1 text-gray-600 hover:text-gray-300 transition-colors" disabled={idx === 0}>
                    <ChevronUp size={14} />
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); moveField(idx, idx + 1); }}
                    className="p-1 text-gray-600 hover:text-gray-300 transition-colors" disabled={idx === config.customFields.length - 1}>
                    <ChevronDown size={14} />
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); removeField(idx); }}
                    className="p-1 text-gray-600 hover:text-red-400 transition-colors">
                    <Trash2 size={14} />
                  </button>
                  {expandedField === field.name ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
                </div>
              </div>

              {expandedField === field.name && (
                <div className="border-t border-[#1F2937] p-4">
                  <FieldConfigPanel field={field} categories={config.categories} onChange={(updates) => updateField(idx, updates)} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VisualBuilder;
