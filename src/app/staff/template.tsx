import type { ReactNode } from "react";
import { PageMain } from "@/components/page-main";

export default function StaffTemplate({ children }: { children: ReactNode }) {
  return <PageMain>{children}</PageMain>;
}
