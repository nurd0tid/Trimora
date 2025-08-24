// src/components/RightPromo.tsx
import Image from "next/image";

export default function RightPromo() {
  return (
    <div className="rounded-[14px] overflow-hidden border border-white/10 bg-[#131922]">
      <div className="relative aspect-[4/5]">
        <Image src="/placeholder.png" alt="Promo" fill className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent" />
        <div className="absolute bottom-3 left-3 right-3 text-sm">
          <div className="mb-1 flex items-center gap-2">
            <span className="inline-block text-[10px] font-semibold px-2 py-[2px] rounded bg-cyan-500/90 text-black">AI</span>
            <span className="font-medium">Auto adjust</span>
          </div>
          <div className="text-white/90 leading-tight">Color adjustment has never been easier</div>
        </div>
      </div>
    </div>
  );
}
