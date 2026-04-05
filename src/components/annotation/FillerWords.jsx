import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';

const FillerWords = ({ fillerWords = [], allowCustom = true, onInsert, disabled = false }) => {
  const [showCustom, setShowCustom] = useState(false);
  const [customWord, setCustomWord] = useState('');

  if (disabled) return null;

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    const trimmed = customWord.trim();
    if (!trimmed) return;
    onInsert(trimmed.startsWith('#') ? trimmed.slice(1) : trimmed);
    setCustomWord('');
    setShowCustom(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {fillerWords.map((w) => (
        <button
          key={w.value}
          type="button"
          onClick={() => onInsert(w.value)}
          className="px-2.5 py-1 bg-[#0A0A0F] border border-[#1F2937] hover:border-blue-500/50 rounded-[6px] text-xs font-mono font-semibold text-blue-400 hover:text-blue-300 transition-all duration-200 active:scale-95"
        >
          {w.insertAs}
        </button>
      ))}

      {allowCustom && !showCustom && (
        <button
          type="button"
          onClick={() => setShowCustom(true)}
          className="flex items-center gap-1 px-2.5 py-1 bg-[#0A0A0F] border border-dashed border-[#1F2937] hover:border-blue-500/50 rounded-[6px] text-xs text-gray-500 hover:text-gray-300 transition-all duration-200"
        >
          <Plus size={10} /> custom
        </button>
      )}

      {showCustom && (
        <form onSubmit={handleCustomSubmit} className="flex items-center gap-1">
          <input
            autoFocus
            type="text"
            value={customWord}
            onChange={(e) => setCustomWord(e.target.value)}
            placeholder="word..."
            className="w-20 bg-[#0A0A0F] border border-blue-500/50 rounded-[6px] px-2 py-1 text-xs text-white outline-none"
          />
          <button type="submit" className="p-1 text-blue-400 hover:text-blue-300 transition-colors">
            <Plus size={12} />
          </button>
          <button type="button" onClick={() => { setShowCustom(false); setCustomWord(''); }}
            className="p-1 text-gray-600 hover:text-gray-400 transition-colors">
            <X size={12} />
          </button>
        </form>
      )}
    </div>
  );
};

export default FillerWords;
