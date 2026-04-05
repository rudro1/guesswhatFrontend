import React from 'react';
import Editor from '@monaco-editor/react';
import { AlertCircle, CheckCircle, WrapText } from 'lucide-react';

const XmlEditor = ({ value, onChange, error }) => {
  const handleFormat = () => {
    try {
      // Basic XML formatting
      const formatted = value
        .replace(/>\s*</g, '>\n<')
        .replace(/(<[^/][^>]*[^/]>)/g, '$1')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      let indent = 0;
      const result = formatted.map((line) => {
        if (line.startsWith('</')) indent = Math.max(0, indent - 1);
        const out = '  '.repeat(indent) + line;
        if (!line.startsWith('</') && !line.endsWith('/>') && !line.startsWith('<?')) indent++;
        return out;
      });

      onChange(result.join('\n'));
    } catch (_) {}
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {error ? (
            <div className="flex items-center gap-2 text-sm text-red-400 bg-red-900/20 border border-red-800/50 px-3 py-1.5 rounded-[8px]">
              <AlertCircle size={14} /> {error}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm text-green-400 bg-green-900/20 border border-green-800/50 px-3 py-1.5 rounded-[8px]">
              <CheckCircle size={14} /> Valid XML
            </div>
          )}
        </div>
        <button onClick={handleFormat}
          className="flex items-center gap-2 px-3 py-1.5 bg-[#111827] border border-[#1F2937] rounded-[8px] text-xs text-gray-400 hover:text-white transition-all duration-200">
          <WrapText size={14} /> Format XML
        </button>
      </div>

      <div className="rounded-[12px] overflow-hidden border border-[#1F2937]">
        <Editor
          height="500px"
          language="xml"
          theme="vs-dark"
          value={value}
          onChange={(val) => onChange(val || '')}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            lineNumbers: 'on',
            wordWrap: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            formatOnPaste: true,
          }}
        />
      </div>
    </div>
  );
};

export default XmlEditor;
