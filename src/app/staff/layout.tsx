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
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
    </>
  );
}
