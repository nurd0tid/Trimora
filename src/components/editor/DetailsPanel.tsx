// src/components/editor/DetailsPanel.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { TbInfoCircle, TbCopy, TbDots } from "react-icons/tb";

type DetailsData = {
  name: string;
  path?: string;
  aspectRatio: string;
  resolution: string;
  frameRate: string;
  importedMedia: string;
  proxy: "Turned off" | "Turned on";
  arrangeLayers: "Turned off" | "Turned on";
};

type Props = {
  data?: Partial<DetailsData>;
  onModify?: () => void;
};

export default function DetailsPanel({ data, onModify }: Props) {
  const [projPath, setProjPath] = useState<string | undefined>(data?.path);

  useEffect(() => {
    (async () => {
      try {
        if (!projPath) {
          const p = await window.Desktop?.projectPaths?.();
          if (p?.root) setProjPath(p.root);
        }
      } catch {}
    })();
  }, [projPath]);

  const d: DetailsData = useMemo(
    () => ({
      name: data?.name ?? genTitle(),
      path: projPath,
      aspectRatio: data?.aspectRatio ?? "Original",
      resolution: data?.resolution ?? "Adapted",
      frameRate: data?.frameRate ?? "30.00fps",
      importedMedia: data?.importedMedia ?? "Stay in original location",
      proxy: data?.proxy ?? "Turned off",
      arrangeLayers: data?.arrangeLayers ?? "Turned on",
    }),
    [data, projPath]
  );

  const copyPath = async () => {
    if (!d.path) return;
    try {
      await navigator.clipboard.writeText(d.path);
    } catch {}
  };

  return (
    <section className="h-full w-full overflow-hidden relative">
      {/* header */}
      <div className="h-9 flex items-center justify-between px-3 border-b border-white/10">
        <span className="text-[13px] text-slate-100">Details</span>
        <TbDots className="text-[16px] text-cyan-300/80" />
      </div>

      {/* content (pb-12 supaya nggak ketutup tombol Modify) */}
      <div className="p-3 pb-12 space-y-3 text-[12px]">
        <Row label="Name">{d.name}</Row>

        <Row label="Path">
          {d.path ? (
            <div className="flex items-start gap-2 min-w-0">
              <span className="break-words whitespace-pre-wrap leading-relaxed text-slate-100" title={d.path}>
                {d.path}
              </span>
              <button
                onClick={copyPath}
                className="shrink-0 grid h-6 w-6 place-items-center rounded border border-white/10 text-slate-200/80 hover:bg-white/10"
                title="Copy"
              >
                <TbCopy className="text-[14px]" />
              </button>
            </div>
          ) : (
            <span className="text-slate-400">—</span>
          )}
        </Row>

        <Row label="Aspect ratio">{d.aspectRatio}</Row>
        <Row label="Resolution">{d.resolution}</Row>
        <Row label="Frame rate">{d.frameRate}</Row>
        <Row label="Imported media">{d.importedMedia}</Row>

        <Divider />

        <Row label="Proxy" hint="Generate low-res media for smoother editing">
          {d.proxy}
        </Row>
        <Row label="Arrange layers" hint="Automatically manage layer order on timeline">
          {d.arrangeLayers}
        </Row>
      </div>

      {/* tombol pojok kanan bawah */}
      <button onClick={onModify} className="absolute bottom-3 right-3 h-7 px-3 rounded bg-[#2a2f36] text-[12px] border border-white/10 hover:bg-[#323840]">
        Modify
      </button>
    </section>
  );
}

/* ---------- subcomponents ---------- */

function Row({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-3 items-start">
      <div className="text-slate-400 flex items-center gap-1.5">
        <span>{label}</span>
        {hint && (
          <span className="text-slate-500" title={hint}>
            <TbInfoCircle className="text-[14px]" />
          </span>
        )}
      </div>
      <div>{children}</div>
    </div>
  );
}

function Divider() {
  return <div className="h-px w-full bg-white/10 my-2" />;
}

function genTitle() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${mm}${dd} (1)`;
}
