// src/components/editor/EditorContext.tsx
"use client";

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

export type MediaKind = "video" | "audio" | "image";
export type MediaItem = { id: string; name: string; path: string; url: string; kind: MediaKind; duration?: number };

export type TLClip = { id: string; mediaId: string; start: number; dur: number; volume: number; muted: boolean };

export type TLOverlay =
  | { id: string; kind: "image"; start: number; dur: number; z: number; props: { mediaId: string; alpha: number; x: number; y: number } }
  | { id: string; kind: "text"; start: number; dur: number; z: number; props: { text: string; fontSize: number; color: string; x: number; y: number } };

type ProjectMedia = { id: string; name: string; path: string; kind: MediaKind; duration?: number };
type ProjectDataV1 = { version: 1; projectId?: string; name?: string; media: ProjectMedia[]; clips: TLClip[]; overlays: TLOverlay[]; playhead: number };

type Ctx = {
  media: MediaItem[];
  addFromPaths: (paths: string[]) => void;
  remove: (id: string) => void;
  clear: () => void;
  setMediaDuration: (id: string, dur: number) => void;

  selected: MediaItem | null;
  select: (id: string | null) => void;

  mediaMap: Record<string, MediaItem>;

  clips: TLClip[];
  addClipFromMedia: (mediaId: string, atSec: number) => void;
  removeClip: (clipId: string) => void;
  clearTimeline: () => void;
  setClipVolume: (clipId: string, v: number) => void;
  toggleClipMute: (clipId: string) => void;
  setClipStart: (clipId: string, start: number) => void;
  splitAt: (t: number) => void;

  overlays: TLOverlay[];
  addImageOverlay: (mediaId: string, atSec: number) => void;
  addTextOverlay: (text: string, atSec: number) => void;
  removeOverlay: (ovId: string) => void;
  clearOverlays: () => void;
  setOverlayStart: (ovId: string, start: number) => void;
  updateOverlay: (
    ovId: string,
    patch:
      | { kind: "image"; props?: Partial<{ alpha: number; x: number; y: number }>; dur?: number }
      | { kind: "text"; props?: Partial<{ text: string; fontSize: number; color: string; x: number; y: number }>; dur?: number }
  ) => void;

  selectedClipId: string | null;
  selectClip: (clipId: string | null) => void;
  selectedOverlayId: string | null;
  selectOverlay: (ovId: string | null) => void;

  playhead: number;
  setPlayhead: (t: number) => void;
  isPlaying: boolean;
  play: () => void;
  pause: () => void;
  muted: boolean;
  toggleMuted: () => void;

  currentClip: TLClip | null;
  currentMedia: MediaItem | null;
  currentClipLocalTime: number;
  activeOverlays: TLOverlay[];

  usedMediaIds: Set<string>;
};

const EditorCtx = createContext<Ctx | null>(null);

function toProject(media: MediaItem[], clips: TLClip[], overlays: TLOverlay[], playhead: number, projectId?: string): ProjectDataV1 {
  return {
    version: 1,
    projectId,
    media: media.map((m) => ({ id: m.id, name: m.name, path: m.path, kind: m.kind, duration: m.duration })),
    clips,
    overlays,
    playhead,
  };
}
function fromProject(d: ProjectDataV1) {
  const toUrl = (p: string) => ((window as any).Desktop?.toFileUrl ? (window as any).Desktop.toFileUrl(p) : p);
  const media: MediaItem[] = (d.media || []).map((m) => ({ id: m.id, name: m.name, path: m.path, url: toUrl(m.path), kind: m.kind, duration: m.duration }));
  return { projectId: d.projectId, media, clips: d.clips ?? [], overlays: d.overlays ?? [], playhead: d.playhead ?? 0 };
}

