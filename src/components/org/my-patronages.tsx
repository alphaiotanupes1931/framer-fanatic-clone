import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Heart, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { cancelMyPatronage } from "@/lib/stripe.functions";
import { orgPath } from "@/lib/org-paths";
import { titleCase } from "@/lib/utils";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Patronage = {
  id: string;
  organization_id: string;
  amount_cents: number;
  interval: string;
  status: string;
  organizations: { name: string; slug: string; type: string } | null;
};

function money(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100);
}

/** The signed-in patron's own patronages, with a one-step Cancel patronage control. */
export function MyPatronages({ orgId, compact }: { orgId?: string; compact?: boolean }) {
  const cancel = useServerFn(cancelMyPatronage);
  const [rows, setRows] = useState<Patronage[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState<Patronage | null>(null);
  const [busy, setBusy] = useState(false);
  const [cancelledName, setCancelledName] = useState<string | null>(null);

  const load = async () => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { setRows([]); setLoading(false); return; }
    let query = supabase
      .from("organization_patrons")
      .select("id, organization_id, amount_cents, interval, status, organizations(name, slug, type)")
      .eq("patron_id", auth.user.id)
      .neq("status", "canceled")
      .order("created_at", { ascending: false });
    if (orgId) query = query.eq("organization_id", orgId);
    const { data } = await query;
    setRows((data ?? []) as unknown as Patronage[]);
    setLoading(false);
  };

  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [orgId]);

  const doCancel = async () => {
    if (!confirm) return;
    setBusy(true);
    try {
      await cancel({ data: { patronageId: confirm.id } });
      const name = titleCase(confirm.organizations?.name) || "this artist";
      setCancelledName(name);
      setRows((prev) => prev.filter((r) => r.id !== confirm.id));
      toast.success("Your patronage is cancelled. No further charges will occur.");
      setConfirm(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not cancel. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return compact ? null : <p className="py-6 text-sm text-muted-foreground">Loading your patronages…</p>;

  return (
    <div className="space-y-3">
      {cancelledName && (
        <div className="flex items-start gap-2 rounded-xl border border-border bg-muted p-4 text-sm">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <div><span className="font-semibold">Patronage cancelled.</span> Your support of {cancelledName} has ended and no further charges will occur.</div>
        </div>
      )}
      {rows.length === 0 && !compact && !cancelledName && (
        <p className="py-6 text-sm text-muted-foreground">You are not a patron of any artist right now.</p>
      )}
      {rows.map((row) => {
        const name = titleCase(row.organizations?.name) || "Artist";
        return (
          <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-semibold">
                <Heart className="h-4 w-4 shrink-0 text-primary" />
                {row.organizations && !orgId ? (
                  <Link to={orgPath(row.organizations.type, row.organizations.slug)} className="truncate">{name}</Link>
                ) : (
                  <span className="truncate">{orgId ? "You are a Patron" : name}</span>
                )}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {money(row.amount_cents)} {row.interval === "yearly" ? "per year" : "per month"}{row.status === "past_due" ? " · payment past due" : ""}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirm(row)}
              className="min-h-9 shrink-0 rounded-full border border-red-500/40 px-4 py-2 text-sm font-semibold text-red-600"
            >
              Cancel patronage
            </button>
          </div>
        );
      })}

      <AlertDialog open={!!confirm} onOpenChange={(open) => { if (!open && !busy) setConfirm(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel your patronage?</AlertDialogTitle>
            <AlertDialogDescription>
              Your support of {titleCase(confirm?.organizations?.name) || "this artist"} will end right away and you will not be charged again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Keep supporting</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); void doCancel(); }} className="bg-red-600 text-white">
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Yes, cancel patronage
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
