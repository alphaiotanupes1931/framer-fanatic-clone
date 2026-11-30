import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const previewClasses = { 2: "line-clamp-2", 3: "line-clamp-3", 5: "line-clamp-5" };

export function ExpandableText({ text, html = false, previewLines = 3, className, contentClassName, onReadMore }: {
  text: string;
  html?: boolean;
  previewLines?: 2 | 3 | 5;
  className?: string;
  contentClassName?: string;
  onReadMore?: () => void;
}) {
  const id = useId();
  const content = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);

  useEffect(() => { setExpanded(false); }, [text]);
  useEffect(() => {
    const node = content.current;
    if (!node || expanded) return;
    const measure = () => setCanExpand(node.scrollHeight > node.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [text, expanded, previewLines]);

  return (
    <div className={cn("relative min-w-0", className)}>
      <div
        id={id}
        ref={content}
        className={cn("break-words", !html && "whitespace-pre-line", contentClassName, !expanded && previewClasses[previewLines])}
        {...(html ? { dangerouslySetInnerHTML: { __html: text } } : { children: text })}
      />
      {canExpand && (
        <Button
          type="button"
          variant="link"
          className="relative z-20 h-auto gap-1 px-0 py-1 text-inherit"
          aria-controls={onReadMore ? undefined : id}
          aria-expanded={expanded}
          aria-haspopup={onReadMore ? "dialog" : undefined}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (onReadMore) onReadMore();
            else setExpanded((value) => !value);
          }}
        >
          {expanded ? "Read less" : "Read more"}
          {expanded ? <ChevronUp /> : <ChevronDown />}
        </Button>
      )}
    </div>
  );
}