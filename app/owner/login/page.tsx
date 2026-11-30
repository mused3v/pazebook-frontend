import { Suspense } from "react";
import LoginMain from "@/components/owner/LoginMain";

export default function OwnerLoginPage() {
  return (
    <Suspense>
      <LoginMain />
    </Suspense>
  );
}
