import React from 'react';
import { Plus, Trash2 } from 'lucide-react';

const FieldConfigPanel = ({ field, categories, onChange }) => {
  const addOption = () => {
    const opts = [...(field.options || []), { value: `opt_${Date.now()}`, label: 'New Option' }];
    onChange({ options: opts });
  };

  const updateOption = (idx, key, val) => {
    const opts = [...field.options];
    opts[idx] = { ...opts[idx], [key]: val };
    onChange({ options: opts });
  };

  const removeOption = (idx) => {
    onChange({ options: field.options.filter((_, i) => i !== idx) });
  };

  const Input = ({ label, fieldKey, type = 'text', ...rest }) => (
    <div className="space-y-1">
      <label className="text-xs text-gray-500">{label}</label>
      <input type={type} value={field[fieldKey] ?? ''} onChange={(e) => onChange({ [fieldKey]: type === 'number' ? parseFloat(e.target.value) : e.target.value })}
        className="w-full bg-[#0A0A0F] border border-[#1F2937] rounded-[8px] px-2.5 py-1.5 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200"
        {...rest} />
    </div>
  );

  return (
    <div className="grid grid-cols-2 gap-4">
      <Input label="Field Name (key)" fieldKey="name" placeholder="e.g. emotion" />
      <Input label="Display Label" fieldKey="label" placeholder="e.g. Emotion" />

      <div className="space-y-1">
        <label className="text-xs text-gray-500">Show For</label>
        <select value={field.showFor || 'all'} onChange={(e) => onChange({ showFor: e.target.value })}
          className="w-full bg-[#0A0A0F] border border-[#1F2937] rounded-[8px] px-2.5 py-1.5 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200">
          <option value="all">All categories</option>
          {(categories || []).map((c) => <option key={c.value} value={c.value}>{c.value} only</option>)}
        </select>
      </div>

      <div className="flex items-center gap-4 pt-4">
        <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer">
          <input type="checkbox" checked={field.required || false} onChange={(e) => onChange({ required: e.target.checked })}
            className="w-4 h-4 rounded border-gray-600 bg-[#0A0A0F] accent-blue-500" />
          Required
        </label>
      </div>

      {field.type === 'rating' && (
        <Input label="Max Stars" fieldKey="maxStars" type="number" min={1} max={10} />
      )}

      {field.type === 'slider' && (
        <>
          <Input label="Min" fieldKey="min" type="number" />
          <Input label="Max" fieldKey="max" type="number" />
          <Input label="Step" fieldKey="step" type="number" />
          <Input label="Default Value" fieldKey="defaultValue" />
        </>
      )}

      {(field.type === 'text' || field.type === 'textarea' || field.type === 'number') && (
        <div className="col-span-2">
          <Input label="Placeholder" fieldKey="placeholder" placeholder="Placeholder text..." />
        </div>
      )}

      {['dropdown', 'radio', 'checkbox', 'buttonGroup'].includes(field.type) && (
        <div className="col-span-2 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs text-gray-500">Options</label>
            <button onClick={addOption} className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors">
              <Plus size={12} /> Add Option
            </button>
          </div>
          <div className="space-y-2">
            {(field.options || []).map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input value={opt.value} onChange={(e) => updateOption(idx, 'value', e.target.value)}
                  className="flex-1 bg-[#0A0A0F] border border-[#1F2937] rounded-[8px] px-2.5 py-1.5 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200"
                  placeholder="value" />
                <input value={opt.label} onChange={(e) => updateOption(idx, 'label', e.target.value)}
                  className="flex-1 bg-[#0A0A0F] border border-[#1F2937] rounded-[8px] px-2.5 py-1.5 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200"
                  placeholder="label" />
                <button onClick={() => removeOption(idx)} className="text-gray-600 hover:text-red-400 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default FieldConfigPanel;
