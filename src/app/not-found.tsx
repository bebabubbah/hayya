import { Compass } from "lucide-react";
import { EmptyState, pageClass } from "@/components/ui/primitives";
import { LinkButton } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className={pageClass}>
      <EmptyState className="mt-16" icon={<Compass className="h-5 w-5" />} title="This page wandered off" action={<LinkButton href="/">Back to Discover</LinkButton>} />
    </div>
  );
}
