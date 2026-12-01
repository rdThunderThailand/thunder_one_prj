import type { Metadata } from "next";
import { Suspense } from "react";
import { HelpDraftBanner } from "@/features/help/components/HelpDraftBanner";

// Public Help Center (Help Spec HLP-001–003, HLP-005–008). Deliberately outside the (dashboard)
// group: no getSession(), no Sidebar/Topbar — Public Help works without the Identity service
// (D-G7-01). src/proxy.ts lets /help through without a session cookie. A super admin who is signed in
// also reads unpublished Guides here (features/help/services/help-content.ts).
export const metadata: Metadata = {
  title: { default: "Help Center", template: "%s | Help Center | ThunderOne" },
  description: "ThunderOne guides, troubleshooting and reference.",
};

export default function HelpLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <Suspense fallback={null}>
        <HelpDraftBanner />
      </Suspense>
      {children}
    </>
  );
}
