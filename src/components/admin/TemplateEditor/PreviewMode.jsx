import React, { useState } from 'react';
import DynamicField from '../../annotation/DynamicField';

const PreviewMode = ({ config }) => {
  const [selectedCategory, setSelectedCategory] = useState(config?.categories?.[0]?.value || 'Speech');
  const [fieldValues, setFieldValues] = useState({});

  const categories = config?.categories?.filter((c) => c.visible) || [];
  const customFields = config?.customFields || [];
  const defaultFields = config?.defaultFields || {};

  return (
    <div className="space-y-4">
      <div className="bg-yellow-900/10 border border-yellow-800/30 rounded-[12px] px-4 py-2 text-sm text-yellow-400">
        Preview Mode — This is how the annotation page will look with this template
      </div>

      <div className="bg-[#111827] border border-[#1F2937] rounded-[12px] p-6 space-y-6 max-w-2xl">
        {/* Valid toggle */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-300">Valid Audio?</span>
          <div className="relative inline-flex h-6 w-11 items-center rounded-full bg-green-600">
            <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-6" />
          </div>
        </div>

        {/* Category */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</label>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button key={cat.value} onClick={() => setSelectedCategory(cat.value)}
                className={`px-3 py-1.5 rounded-[8px] text-sm font-medium border transition-all duration-200 ${
                  selectedCategory === cat.value
                    ? 'text-white border-transparent'
                    : 'bg-[#0A0A0F] border-[#1F2937] text-gray-400'
                }`}
                style={selectedCategory === cat.value ? { backgroundColor: cat.color, borderColor: cat.color } : {}}>
                {cat.value}
              </button>
            ))}
          </div>
        </div>

        {/* Default fields */}
        {defaultFields.speaker?.visible && selectedCategory === 'Speech' && (
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Speaker</label>
            <select className="w-full bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] px-3 py-2 text-sm text-white outline-none">
              <option>Speaker A</option>
              <option>Speaker B</option>
            </select>
          </div>
        )}

        {defaultFields.transcription?.visible && selectedCategory === 'Speech' && (
          <div className="space-y-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Transcription</label>
            {defaultFields.fillerWords?.visible && (
              <div className="flex flex-wrap gap-1 mb-2">
                {(config.fillerWords || []).map((w) => (
                  <span key={w.value} className="px-2 py-0.5 bg-[#0A0A0F] border border-[#1F2937] rounded text-xs font-mono text-blue-400">
                    {w.insertAs}
                  </span>
                ))}
              </div>
            )}
            <textarea className="w-full h-24 bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] p-3 text-sm text-white outline-none resize-none" placeholder="Type transcription here..." />
          </div>
        )}

        {/* Custom fields */}
        {customFields.map((field) => {
          const applies = field.showFor === 'all' || field.showFor === selectedCategory;
          if (!applies) return null;
          return (
            <DynamicField key={field.name} field={field}
              value={fieldValues[field.name]}
              onChange={(val) => setFieldValues((prev) => ({ ...prev, [field.name]: val }))} />
          );
        })}
      </div>
    </div>
  );
};

export default PreviewMode;
