import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

/** The Baltimore neighborhood dropdown shared by every create page form. */
export function NeighborhoodSelect({
  id,
  value,
  onChange,
  options,
  error,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly string[];
  error?: string | null;
}) {
  // A value outside the list shows the placeholder, so it never looks selected.
  const selected = options.includes(value) ? value : null;
  return (
    <>
      <Select value={selected ?? ""} onValueChange={onChange}>
        <SelectTrigger
          id={id}
          aria-label="Neighborhood"
          aria-required
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`h-auto w-full rounded-md bg-white px-4 py-2.5 text-sm focus:border-[#d4580a] focus:ring-1 focus:ring-[#d4580a]/30 ${error ? "border-destructive" : "border-neutral-200"}`}
        >
          <SelectValue placeholder="Select neighborhood..." />
        </SelectTrigger>
        <SelectContent className="max-h-72 rounded-2xl border-neutral-200">
          {options.map((name) => (
            <SelectItem key={name} value={name} className="cursor-pointer rounded-full py-2 pr-8 pl-4 text-sm focus:bg-muted focus:text-foreground">
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && <p id={`${id}-error`} role="alert" className="text-xs text-destructive">{error}</p>}
    </>
  );
}
