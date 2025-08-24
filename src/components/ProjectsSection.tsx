// src/components/ProjectsSection.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FiSearch, FiGrid, FiList, FiTrash2, FiLink2, FiClock, FiMoreHorizontal, FiTrash } from "react-icons/fi";

type Item = { id: string; name: string; duration: number; updatedAt: number };

export default function ProjectsSection() {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [view, setView] = useState<"grid" | "list">("grid");

  const load = async () => {
    try {
      const list = (await window.Desktop?.projectList?.()) as Item[] | undefined;
      if (list) setItems(list);
    } catch {}
  };
  useEffect(() => {
    load();
  }, []);

  const open = async (id: string) => {
    try {
      const ok = await window.Desktop?.projectOpen?.(id);
      if (ok) router.push("/editor");
    } catch {}
  };
  const del = async (id: string) => {
    try {
      const ok = await window.Desktop?.projectDelete?.(id);
      if (ok) load();
    } catch {}
  };

  const fmt = (t: number) => {
    const m = Math.floor(t / 60),
      s = Math.floor(t % 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const content = useMemo(() => {
    if (items.length === 0) {
      return (
        <div className="relative min-h-[220px] grid place-items-center rounded-xl border border-white/10">
          <div className="text-white/70 text-[13px]">No projects yet. Create a new one!</div>
        </div>
      );
    }
    if (view === "grid") {
      return (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-4">
          {items.map((it) => (
            <div key={it.id} className="group rounded-lg border border-white/10 bg-white/[0.04] overflow-hidden">
              <button onClick={() => open(it.id)} className="w-full text-left">
                <div className="aspect-[16/10] bg-black/30" />
                <div className="p-2">
                  <div className="text-[13px] font-medium truncate">{it.name || "Project"}</div>
                  <div className="text-[12px] text-white/70 flex items-center gap-1 mt-0.5">
                    <FiClock className="opacity-80" /> {fmt(it.duration)}
                  </div>
                </div>
              </button>
              <div className="px-2 pb-2">
                <button
                  onClick={() => del(it.id)}
                  className="h-7 px-2 rounded border border-white/10 text-[12px] text-white/80 hover:bg-white/10 inline-flex items-center gap-1"
                  title="Delete"
                >
                  <FiTrash /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      );
    }
    // list
    return (
      <div className="rounded-lg border border-white/10 overflow-hidden">
        {items.map((it) => (
          <div key={it.id} className="flex items-center justify-between bg-white/[0.04] border-b border-white/10">
            <button onClick={() => open(it.id)} className="flex-1 px-3 py-2 text-left">
              <div className="truncate">{it.name || "Project"}</div>
              <div className="text-[12px] text-white/60">{fmt(it.duration)}</div>
            </button>
            <button onClick={() => del(it.id)} className="h-8 w-8 grid place-items-center hover:bg-white/10 border-l border-white/10" title="Delete">
              <FiTrash />
            </button>
          </div>
        ))}
      </div>
    );
  }, [items, view]); // eslint-disable-line

  return (
    <section className="mt-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-base font-semibold">Projects</h3>
        <div className="flex items-center gap-2">
          <IconBtn title="Search">
            <FiSearch />
          </IconBtn>
          <div className="flex rounded-md overflow-hidden border border-white/10">
            <SegBtn title="Grid" active={view === "grid"} onClick={() => setView("grid")}>
              <FiGrid />
            </SegBtn>
            <SegBtn title="List" active={view === "list"} onClick={() => setView("list")}>
              <FiList />
            </SegBtn>
          </div>
          <PillBtn>
            <FiMoreHorizontal /> <span>More</span>
          </PillBtn>
          <PillBtn>
            <FiLink2 /> <span>Project sync</span>
          </PillBtn>
        </div>
      </div>
      {content}
    </section>
  );
}

function IconBtn({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <button title={title} className="h-8 w-8 grid place-items-center rounded-md bg-white/5 border border-white/10 text-white/85 hover:bg-white/10">
      {children}
    </button>
  );
}
function SegBtn({ children, title, active = false, onClick }: { children: React.ReactNode; title?: string; active?: boolean; onClick?: () => void }) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={`h-8 w-8 grid place-items-center text-white/85 ${active ? "bg-white/10" : "bg-white/5 hover:bg-white/10"}`}
    >
      {children}
    </button>
  );
}
function PillBtn({ children }: { children: React.ReactNode }) {
  return <button className="px-3 h-8 rounded-md bg-white/5 border border-white/10 text-sm hover:bg-white/10 flex items-center gap-1">{children}</button>;
}
