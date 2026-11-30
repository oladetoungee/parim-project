import { SidebarShell } from "@/features/app/SidebarShell";

/** The board, with its sidebar. The story and the decisions sit outside this group. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <SidebarShell>{children}</SidebarShell>;
}
