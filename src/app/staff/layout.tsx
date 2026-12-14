import { AppHeader } from "@/components/app-header";

const nav = [
  { href: "/staff", label: "Dashboard" },
  { href: "/staff/students", label: "Students" },
  { href: "/staff/assessments", label: "Assessments" },
  { href: "/staff/settings", label: "Settings" },
];

export default function StaffLayout({ children }: LayoutProps<"/staff">) {
  return (
    <>
      <AppHeader roleLabel="Staff" nav={nav} />
      {children}
    </>
  );
}
