import { Link } from "@tanstack/react-router";
import { Footprints } from "lucide-react";
import { Button } from "@/components/ui/button";

export function StreetWalkLink({ from }: { from: "campaign" | "arena" | "training" }) {
  return (
    <Button asChild size="sm" variant="outline" className="mt-2 min-h-[44px] w-full sm:w-auto">
      <Link to="/training" search={{ walk: "lucznicza", from }}>
        <Footprints aria-hidden />
        Spacer po Łuczniczej
      </Link>
    </Button>
  );
}
