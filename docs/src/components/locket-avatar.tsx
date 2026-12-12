/** Ghi chú tệp: hiển thị avatar công khai của Locket hoặc chữ viết tắt khi không có ảnh. */
"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

type LocketAvatarProps = {
  username: string;
  className?: string;
};

/** Ghi chú: component hiển thị ảnh hồ sơ Locket với fallback dễ nhận diện. */
export function LocketAvatar({ username, className }: LocketAvatarProps) {
  const [unavailable, setUnavailable] = useState(false);

  if (unavailable) {
    return (
      <span
        role="img"
        aria-label={`Không có ảnh đại diện công khai cho ${username}`}
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-full bg-amber-100 font-bold text-amber-800",
          className
        )}
      >
        {username.slice(0, 2).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={`/api/locket-avatar/${encodeURIComponent(username)}`}
      alt={`Ảnh đại diện ${username}`}
      className={cn("shrink-0 rounded-full object-cover", className)}
      onError={() => setUnavailable(true)}
    />
  );
}
