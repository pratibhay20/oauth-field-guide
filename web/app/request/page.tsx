import type { Metadata } from "next";
import { Suspense } from "react";
import { RequestFlow } from "@/components/request/RequestFlow";

export const metadata: Metadata = {
  title: "Generate a guide",
  description: "Enter an app name or website. An agent reads the provider's developer docs and writes a setup guide.",
};

export default function RequestPage() {
  return (
    <Suspense>
      <RequestFlow />
    </Suspense>
  );
}
