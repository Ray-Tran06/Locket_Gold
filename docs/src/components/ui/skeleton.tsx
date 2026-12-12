/** Ghi chú tệp: mã nguồn cho src/components/ui/skeleton.tsx; mô tả trách nhiệm chính của module. */
import { cn } from "@/lib/utils";/** Ghi chú: component React Skeleton đảm nhận phần giao diện tương ứng. */


function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("animate-pulse rounded-md bg-primary/10", className)} {...props} />;
}

export { Skeleton };
