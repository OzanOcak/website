// app/(protected)/layout.tsx
"use client";
import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useStore } from "@/stores/useAuthStore";
import useInactivityTimeout from "@/hooks/sessions/useInactivityTimeout";
import { Pending } from "@/components/custom/isPending";

interface ProtectedLayoutProps {
  children: React.ReactNode;
}

export default function PrivateLayout({ children }: ProtectedLayoutProps) {
  const router = useRouter();
  useInactivityTimeout();

  const accessToken = useStore((s) => s.accessToken);
  const isAuthenticated = !!accessToken;

  const pathname = usePathname(); // Get the current path

  const isBootstrapped = useStore((s) => s.isBootstrapped);

  const role = useStore((state) => state.role); // Get role from Zustand store
  const setPath = useStore((state) => state.setPath); // Get setPath from Zustand store

  // Check if the current path starts with /admin
  const isAdminRoute = pathname.startsWith("/admin");

  // Get required roles for admin routes if applicable

  //const hasAccess = requiredRoles.includes(role); // Check if the user has the required roles
  const currentPath =
    typeof window !== "undefined" ? window.location.pathname : "/";

  useEffect(() => {
    // DON'T redirect until bootstrap is done
    if (!isBootstrapped) return;
    if (!isAuthenticated) {
      router.push("/");
      return;
    }
    if (isAdminRoute) {
      router.push("/"); // Redirect to home if no access
    } else {
      setPath(currentPath); // Save the current path in the store
    }
  }, [
    isBootstrapped,
    role,
    isAuthenticated,
    isAdminRoute,
    router,
    currentPath,
    setPath,
  ]);

  // Use the modified useInactivityTimeout with a redirect on timeout
  useInactivityTimeout(30 * 60 * 1000, () => {
    router.push("/");
  });
  if (!isBootstrapped) return <Pending />;

  // Render children if access is granted
  return !isAuthenticated || !isAdminRoute ? children : null;
}
