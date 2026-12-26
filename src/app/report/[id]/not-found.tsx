import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ReportNotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-24 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <FileQuestion className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="mt-5 text-2xl font-bold tracking-tight">Report not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        This shareable report link is invalid, expired, or was deleted. Run a new workload
        estimate to generate a fresh link.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild variant="accent">
          <Link href="/calculator">Calculate Your AI Savings</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Back home</Link>
        </Button>
      </div>
    </div>
  );
}
