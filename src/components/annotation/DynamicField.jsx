import React from 'react';

const DynamicField = ({ field, value, onChange, highlighted = false, readOnly = false }) => {
  const borderClass = highlighted
    ? 'border-yellow-500/60'
    : 'border-[#1F2937]';

  const inputBase = `w-full bg-[#0A0A0F] border ${borderClass} rounded-[12px] px-3 py-2 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200`;

  const renderField = () => {
    const ro = readOnly;
    switch (field.type) {
      case 'dropdown':
        return (
          <select value={value ?? ''} disabled={readOnly} onChange={(e) => onChange(e.target.value)} className={`${inputBase} disabled:opacity-60`}>
            <option value="">Select...</option>
            {(field.options || []).map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        );

      case 'radio':
        return (
          <div className="flex flex-wrap gap-3">
            {(field.options || []).map((o) => (
              <label key={o.value} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name={field.name}
                  value={o.value}
                  checked={value === o.value}
                  disabled={ro}
                  onChange={() => onChange(o.value)}
                  className="accent-blue-500 w-4 h-4 disabled:opacity-50"
                />
                <span className="text-sm text-gray-300">{o.label}</span>
              </label>
            ))}
          </div>
        );

      case 'checkbox': {
        const current = Array.isArray(value) ? value : [];
        return (
          <div className="flex flex-wrap gap-3">
            {(field.options || []).map((o) => (
              <label key={o.value} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={ro}
                  checked={current.includes(o.value)}
                  onChange={(e) => {
                    const next = e.target.checked
                      ? [...current, o.value]
                      : current.filter((v) => v !== o.value);
                    onChange(next);
                  }}
                  className="accent-blue-500 w-4 h-4 rounded"
                />
                <span className="text-sm text-gray-300">{o.label}</span>
              </label>
            ))}
          </div>
        );
      }

      case 'text':
        return (
          <input
            type="text"
            readOnly={ro}
            value={value ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder || ''}
            className={`${inputBase} ${ro ? 'opacity-90' : ''}`}
          />
        );

      case 'textarea':
        return (
          <textarea
            readOnly={ro}
            value={value ?? ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder || ''}
            rows={3}
            className={`${inputBase} resize-none ${ro ? 'opacity-90' : ''}`}
          />
        );

      case 'number':
        return (
          <input
            type="number"
            readOnly={ro}
            value={value ?? ''}
            onChange={(e) => onChange(e.target.value === '' ? '' : parseFloat(e.target.value))}
            placeholder={field.placeholder || ''}
            className={`${inputBase} ${ro ? 'opacity-90' : ''}`}
          />
        );

      case 'rating': {
        const max = field.maxStars || 5;
        const current = value || 0;
        return (
          <div className="flex gap-1">
            {Array.from({ length: max }, (_, i) => i + 1).map((star) => (
              <button
                key={star}
                type="button"
                disabled={ro}
                onClick={() => onChange(star === current ? 0 : star)}
                className={`text-2xl transition-all duration-150 hover:scale-110 disabled:opacity-60 ${
                  star <= current ? 'text-yellow-400' : 'text-gray-700'
                }`}
              >
                ★
              </button>
            ))}
          </div>
        );
      }

      case 'slider': {
        const min = field.min ?? 0;
        const max = field.max ?? 10;
        const step = field.step ?? 1;
        const current = value ?? min;
        return (
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={current}
                disabled={ro}
                onChange={(e) => onChange(parseFloat(e.target.value))}
                className="flex-1 h-2 rounded-lg appearance-none cursor-pointer accent-blue-500 disabled:opacity-50"
                style={{ background: `linear-gradient(to right, #3B82F6 ${((current - min) / (max - min)) * 100}%, #1F2937 0%)` }}
              />
              <span className="text-sm font-mono text-white w-8 text-right">{current}</span>
            </div>
            <div className="flex justify-between text-xs text-gray-600">
              <span>{min}</span>
              <span>{max}</span>
            </div>
          </div>
        );
      }

      case 'buttonGroup': {
        return (
          <div className="flex flex-wrap gap-2">
            {(field.options || []).map((o) => (
              <button
                key={o.value}
                type="button"
                disabled={ro}
                onClick={() => onChange(value === o.value ? null : o.value)}
                className={`px-4 py-2 rounded-[8px] text-sm font-medium border transition-all duration-200 disabled:opacity-60 ${
                  value === o.value
                    ? 'text-white border-transparent'
                    : 'bg-[#0A0A0F] border-[#1F2937] text-gray-400 hover:border-gray-600'
                }`}
                style={value === o.value ? { background: 'linear-gradient(135deg,#3B82F6,#8B5CF6)' } : {}}
              >
                {o.label}
              </button>
            ))}
          </div>
        );
      }

      default:
        return <p className="text-xs text-gray-600">Unknown field type: {field.type}</p>;
    }
  };

  return (
    <div className={`space-y-2 ${highlighted ? 'p-3 rounded-[12px] border border-yellow-500/30 bg-yellow-900/5' : ''}`}>
      <div className="flex items-center gap-2">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          {field.label}
        </label>
        {field.required && <span className="text-xs text-red-400">*</span>}
        {highlighted && <span className="text-xs text-yellow-400 bg-yellow-900/20 px-1.5 py-0.5 rounded">Modified</span>}
      </div>
      {renderField()}
    </div>
  );
};

export default DynamicField;
