import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth-session";
import { DeviceStateProvider } from "@/hooks/use-device-state";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <DeviceStateProvider>
      <DashboardShell>{children}</DashboardShell>
    </DeviceStateProvider>
  );
}
