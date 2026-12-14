import type { ReactNode } from "react";
import { PageMain } from "@/components/page-main";

export default function StudentTemplate({ children }: { children: ReactNode }) {
  return <PageMain>{children}</PageMain>;
}
