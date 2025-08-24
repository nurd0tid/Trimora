// src/components/HeroCreate.tsx
"use client";
import { useRouter } from "next/navigation";
import { FiPlus } from "react-icons/fi";

export default function HeroCreate() {
  const router = useRouter();
  const go = async () => {
    try {
      await (window as any).Desktop?.projectNew?.();
      sessionStorage.setItem("maximize-on-editor", "1");
    } catch {}
    router.push("/editor");
  };

  return (
    <section
      onClick={go}
      role="button"
      className="cursor-pointer select-none rounded-[16px] border border-white/10 overflow-hidden shadow-[0_1px_0_0_rgba(255,255,255,.06)_inset]"
    >
      <div className="relative h-[150px] md:h-[164px] bg-[linear-gradient(135deg,#54d5e4_0%,#2ec2d7_40%,#1999c6_100%)]">
        <div className="h-full flex items-center justify-center">
          <div className="flex items-center gap-3 text-base font-semibold text-black/90">
            <span className="inline-grid h-8 w-8 place-items-center rounded-full bg-white/90 text-black">
              <FiPlus />
            </span>
            Create project
          </div>
        </div>
      </div>
    </section>
  );
}
