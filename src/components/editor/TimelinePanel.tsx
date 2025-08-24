"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  TbCursorText,
  TbScissors,
  TbArrowBackUp,
  TbArrowForwardUp,
  TbLink,
  TbMicrophone,
  TbMagnet,
  TbDotsVertical,
  TbMovie,
  TbPlayerPlay,
  TbPlayerPause,
  TbLetterT,
} from "react-icons/tb";
import { useEditor } from "@/components/editor/EditorContext";

const cx = (...a: Array<string | false | null | undefined>) => a.filter(Boolean).join(" ");

export default function TimelinePanel() {
  const {
    mediaMap,
    clips,
    addClipFromMedia,
    removeClip,
    setClipVolume,
    toggleClipMute,
    setClipStart,
    splitAt,
    overlays,
    addImageOverlay,
    addTextOverlay,
    removeOverlay,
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
  } = useEditor();

  /* ===== View/zoom ===== */
  const [zoom, setZoom] = useState(27);
  const pxPerSec = useMemo(() => 4 * (zoom / 27), [zoom]);

  /* ===== Layout ===== */
  const GUTTER_W = 120;
  const INNER_PAD_R = 16;
  const LANE_GAP = 8;
  const OVERLAY_H = 64;
  const CLIP_H = 88;
  const OVERLAY_Y = 16;
  const CLIP_Y = OVERLAY_Y + OVERLAY_H + LANE_GAP;

  /* ===== Refs & size ===== */
  const contentRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const rulerInnerRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);

  const [viewW, setViewW] = useState(0);
  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const obs = new ResizeObserver(() => setViewW(el.clientWidth));
    obs.observe(el);
    setViewW(el.clientWidth);
    return () => obs.disconnect();
  }, []);

  const totalLen = useMemo(() => clips.reduce((mx, c) => Math.max(mx, c.start + c.dur), 0), [clips]);
  const contentWidth = Math.max(viewW, Math.ceil(totalLen * pxPerSec) + 200);

  /* ===== Helpers scroll/seek ===== */
  const getThumbW = () => {
    if (contentWidth <= 0 || !trackRef.current) return 0;
    const trackW = trackRef.current.clientWidth;
    const ratio = Math.min(1, viewW / contentWidth);
    return Math.max(32, Math.floor(ratio * trackW));
  };
  const getMaxScroll = () => Math.max(0, contentWidth - viewW);

  const syncRuler = () => {
    const cont = contentRef.current;
    if (!cont || !rulerInnerRef.current) return;
    rulerInnerRef.current.style.transform = `translateX(${-cont.scrollLeft}px)`;
  };
  const syncThumb = () => {
    if (!thumbRef.current || !contentRef.current || !trackRef.current) return;
    const trackW = trackRef.current.clientWidth;
    const maxScroll = getMaxScroll();
    const thumbW = getThumbW();
    const maxX = Math.max(0, trackW - thumbW);
    const x = maxScroll === 0 ? 0 : (contentRef.current.scrollLeft / maxScroll) * maxX;
    thumbRef.current.style.width = `${thumbW}px`;
    thumbRef.current.style.transform = `translateX(${x}px)`;
  };
  const scrollTo = (x: number) => {
    const cont = contentRef.current;
    if (!cont) return;
    const maxScroll = getMaxScroll();
    const nx = Math.max(0, Math.min(maxScroll, x));
    cont.scrollLeft = nx;
    syncRuler();
    syncThumb();
  };

  useEffect(() => {
    const cont = contentRef.current;
    if (!cont) return;
    const onScroll = () => {
      syncRuler();
      syncThumb();
    };
    cont.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => cont.removeEventListener("scroll", onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentRef.current, viewW, contentWidth]);

  const onWheel = (e: React.WheelEvent) => {
    const el = contentRef.current;
    if (!el) return;
    if (!e.shiftKey) {
      e.preventDefault();
      scrollTo(el.scrollLeft + (e.deltaY !== 0 ? e.deltaY : e.deltaX));
    }
  };

  const timeAt = (clientX: number) => {
    const cont = contentRef.current!;
    const rect = cont.getBoundingClientRect();
    const xViewport = clientX - rect.left;
    const xInContent = Math.max(0, cont.scrollLeft + xViewport);
    return Math.max(0, xInContent / pxPerSec);
  };

  /* ===== Drag & drop (global di contentRef, biar gak rewel) ===== */
  const allowDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
  };
  const onDropContent = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const id = e.dataTransfer.getData("application/x-media-id");
    if (!id) return;

    const m = mediaMap[id];
    const cont = contentRef.current!;
    const rect = cont.getBoundingClientRect();
    const localY = e.clientY - rect.top;
    const at = clips.length === 0 ? 0 : timeAt(e.clientX);

    // kalau di area overlay -> image overlay (kalau bukan image, tetap masuk ke clip)
    const isOverlayLane = localY >= OVERLAY_Y && localY <= OVERLAY_Y + OVERLAY_H;
    if (isOverlayLane && m?.kind === "image") {
      addImageOverlay(id, at);
      setPlayhead(at);
      return;
    }

    // default: masuk ke clip
    addClipFromMedia(id, at);
    setPlayhead(at);
  };

  /* ===== Scrub (drag di background) ===== */
  const draggingRef = useRef(false);
  const wasPlayingRef = useRef(false);
  const onMouseDownScrub = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-no-scrub="1"]')) return;
    if (!innerRef.current) return;
    const cont = contentRef.current!;
    const rect = cont.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right) return;

    draggingRef.current = true;
    wasPlayingRef.current = isPlaying;
    if (isPlaying) pause();
    setPlayhead(timeAt(e.clientX));

    window.addEventListener("mousemove", onMouseMoveScrub);
    window.addEventListener("mouseup", onMouseUpScrub);
  };
  const onMouseMoveScrub = (e: MouseEvent) => {
    if (!draggingRef.current) return;
    setPlayhead(timeAt(e.clientX));
  };
  const onMouseUpScrub = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    window.removeEventListener("mousemove", onMouseMoveScrub);
    window.removeEventListener("mouseup", onMouseUpScrub);
    if (wasPlayingRef.current) play();
  };
  const onClickTrack = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-no-scrub="1"]')) return;
    e.stopPropagation();
    setPlayhead(timeAt(e.clientX));
  };

  /* ===== Ruler ===== */
  const rulerBg = `repeating-linear-gradient(
    to right,
    transparent 0 ${pxPerSec * 5 - 1}px,
    rgba(255,255,255,.10) ${pxPerSec * 5 - 1}px,
    rgba(255,255,255,.10) ${pxPerSec * 5}px
  )`;
  const timeLabelEvery = Math.max(1, Math.round(60 / (pxPerSec * 5)));
  const fmt = (t: number) => {
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  /* ===== Custom scrollbar ===== */
  const onTrackMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const thumbW = getThumbW();
    const maxX = Math.max(0, rect.width - thumbW);
    const clamped = Math.max(0, Math.min(maxX, relX - thumbW / 2));
    const maxScroll = getMaxScroll();
    const newScroll = maxX === 0 ? 0 : (clamped / maxX) * maxScroll;
    scrollTo(newScroll);
  };
  const thumbDrag = useRef<{ startX: number; startLeft: number } | null>(null);
  const onThumbDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
    thumbDrag.current = { startX: e.clientX, startLeft: rect.left };
    window.addEventListener("mousemove", onThumbMove);
    window.addEventListener("mouseup", onThumbUp);
  };
  const onThumbMove = (e: MouseEvent) => {
    if (!thumbDrag.current || !trackRef.current) return;
    const trackW = trackRef.current.clientWidth;
    const thumbW = getThumbW();
    const maxX = Math.max(0, trackW - thumbW);
    const dx = e.clientX - thumbDrag.current.startX;
    const trackRect = trackRef.current.getBoundingClientRect();
    let x = thumbDrag.current.startLeft - trackRect.left + dx;
    x = Math.max(0, Math.min(maxX, x));
    const maxScroll = getMaxScroll();
    const newScroll = maxX === 0 ? 0 : (x / maxX) * maxScroll;
    scrollTo(newScroll);
  };
  const onThumbUp = () => {
    thumbDrag.current = null;
    window.removeEventListener("mousemove", onThumbMove);
    window.removeEventListener("mouseup", onThumbUp);
  };

  /* ===== Drag to move blocks ===== */
  const draggingBlockRef = useRef<{ type: "clip" | "overlay"; id: string; startX: number; origStart: number } | null>(null);
  const onBlockDown = (type: "clip" | "overlay", id: string, start: number) => (e: React.MouseEvent) => {
    e.stopPropagation();
    draggingBlockRef.current = { type, id, startX: e.clientX, origStart: start };
    window.addEventListener("mousemove", onBlockMove);
    window.addEventListener("mouseup", onBlockUp);
  };
  const onBlockMove = (e: MouseEvent) => {
    const d = draggingBlockRef.current;
    if (!d || !contentRef.current) return;
    const dxPx = e.clientX - d.startX;
    const ds = dxPx / pxPerSec;
    const nStart = Math.max(0, d.origStart + ds);
    if (d.type === "clip") setClipStart(d.id, nStart);
    else setOverlayStart(d.id, nStart);
  };
  const onBlockUp = () => {
    draggingBlockRef.current = null;
    window.removeEventListener("mousemove", onBlockMove);
    window.removeEventListener("mouseup", onBlockUp);
  };

  /* ===== Keyboard: Space (play/pause), S (split) ===== */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        isPlaying ? pause() : play();
      } else if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        splitAt(playhead);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isPlaying, play, pause, splitAt, playhead]);

  /* ===== Selection state ===== */
  const selectedClip = selectedClipId ? clips.find((c) => c.id === selectedClipId) ?? null : null;
  const selectedOverlay = selectedOverlayId ? overlays.find((o) => o.id === selectedOverlayId) ?? null : null;

  return (
    <div className="w-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-2 py-2">
        <div className="flex items-center gap-2">
          <IconBtn title="Select (V)">
            <TbCursorText />
          </IconBtn>

          {/* Split di toolbar */}
          <button
            className="h-8 px-3 rounded-md border border-white/10 bg-[#0f1319] hover:bg-[#151b22] text-[13px] inline-flex items-center gap-2"
            onClick={() => splitAt(playhead)}
            title="Split at playhead (S)"
          >
            <TbScissors className="text-[16px]" />
            Split
          </button>

          <div className="mx-1 h-6 w-px bg-white/10" />
          <IconBtn title="Undo (Ctrl+Z)" disabled>
            <TbArrowBackUp />
          </IconBtn>
          <IconBtn title="Redo (Ctrl+Y)" disabled>
            <TbArrowForwardUp />
          </IconBtn>

          {/* Tambah text overlay cepat */}
          <div className="mx-1 h-6 w-px bg-white/10" />
          <button
            className="h-8 px-3 rounded-md border border-white/10 bg-[#0f1319] hover:bg-[#151b22] text-[13px] inline-flex items-center gap-2"
            onClick={() => addTextOverlay("Your text", playhead)}
            title="Add text overlay at playhead"
          >
            <TbLetterT className="text-[16px]" />
            Text
          </button>

          {/* Clip controls di toolbar */}
          <div className="mx-1 h-6 w-px bg-white/10" />
          <div className="flex items-center gap-2">
            <span className="text-[12px] text-slate-300/90">Clip</span>
            <button
              className={cx(
                "h-7 px-2 rounded border text-[12px]",
                selectedClip?.muted ? "border-red-400/50 bg-red-400/15 text-red-200" : "border-white/15 bg-white/10 text-slate-200"
              )}
              onClick={() => selectedClip && toggleClipMute(selectedClip.id)}
              disabled={!selectedClip}
              title={selectedClip?.muted ? "Unmute" : "Mute"}
            >
              {selectedClip?.muted ? "Muted" : "Mute"}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round((selectedClip?.volume ?? 100) * 100) / 100}
              className="h-1.5 w-32 accent-cyan-400"
              onChange={(e) => selectedClip && setClipVolume(selectedClip.id, parseInt(e.currentTarget.value) / 100)}
              disabled={!selectedClip}
              title="Volume"
            />
          </div>

          {/* Editor text overlay kecil */}
          <div className="mx-1 h-6 w-px bg-white/10" />
          <div className="flex items-center gap-2">
            <span className="text-[12px] text-slate-300/90">Text</span>
            <input
              className="h-7 w-44 px-2 rounded bg-[#0f1319] border border-white/12 text-[12px] outline-none"
              placeholder="Edit text…"
              value={selectedOverlay?.kind === "text" ? selectedOverlay.props.text : ""}
              onChange={(e) => selectedOverlay?.kind === "text" && updateOverlay(selectedOverlay.id, { kind: "text", props: { text: e.currentTarget.value } })}
              disabled={selectedOverlay?.kind !== "text"}
              title="Selected text overlay"
            />
            <input
              type="range"
              min={10}
              max={120}
              step={1}
              value={selectedOverlay?.kind === "text" ? selectedOverlay.props.fontSize : 28}
              className="h-1.5 w-28 accent-cyan-400"
              onChange={(e) =>
                selectedOverlay?.kind === "text" && updateOverlay(selectedOverlay.id, { kind: "text", props: { fontSize: parseInt(e.currentTarget.value) } })
              }
              disabled={selectedOverlay?.kind !== "text"}
              title="Font size"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            className="h-8 w-8 grid place-items-center rounded-md border border-white/10 bg-[#0f1319] hover:bg-[#151b22]"
            onClick={isPlaying ? pause : play}
            title={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? <TbPlayerPause className="text-[16px]" /> : <TbPlayerPlay className="text-[16px]" />}
          </button>

          <IconBtn title="Link/Unlink">
            <TbLink />
          </IconBtn>
          <button
            className={`h-8 w-8 grid place-items-center rounded-md border border-white/10 ${
              muted ? "bg-[#241616] text-red-300" : "bg-[#0f1319] hover:bg-[#151b22]"
            }`}
            onClick={toggleMuted}
            title={muted ? "Unmute" : "Mute"}
          >
            <TbMicrophone />
          </button>

          <IconBtn title="Snapping">
            <TbMagnet />
          </IconBtn>

          <div className="ml-2 text-[12px] text-slate-300/90">Zoom</div>
          <input
            className="mx-2 h-1.5 w-40 accent-cyan-400 cursor-pointer"
            type="range"
            min={10}
            max={400}
            step={1}
            value={zoom}
            onChange={(e) => setZoom(parseInt(e.currentTarget.value))}
          />
          <div className="w-10 text-right text-[12px] tabular-nums">{zoom}%</div>
          <IconBtn title="More">
            <TbDotsVertical className="text-[18px]" />
          </IconBtn>
        </div>
      </div>

      {/* Ruler */}
      <div className="relative h-8 border-y border-white/10 bg-[#11161d] overflow-hidden">
        <div className="absolute top-0 left-[120px] right-0 h-full overflow-hidden">
          <div ref={rulerInnerRef} className="relative h-full" style={{ width: contentWidth }}>
            <div className="absolute inset-0" style={{ backgroundImage: rulerBg }} />
            <div className="absolute inset-0 pointer-events-none">
              {Array.from({ length: Math.ceil(contentWidth / (pxPerSec * 5)) + 2 }).map((_, i) => {
                if (i % timeLabelEvery !== 0) return null;
                const x = i * pxPerSec * 5;
                return (
                  <div key={i} className="absolute top-0" style={{ left: x }}>
                    <div className="text-[10px] text-slate-300 translate-x-[-50%] mt-1">{fmt(i * 5)}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Track area */}
      <div className="relative h-[520px] bg-[#0f1319] select-none" onMouseDown={onMouseDownScrub}>
        {/* Gutter kiri */}
        <div className="absolute left-0 top-0 bottom-0 w-[120px] border-r border-white/10 bg-[#0e141b]">
          <div className="absolute left-0 right-0" style={{ top: OVERLAY_Y, height: OVERLAY_H }}>
            <div className="h-full px-3 flex items-start pt-1 text-[12px] text-slate-300/90">Overlays</div>
          </div>
          <div className="absolute left-0 right-0" style={{ top: CLIP_Y, height: CLIP_H }}>
            <div className="h-full px-3 flex items-start pt-1 text-[12px] text-slate-300/90">Video/Audio</div>
          </div>
        </div>

        {/* Scroll container (global drop target) */}
        <div
          ref={contentRef}
          className="tl-scroll absolute inset-y-0 left-[120px] right-4 overflow-x-auto overflow-y-hidden"
          onWheel={onWheel}
          onClick={onClickTrack}
          onDragOver={allowDrop}
          onDrop={onDropContent}
        >
          <div ref={innerRef} className="relative h-full" style={{ width: contentWidth, paddingRight: INNER_PAD_R }}>
            {/* Playhead */}
            <div className="absolute top-0 bottom-0 w-[2px] bg-cyan-300/80 pointer-events-none" style={{ left: playhead * pxPerSec }} />

            {/* Overlay lane background (visual only) */}
            <div
              className="absolute left-0 right-0 rounded bg-white/[0.02] border border-white/10 pointer-events-none"
              style={{ top: OVERLAY_Y, height: OVERLAY_H }}
            />

            {/* Overlays */}
            {overlays.map((o) => {
              const left = o.start * pxPerSec;
              const width = Math.max(36, o.dur * pxPerSec);
              const isSel = o.id === selectedOverlayId;
              const base = "absolute rounded overflow-hidden border cursor-grab active:cursor-grabbing";
              const cls =
                o.kind === "image"
                  ? `${base} ${isSel ? "border-fuchsia-400/70 bg-fuchsia-400/10" : "border-fuchsia-300/40 bg-fuchsia-300/10"}`
                  : `${base} ${isSel ? "border-emerald-400/70 bg-emerald-400/10" : "border-emerald-300/40 bg-emerald-300/10"}`;
              return (
                <div
                  key={o.id}
                  className={cls}
                  style={{ top: OVERLAY_Y + 8, height: OVERLAY_H - 16, left, width }}
                  onMouseDown={onBlockDown("overlay", o.id, o.start)}
                  onClick={(e) => {
                    e.stopPropagation();
                    selectOverlay(o.id);
                    selectClip(null);
                  }}
                  title={o.kind === "image" ? "Image overlay" : "Text overlay"}
                >
                  <div className="h-5 px-2 flex items-center justify-between text-[11px] bg-white/5">
                    <span className="truncate pr-2">{o.kind === "image" ? "Image" : "Text"}</span>
                    <span className="opacity-80">{fmt(o.dur)}</span>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 top-5 bg-[linear-gradient(90deg,rgba(255,255,255,.18)_1px,transparent_1px)] bg-[length:28px_100%]" />
                  <button
                    className="absolute right-1 top-1 h-5 px-2 rounded bg-white/10 text-[11px] opacity-0 hover:opacity-100 transition"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeOverlay(o.id);
                    }}
                    title="Delete overlay"
                  >
                    Delete
                  </button>
                </div>
              );
            })}

            {/* Main track background (visual only) */}
            <div
              className="absolute left-0 right-0 rounded bg-white/[0.02] border border-white/10 pointer-events-none"
              style={{ top: CLIP_Y, height: CLIP_H }}
            />

            {/* Hint saat kosong */}
            {clips.length === 0 && (
              <div className="absolute left-4 right-4" style={{ top: CLIP_Y + (CLIP_H / 2 - 36) }}>
                <div className="rounded-md border border-dashed border-white/15 bg-[#121821] px-5 py-7 text-slate-300/90">
                  <div className="flex items-center gap-2 text-[13px]">
                    <span className="grid h-5 w-5 place-items-center rounded bg-white/10">
                      <TbMovie className="text-[14px]" />
                    </span>
                    Drag material here and start to create
                  </div>
                </div>
              </div>
            )}

            {/* Clips */}
            {clips.map((c) => {
              const left = c.start * pxPerSec;
              const width = Math.max(40, c.dur * pxPerSec);
              const isSel = c.id === selectedClipId;
              return (
                <div
                  key={c.id}
                  className={cx(
                    "absolute rounded overflow-hidden border cursor-grab active:cursor-grabbing",
                    isSel ? "border-cyan-300/80 bg-cyan-300/10" : "border-cyan-300/40 bg-cyan-300/10"
                  )}
                  style={{ top: CLIP_Y + 8, height: CLIP_H - 16, left, width }}
                  onMouseDown={onBlockDown("clip", c.id, c.start)}
                  onClick={(e) => {
                    e.stopPropagation();
                    selectClip(c.id);
                    selectOverlay(null);
                  }}
                >
                  <div className="h-6 px-2 flex items-center justify-between text-[11px] bg-[#0f171d]/60">
                    <span className="truncate pr-2">{mediaMap[c.mediaId]?.name ?? "clip"}</span>
                    <span className="opacity-80">{fmt(c.dur)}</span>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 top-6 bg-[linear-gradient(90deg,rgba(255,255,255,.12)_1px,transparent_1px)] bg-[length:28px_100%]" />
                  <button
                    className="absolute right-1 top-1 h-5 px-2 rounded bg-white/10 text-[11px] opacity-0 hover:opacity-100 transition"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeClip(c.id);
                    }}
                    title="Delete clip"
                  >
                    Delete
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Custom scrollbar */}
        {contentWidth > viewW && (
          <div className="absolute left-[120px] right-4 bottom-2 z-20" data-no-scrub="1">
            <div ref={trackRef} className="h-2 rounded bg-white/10 cursor-pointer" onMouseDown={onTrackMouseDown}>
              <div
                ref={thumbRef}
                className="h-2 rounded bg-white/60 cursor-pointer"
                style={{ width: 64, transform: "translateX(0px)" }}
                onMouseDown={onThumbDown}
              />
            </div>
          </div>
        )}
      </div>

      {/* hide native scrollbar */}
      <style jsx>{`
        .tl-scroll {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .tl-scroll::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
}

function IconBtn({ children, title, disabled }: { children: React.ReactNode; title?: string; disabled?: boolean }) {
  return (
    <button
      className={cx(
        "h-8 w-8 grid place-items-center rounded-md border border-white/10 bg-[#0f1319] hover:bg-[#151b22] text-slate-200",
        disabled && "opacity-40 pointer-events-none"
      )}
      title={title}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
