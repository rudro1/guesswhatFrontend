import React, { useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import DynamicField from './DynamicField';
import FillerWords from './FillerWords';

const formatTime = (t) => {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const ms = Math.floor((t % 1) * 100);
  return `${m}:${String(s).padStart(2,'0')}.${String(ms).padStart(2,'0')}`;
};

const SegmentEditor = ({ segment, template, onChange, onDelete, isReview = false, readOnly = false }) => {
  const [speakers, setSpeakers] = useState(['A', 'B', 'C']);
  const [textareaRef, setTextareaRef] = useState(null);

  const reviewHighlight = (fieldName) =>
    isReview && segment.reviewChanges?.some((c) => c.field === fieldName);
  const reviewRing = (fieldName) =>
    reviewHighlight(fieldName) ? 'ring-2 ring-yellow-500/70 ring-offset-2 ring-offset-[#111827]' : '';

  const categories = template?.categories?.filter((c) => c.visible) || [
    { value: 'Speech', color: '#3B82F6' },
    { value: 'Noise', color: '#EF4444' },
    { value: 'Silence', color: '#6B7280' },
  ];
  const customFields = template?.customFields || [];
  const defaultFields = template?.defaultFields || {};
  const fillerWords = template?.fillerWords || [];
  const allowCustomFiller = template?.allowCustomFiller !== false;

  const showSpeaker = (defaultFields.speaker?.visible !== false) && segment.category === 'Speech';
  const showTranscription = (defaultFields.transcription?.visible !== false) && segment.category === 'Speech';
  const showFillerWords = (defaultFields.fillerWords?.visible !== false) && segment.category === 'Speech';

  const handleFillerInsert = (word) => {
    if (!textareaRef) return;
    const start = textareaRef.selectionStart;
    const end = textareaRef.selectionEnd;
    const text = segment.transcription || '';
    const newText = text.substring(0, start) + `#${word}` + text.substring(end);
    const newFiller = {
      word,
      position: start,
      insertedAt: new Date().toISOString(),
    };
    onChange({
      transcription: newText,
      fillerWords: [...(segment.fillerWords || []), newFiller],
    });
    setTimeout(() => {
      textareaRef.focus();
      const newPos = start + word.length + 1;
      textareaRef.setSelectionRange(newPos, newPos);
    }, 0);
  };

  return (
    <div className="bg-[#111827] border border-[#1F2937] rounded-[12px] p-5 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-white">Segment Editor</h3>
          <p className="text-xs font-mono text-gray-500 mt-0.5">
            {formatTime(segment.startTime)} → {formatTime(segment.endTime)}
            <span className="ml-2 text-gray-700">({(segment.endTime - segment.startTime).toFixed(2)}s)</span>
          </p>
        </div>
        {!readOnly && (
          <button type="button" onClick={onDelete} className="p-2 text-gray-600 hover:text-red-400 hover:bg-red-900/10 rounded-[8px] transition-all duration-200">
            <Trash2 size={18} />
          </button>
        )}
      </div>

      {/* Category */}
      <div className={`space-y-2 rounded-[12px] p-1 -m-1 ${reviewRing('category')}`}>
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</label>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button key={cat.value}
              type="button"
              disabled={readOnly}
              onClick={() => onChange({ category: cat.value })}
              className={`px-3 py-1.5 rounded-[8px] text-sm font-medium border transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed ${
                segment.category === cat.value ? 'text-white border-transparent' : 'bg-[#0A0A0F] border-[#1F2937] text-gray-400 hover:border-gray-600'
              }`}
              style={segment.category === cat.value ? { backgroundColor: cat.color, borderColor: cat.color } : {}}>
              {cat.value}
            </button>
          ))}
        </div>
      </div>

      {/* Speaker */}
      {showSpeaker && (
        <div className={`space-y-2 rounded-[12px] p-1 -m-1 ${reviewRing('speaker')}`}>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Speaker</label>
          <div className="flex gap-2">
            <select value={segment.speaker || 'A'} disabled={readOnly} onChange={(e) => onChange({ speaker: e.target.value })}
              className={`flex-1 bg-[#0A0A0F] border rounded-[12px] px-3 py-2 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200 disabled:opacity-60 ${
                reviewHighlight('speaker') ? 'border-yellow-500/70' : 'border-[#1F2937]'
              }`}>
              {speakers.map((s) => <option key={s} value={s}>Speaker {s}</option>)}
            </select>
            {!readOnly && (
              <button type="button" onClick={() => {
                const next = String.fromCharCode(65 + speakers.length);
                setSpeakers([...speakers, next]);
              }}
                className="p-2 bg-[#0A0A0F] border border-[#1F2937] rounded-[12px] text-gray-400 hover:text-white hover:border-blue-500/50 transition-all duration-200">
                <Plus size={18} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Transcription */}
      {showTranscription && (
        <div className={`space-y-2 rounded-[12px] p-1 -m-1 ${reviewRing('transcription')}`}>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Transcription</label>
          {showFillerWords && (
            <div className={reviewRing('fillerWords')}>
              <FillerWords fillerWords={fillerWords} allowCustom={allowCustomFiller} onInsert={handleFillerInsert} disabled={readOnly} />
            </div>
          )}
          <textarea
            ref={setTextareaRef}
            id="transcript-area"
            readOnly={readOnly}
            value={segment.transcription || ''}
            onChange={(e) => onChange({ transcription: e.target.value })}
            placeholder="Type verbatim transcription here..."
            className={`w-full h-24 bg-[#0A0A0F] border rounded-[12px] p-3 text-sm text-white outline-none focus:border-blue-500 transition-all duration-200 resize-none font-medium leading-relaxed ${
              reviewHighlight('transcription') ? 'border-yellow-500/70' : 'border-[#1F2937]'
            } ${readOnly ? 'opacity-90 cursor-default' : ''}`}
          />
        </div>
      )}

      {/* Dynamic custom fields */}
      {customFields.map((field) => {
        const applies = field.showFor === 'all' || field.showFor === segment.category;
        if (!applies) return null;
        const isReviewChanged = isReview && segment.reviewChanges?.some(
          (c) => c.field === `dynamicFields.${field.name}`,
        );
        return (
          <DynamicField
            key={field.name}
            field={field}
            value={segment.dynamicFields?.[field.name]}
            onChange={(val) => onChange({ dynamicFields: { ...(segment.dynamicFields || {}), [field.name]: val } })}
            highlighted={isReviewChanged}
            readOnly={readOnly}
          />
        );
      })}
    </div>
  );
};

export default SegmentEditor;
