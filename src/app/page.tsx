"use client";
import Topbar from "@/components/Topbar";
import SidebarMain from "@/components/SidebarMain";
import HeroCreate from "@/components/HeroCreate";
import QuickRow from "@/components/QuickRow";
import MoreTools from "@/components/MoreTools";
import ProjectsSection from "@/components/ProjectsSection";
import RightPromo from "@/components/RightPromo";
import { useState } from "react";

export default function Page() {
  const [active, setActive] = useState<"home" | "spaces">("home");

  return (
    <div className="relative h-screen w-screen bg-[#0D1217] text-white overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 z-0
                      bg-[linear-gradient(180deg,#0F2224_0%,rgba(0,0,0,0)_200px)]"
      />
      <div className="relative z-10 flex">
        <SidebarMain active={active} onSelect={setActive} />
        <main className="flex-1 min-w-0 flex flex-col">
          <Topbar />
          <div className="flex-1 min-h-0">
            <div className="mx-auto max-w-[1340px] px-5 pt-4 pb-6 h-full overflow-hidden">
              {active === "home" ? (
                <>
                  <div className="grid grid-cols-12 gap-4 items-start">
                    <div className="col-span-12 xl:col-span-9 space-y-4">
                      <HeroCreate />
                      <QuickRow />
                    </div>
                    <aside className="col-span-12 xl:col-span-3">
                      <RightPromo />
                    </aside>
                  </div>
                  <MoreTools />
                  <ProjectsSection />
                </>
              ) : (
                <ProjectsSection />
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
