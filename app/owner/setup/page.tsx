import { Suspense } from "react";
import SetupMain from "@/components/owner/SetupMain";

export default function OwnerSetupPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[1200px] px-4 py-16 text-[14px] text-ink-soft">Loading setup…</div>}>
      <SetupMain />
    </Suspense>
  );
}
