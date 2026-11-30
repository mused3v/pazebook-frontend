import { Suspense } from "react";
import ResetPasswordMain from "@/components/auth/ResetPasswordMain";

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordMain />
    </Suspense>
  );
}
