"use client";
import { useStore } from "@/stores/useAuthStore";
import { redirect } from "next/navigation";
import { Pending } from "@/components/custom/isPending";
import AdminEditContent from "@/components/custom/admin/adminEditContent";

export default function AdminEditPage() {
  const isBootstrapped = useStore((s) => s.isBootstrapped);
  const role = useStore((s) => s.role);

  if (!isBootstrapped) return <Pending />;
  if (role !== "admin") {
    redirect("/");
    return null;
  }
  return <AdminEditContent />;
}