export function EditorProvider({ children }: { children: React.ReactNode }) {
  const [projectId, setProjectId] = useState<string | undefined>(undefined);

  const [media, setMedia] = useState<MediaItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const addFromPaths = (paths: string[]) => {
    if (!paths?.length) return;
    setMedia((prev) => [
      ...prev,
      ...paths.map((p) => {
        const name = p.split(/[\\/]/).pop() || "media";
        const ext = (name.split(".").pop() || "").toLowerCase();
        const kind: MediaKind = ["mp4", "mov", "mkv", "webm"].includes(ext) ? "video" : ["mp3", "wav", "m4a", "aac"].includes(ext) ? "audio" : "image";
        const url = (window as any).Desktop?.toFileUrl ? (window as any).Desktop.toFileUrl(p) : p;
        return { id: (crypto as any).randomUUID?.() ?? `${Date.now()}-${Math.random()}`, name, path: p, url, kind };
      }),
    ]);
  };
  const setMediaDuration = (id: string, dur: number) => setMedia((m) => m.map((x) => (x.id === id && !x.duration ? { ...x, duration: dur } : x)));
  const remove = (id: string) => {
    setMedia((m) => m.filter((x) => x.id !== id));
    if (selectedId === id) setSelectedId(null);
  };
  const clear = () => {
    setMedia([]);
    setSelectedId(null);
  };

  const mediaMap = useMemo(() => Object.fromEntries(media.map((m) => [m.id, m])), [media]);
  const selected = selectedId ? mediaMap[selectedId] ?? null : null;
  const select = (id: string | null) => setSelectedId(id);

  // clips
  const [clips, setClips] = useState<TLClip[]>([]);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const addClipFromMedia = (mediaId: string, atSec: number) => {
    const m = mediaMap[mediaId];
    if (!m) return;
    const dur = m.duration && isFinite(m.duration) ? m.duration : 5;
    setClips((cs) => [
      ...cs,
      { id: (crypto as any).randomUUID?.() ?? `${Date.now()}-${Math.random()}`, mediaId, start: Math.max(0, atSec), dur, volume: 1, muted: false },
    ]);
  };
  const removeClip = (clipId: string) => {
    setClips((cs) => cs.filter((c) => c.id !== clipId));
    if (selectedClipId === clipId) setSelectedClipId(null);
  };
  const clearTimeline = () => {
    setClips([]);
    setSelectedClipId(null);
  };
  const setClipVolume = (clipId: string, v: number) => setClips((cs) => cs.map((c) => (c.id === clipId ? { ...c, volume: Math.min(1, Math.max(0, v)) } : c)));
  const toggleClipMute = (clipId: string) => setClips((cs) => cs.map((c) => (c.id === clipId ? { ...c, muted: !c.muted } : c)));
  const setClipStart = (clipId: string, start: number) => setClips((cs) => cs.map((c) => (c.id === clipId ? { ...c, start: Math.max(0, start) } : c)));
  const splitAt = (t: number) => {
    setClips((prev) => {
      const idx = prev.findIndex((c) => t > c.start && t < c.start + c.dur);
      if (idx < 0) return prev;
      const c = prev[idx];
      const leftDur = t - c.start;
      const rightDur = c.dur - leftDur;
      const left: TLClip = { ...c, dur: leftDur };
      const right: TLClip = { ...c, id: (crypto as any).randomUUID?.() ?? `${Date.now()}-${Math.random()}`, start: t, dur: rightDur };
      const next = [...prev];
      next.splice(idx, 1, left, right);
      return next;
    });
  };
  const selectClip = (clipId: string | null) => setSelectedClipId(clipId);

  // overlays (stack with z++)
  const [overlays, setOverlays] = useState<TLOverlay[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const nextZ = () => overlays.reduce((mx, o) => Math.max(mx, o.z), 0) + 1;

  const addImageOverlay = (mediaId: string, atSec: number) => {
    const img = mediaMap[mediaId];
    if (!img || img.kind !== "image") return;
    setOverlays((os) => [
      ...os,
      {
        id: (crypto as any).randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
        kind: "image",
        start: Math.max(0, atSec),
        dur: 3,
        z: nextZ(),
        props: { mediaId, alpha: 1, x: 0.5, y: 0.5 },
      },
    ]);
  };
  const addTextOverlay = (text: string, atSec: number) => {
    setOverlays((os) => [
      ...os,
      {
        id: (crypto as any).randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
        kind: "text",
        start: Math.max(0, atSec),
        dur: 3,
        z: nextZ(),
        props: { text, fontSize: 28, color: "#ffffff", x: 0.5, y: 0.5 },
      },
    ]);
  };
  const removeOverlay = (ovId: string) => {
    setOverlays((os) => os.filter((o) => o.id !== ovId));
    if (selectedOverlayId === ovId) setSelectedOverlayId(null);
  };
  const clearOverlays = () => {
    setOverlays([]);
    setSelectedOverlayId(null);
  };
  const setOverlayStart = (ovId: string, start: number) => setOverlays((os) => os.map((o) => (o.id === ovId ? { ...o, start: Math.max(0, start) } : o)));
  const updateOverlay: Ctx["updateOverlay"] = (ovId, patch) => {
    setOverlays((os) =>
      os.map((o) => {
        if (o.id !== ovId || o.kind !== patch.kind) return o;
        const dur = typeof patch.dur === "number" ? Math.max(0.1, patch.dur) : o.dur;
        if (o.kind === "image") {
          const p = { ...o.props, ...(patch.props ?? {}) };
          if (typeof p.alpha === "number") p.alpha = Math.max(0, Math.min(1, p.alpha));
          if (typeof p.x === "number") p.x = Math.max(0, Math.min(1, p.x));
          if (typeof p.y === "number") p.y = Math.max(0, Math.min(1, p.y));
          return { ...o, dur, props: p };
        } else {
          const p = { ...o.props, ...(patch.props ?? {}) };
          if (typeof p.fontSize === "number") p.fontSize = Math.max(8, Math.min(200, p.fontSize));
          if (typeof p.x === "number") p.x = Math.max(0, Math.min(1, p.x));
          if (typeof p.y === "number") p.y = Math.max(0, Math.min(1, p.y));
          return { ...o, dur, props: p };
        }
      })
    );
  };
  const selectOverlay = (ovId: string | null) => setSelectedOverlayId(ovId);

  // playback
  const totalLen = useMemo(() => clips.reduce((mx, c) => Math.max(mx, c.start + c.dur), 0), [clips]);
  const [playhead, _setPlayhead] = useState(0);
  const setPlayhead = (t: number) => _setPlayhead(Math.max(0, t));
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const toggleMuted = () => setMuted((m) => !m);

  useEffect(() => {
    if (!isPlaying) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      _setPlayhead((p) => {
        const np = p + dt;
        if (np >= totalLen) {
          setIsPlaying(false);
          return totalLen;
        }
        return np;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, totalLen]);
  const play = () => (totalLen > 0 ? setIsPlaying(true) : setIsPlaying(false));
  const pause = () => setIsPlaying(false);

  const currentClip = useMemo(() => clips.find((c) => playhead >= c.start && playhead < c.start + c.dur) ?? null, [clips, playhead]);
  const currentMedia = currentClip ? mediaMap[currentClip.mediaId] ?? null : null;
  const currentClipLocalTime = currentClip ? Math.max(0, playhead - currentClip.start) : 0;
  const activeOverlays = useMemo(
    () => overlays.filter((o) => playhead >= o.start && playhead < o.start + o.dur).sort((a, b) => a.z - b.z),
    [overlays, playhead]
  );

  const usedMediaIds = useMemo(() => {
    const s = new Set<string>();
    clips.forEach((c) => s.add(c.mediaId));
    overlays.forEach((o) => {
      if (o.kind === "image") s.add(o.props.mediaId);
    });
    return s;
  }, [clips, overlays]);

  // Auto-save (pakai projectId)
  const saveTimer = useRef<number | null>(null);
  const requestSave = () => {
    const data = toProject(media, clips, overlays, playhead, projectId);
    (window as any).Desktop?.saveProject?.(data).catch?.(() => {});
  };
  const scheduleSave = () => {
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(requestSave, 400);
  };
  useEffect(() => {
    scheduleSave();
  }, [media, clips, overlays, playhead, projectId]); // eslint-disable-line
  useEffect(() => {
    (window as any).__requestProjectSave = async () => requestSave();
    return () => {
      try {
        delete (window as any).__requestProjectSave;
      } catch {}
    };
  }, []);

  // Load last
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const raw = await (window as any).Desktop?.loadProject?.();
        if (!raw || !alive) return;
        const d: ProjectDataV1 | null = raw?.version === 1 ? raw : null;
        if (!d) return;
        const restored = fromProject(d);
        if (!alive) return;
        setProjectId(d.projectId);
        setMedia(restored.media);
        setClips(restored.clips);
        setOverlays(restored.overlays);
        _setPlayhead(restored.playhead || 0);
      } catch {}
    })();
    return () => {
      alive = false;
    };
  }, []);

  const value: Ctx = {
    media,
    addFromPaths,
    remove,
    clear,
    setMediaDuration,
    selected,
    select,
    mediaMap,
    clips,
    addClipFromMedia,
    removeClip,
    clearTimeline,
    setClipVolume,
    toggleClipMute,
    setClipStart,
    splitAt,
    overlays,
    addImageOverlay,
    addTextOverlay,
    removeOverlay,
    clearOverlays,
    setOverlayStart,
    updateOverlay,
    selectedClipId,
    selectClip,
    selectedOverlayId,
    selectOverlay,
    playhead,
    setPlayhead,
    isPlaying,
    play,
    pause,
    muted,
    toggleMuted,
    currentClip,
    currentMedia,
    currentClipLocalTime,
    activeOverlays,
    usedMediaIds,
  };

  return <EditorCtx.Provider value={value}>{children}</EditorCtx.Provider>;
}

export const useEditor = () => {
  const v = useContext(EditorCtx);
  if (!v) throw new Error("useEditor must be used inside <EditorProvider>");
  return v;
};
