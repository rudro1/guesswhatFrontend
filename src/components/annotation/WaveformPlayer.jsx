import React, { useImperativeHandle, useEffect, useMemo } from 'react';
import { Play, Pause, Square, ZoomIn, ZoomOut } from 'lucide-react';
import useWavesurfer from '../../hooks/useWavesurfer';

const formatTime = (t) => {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const ms = Math.floor((t % 1) * 100);
  return `${m}:${String(s).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
};

function categoryColorMapFromTemplate(templateConfig) {
  if (!templateConfig?.categories?.length) return undefined;
  const m = {};
  for (const c of templateConfig.categories) {
    if (c.value && c.color) m[c.value] = c.color;
  }
  return Object.keys(m).length ? m : undefined;
}

const WaveformPlayer = ({
  audioUrl,
  minSegmentDuration,
  playbackSpeeds = [0.5, 1, 1.5, 2],
  onSegmentCreate,
  onSegmentUpdate,
  onSegmentClick,
  actionsRef,
  selectedSegmentId: _selectedSegmentId,
  segments = [],
  templateConfig = null,
  readOnlyRegions = false,
  allowDragCreate = true,
}) => {
  const categoryColors = useMemo(
    () => categoryColorMapFromTemplate(templateConfig),
    [templateConfig],
  );

  const segmentsSyncKey = useMemo(
    () =>
      JSON.stringify(
        (segments || []).map((s) => [
          String(s.segmentId),
          Number(s.startTime),
          Number(s.endTime),
          String(s.category ?? ''),
        ]),
      ),
    [segments],
  );

  const {
    waveformRef, timelineRef,
    ready, isPlaying, currentTime, duration, zoom, playbackRate,
    playPause, stop,
    setZoomLevel, setRate,
    addRegion, updateRegionColor, removeRegion, clearAllRegions, playRegion,
  } = useWavesurfer({
    audioUrl,
    minSegmentDuration,
    onSegmentCreate,
    onSegmentUpdate,
    onSegmentClick,
    categoryColors,
    readOnlyRegions,
    allowDragCreate: allowDragCreate && !readOnlyRegions,
  });

  useImperativeHandle(actionsRef, () => ({
    playPause, stop, addRegion, updateRegionColor, removeRegion, clearAllRegions, playRegion,
  }), [playPause, stop, addRegion, updateRegionColor, removeRegion, clearAllRegions, playRegion]);

  useEffect(() => {
    if (!ready || !actionsRef?.current) return undefined;
    const api = actionsRef.current;
    const frame = requestAnimationFrame(() => {
      api.clearAllRegions();
      (segments || []).forEach((seg) => {
        if (seg.segmentId == null || seg.startTime == null || seg.endTime == null) return;
        api.addRegion({
          segmentId: seg.segmentId,
          startTime: seg.startTime,
          endTime: seg.endTime,
          category: seg.category,
        });
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, segmentsSyncKey, audioUrl, actionsRef]);

  const speedIdx = playbackSpeeds.indexOf(playbackRate);
  const nextSpeed = playbackSpeeds[(speedIdx + 1) % playbackSpeeds.length];

  return (
    <div className="bg-[#111827] border border-[#1F2937] rounded-[12px] p-5 space-y-4">
      {!ready && (
        <div className="h-32 flex items-center justify-center text-gray-600 text-sm">
          Loading audio...
        </div>
      )}
      <div ref={waveformRef} className={ready ? '' : 'hidden'} />
      <div ref={timelineRef} className="opacity-50" />

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button type="button" onClick={playPause}
            className={`p-2 rounded-[8px] transition-all duration-200 ${isPlaying ? 'bg-blue-600 text-white' : 'bg-[#0A0A0F] text-blue-400 hover:bg-blue-900/20'}`}>
            {isPlaying ? <Pause size={22} /> : <Play size={22} />}
          </button>
          <button type="button" onClick={stop} className="p-2 rounded-[8px] bg-[#0A0A0F] text-gray-400 hover:text-white hover:bg-[#1F2937] transition-all duration-200">
            <Square size={20} />
          </button>

          <div className="w-px h-6 bg-[#1F2937] mx-2" />

          <button type="button" onClick={() => setZoomLevel(Math.max(10, zoom / 1.5))}
            className="p-2 rounded-[8px] bg-[#0A0A0F] text-gray-400 hover:text-white hover:bg-[#1F2937] transition-all duration-200">
            <ZoomOut size={18} />
          </button>
          <button type="button" onClick={() => setZoomLevel(Math.min(500, zoom * 1.5))}
            className="p-2 rounded-[8px] bg-[#0A0A0F] text-gray-400 hover:text-white hover:bg-[#1F2937] transition-all duration-200">
            <ZoomIn size={18} />
          </button>

          <div className="w-px h-6 bg-[#1F2937] mx-2" />

          <button type="button" onClick={() => setRate(nextSpeed)}
            className="px-3 py-1.5 bg-[#0A0A0F] border border-[#1F2937] rounded-[8px] text-xs font-mono font-bold text-blue-400 hover:border-blue-500/50 transition-all duration-200">
            {playbackRate}×
          </button>
        </div>

        <div className="font-mono text-sm text-gray-300">
          {formatTime(currentTime)} <span className="text-gray-600">/ {formatTime(duration)}</span>
        </div>
      </div>
    </div>
  );
};

export default WaveformPlayer;
