import { useUserRole } from "@/hooks/use-user-role";

export function useIsAdmin(): boolean {
  return useUserRole().isAdmin;
}