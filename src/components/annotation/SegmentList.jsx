import React from 'react';
import { Trash2, MousePointer2 } from 'lucide-react';

const formatTime = (t) => {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

const CAT_COLORS = {
  Speech: 'bg-blue-900/20 text-blue-400',
  Noise: 'bg-red-900/20 text-red-400',
  Silence: 'bg-gray-800 text-gray-400',
  Overlap: 'bg-yellow-900/20 text-yellow-400',
  Music: 'bg-purple-900/20 text-purple-400',
  Inaudible: 'bg-pink-900/20 text-pink-400',
};

const SegmentList = ({ segments, selectedId, onSelect, onDelete }) => {
  const sorted = [...segments].sort((a, b) => a.startTime - b.startTime);

  return (
    <div className="bg-[#111827] border border-[#1F2937] rounded-[12px] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#1F2937]">
        <h3 className="font-semibold text-white text-sm">Segments</h3>
        <span className="text-xs bg-blue-900/20 text-blue-400 px-2 py-0.5 rounded-full font-medium">{segments.length}</span>
      </div>

      <div className="max-h-72 overflow-y-auto">
        {sorted.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 text-gray-700">
            <MousePointer2 size={24} className="mb-2" />
            <p className="text-xs">No segments yet</p>
          </div>
        )}

        {sorted.map((seg, idx) => (
          <button key={seg.segmentId} onClick={() => onSelect(seg.segmentId)}
            className={`w-full flex items-center gap-3 px-4 py-3 text-left border-b border-[#1F2937] last:border-0 transition-all duration-200 group ${
              selectedId === seg.segmentId ? 'bg-blue-900/10' : 'hover:bg-[#0A0A0F]'
            }`}>
            <span className="text-xs font-bold text-gray-600 w-5">#{idx + 1}</span>
            <div className="flex-1 min-w-0 space-y-0.5">
              <div className="flex items-center gap-2">
                <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${CAT_COLORS[seg.category] || 'bg-gray-800 text-gray-400'}`}>
                  {seg.category}
                </span>
                {seg.speaker && (
                  <span className="text-xs text-gray-600">Spk {seg.speaker}</span>
                )}
              </div>
              <p className="text-xs font-mono text-gray-500">
                {formatTime(seg.startTime)} → {formatTime(seg.endTime)}
              </p>
              {seg.transcription && (
                <p className="text-xs text-gray-600 truncate">{seg.transcription}</p>
              )}
            </div>
            <button onClick={(e) => { e.stopPropagation(); onDelete(seg.segmentId); }}
              className="opacity-0 group-hover:opacity-100 p-1 text-gray-600 hover:text-red-400 transition-all duration-200">
              <Trash2 size={14} />
            </button>
          </button>
        ))}
      </div>
    </div>
  );
};

export default SegmentList;
