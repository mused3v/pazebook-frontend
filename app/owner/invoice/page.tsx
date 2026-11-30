import { Suspense } from "react";
import InvoiceMain from "@/components/owner/InvoiceMain";

export default function OwnerInvoicePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[760px] px-4 py-16 text-[14px] text-ink-soft">Loading invoice…</div>}>
      <InvoiceMain />
    </Suspense>
  );
}
