"use client";

import { Printer } from "lucide-react";
import { Button } from "./ui/button";

export function PrintReportButton({ label = "Download PDF" }: { label?: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="print:hidden"
      onClick={() => window.print()}
    >
      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </Button>
  );
}
