import { useEffect, useRef, useState, useCallback } from 'react';
import WaveSurfer from 'wavesurfer.js';
import RegionsPlugin from 'wavesurfer.js/dist/plugins/regions.js';
import TimelinePlugin from 'wavesurfer.js/dist/plugins/timeline.js';

const CATEGORY_COLORS = {
  Speech: 'rgba(59,130,246,0.25)',
  Noise: 'rgba(239,68,68,0.25)',
  Silence: 'rgba(107,114,128,0.25)',
  Overlap: 'rgba(245,158,11,0.25)',
  Music: 'rgba(139,92,246,0.25)',
  Inaudible: 'rgba(236,72,153,0.25)',
};

const makeResolveColor = (categoryColors) => (category) => {
  if (categoryColors && typeof categoryColors === 'object' && categoryColors[category]) {
    return categoryColors[category];
  }
  return CATEGORY_COLORS[category] || 'rgba(99,102,241,0.25)';
};

export const useWavesurfer = ({
  audioUrl,
  minSegmentDuration = 0.15,
  onSegmentCreate,
  onSegmentUpdate,
  onSegmentClick,
  categoryColors,
  readOnlyRegions = false,
  allowDragCreate = true,
}) => {
  const waveformRef = useRef(null);
  const timelineRef = useRef(null);
  const wsRef = useRef(null);
  const regionsRef = useRef(null);

  const [ready, setReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [zoom, setZoom] = useState(50);
  const [playbackRate, setPlaybackRate] = useState(1);

  const resolveColor = useCallback(makeResolveColor(categoryColors), [categoryColors]);

  useEffect(() => {
    if (!waveformRef.current || !audioUrl) return;

    const regions = RegionsPlugin.create();
    const timeline = TimelinePlugin.create({ container: timelineRef.current });

    const ws = WaveSurfer.create({
      container: waveformRef.current,
      waveColor: '#3B82F6',
      progressColor: '#8B5CF6',
      cursorColor: '#ffffff',
      height: 120,
      normalize: true,
      minPxPerSec: 50,
      plugins: [regions, timeline],
    });

    wsRef.current = ws;
    regionsRef.current = regions;

    if (allowDragCreate && !readOnlyRegions) {
      regions.enableDragSelection({ color: 'rgba(59,130,246,0.15)' });
    }

    ws.load(audioUrl).catch((err) => {
      if (err.name !== 'AbortError') console.error('[Wavesurfer] load error:', err);
    });

    ws.on('ready', () => {
      setDuration(ws.getDuration());
      setReady(true);
    });

    ws.on('timeupdate', (t) => setCurrentTime(t));
    ws.on('play', () => setIsPlaying(true));
    ws.on('pause', () => setIsPlaying(false));
    ws.on('finish', () => setIsPlaying(false));

    regions.on('region-created', (region) => {
      if (region.end - region.start < minSegmentDuration) {
        region.setOptions({ end: region.start + minSegmentDuration });
      }
      onSegmentCreate && onSegmentCreate({ id: region.id, startTime: region.start, endTime: region.end });
    });

    regions.on('region-updated', (region) => {
      if (readOnlyRegions) return;
      if (region.end - region.start < minSegmentDuration) {
        region.setOptions({ end: region.start + minSegmentDuration });
      }
      onSegmentUpdate && onSegmentUpdate(region.id, { startTime: region.start, endTime: region.end });
    });

    regions.on('region-clicked', (region, e) => {
      e.stopPropagation();
      onSegmentClick && onSegmentClick(region.id);
    });

    return () => {
      ws.destroy();
      setReady(false);
      setIsPlaying(false);
    };
  }, [audioUrl, minSegmentDuration, readOnlyRegions, allowDragCreate]);

  const play = useCallback(() => wsRef.current?.play(), []);
  const pause = useCallback(() => wsRef.current?.pause(), []);
  const stop = useCallback(() => { wsRef.current?.stop(); }, []);
  const playPause = useCallback(() => wsRef.current?.playPause(), []);

  const setZoomLevel = useCallback((level) => {
    setZoom(level);
    wsRef.current?.zoom(level);
  }, []);

  const setRate = useCallback((rate) => {
    setPlaybackRate(rate);
    wsRef.current?.setPlaybackRate(rate);
  }, []);

  const setVolume = useCallback((vol) => {
    wsRef.current?.setVolume(vol);
  }, []);

  const seekTo = useCallback((time) => {
    if (wsRef.current && duration > 0) {
      wsRef.current.seekTo(time / duration);
    }
  }, [duration]);

  const addRegion = useCallback((seg) => {
    if (!regionsRef.current) return;
    regionsRef.current.addRegion({
      id: seg.segmentId,
      start: seg.startTime,
      end: seg.endTime,
      color: resolveColor(seg.category),
      drag: !readOnlyRegions,
      resize: !readOnlyRegions,
    });
  }, [resolveColor, readOnlyRegions]);

  const updateRegionColor = useCallback((segmentId, category) => {
    if (!regionsRef.current) return;
    const region = regionsRef.current.getRegions().find((r) => r.id === segmentId);
    if (region) region.setOptions({ color: resolveColor(category) });
  }, [resolveColor]);

  const removeRegion = useCallback((segmentId) => {
    if (!regionsRef.current) return;
    const region = regionsRef.current.getRegions().find((r) => r.id === segmentId);
    if (region) region.remove();
  }, []);

  const clearAllRegions = useCallback(() => {
    regionsRef.current?.clearRegions();
  }, []);

  const playRegion = useCallback((segmentId) => {
    if (!regionsRef.current) return;
    const region = regionsRef.current.getRegions().find((r) => r.id === segmentId);
    region?.play();
  }, []);

  return {
    waveformRef, timelineRef,
    ready, isPlaying, currentTime, duration, zoom, playbackRate,
    play, pause, stop, playPause,
    setZoomLevel, setRate, setVolume, seekTo,
    addRegion, updateRegionColor, removeRegion, clearAllRegions,     playRegion,
    getCategoryColor: resolveColor,
  };
};

export default useWavesurfer;
