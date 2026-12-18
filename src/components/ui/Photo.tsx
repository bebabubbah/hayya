import Image from "next/image";
import { cx } from "@/lib/format";

/** Image that fills its (relatively positioned) parent. Uploaded files (data URLs and /api/files) are shown as they are. */
export function Photo({ src, alt, className, sizes = "(max-width: 768px) 100vw, 400px", priority }: { src: string; alt: string; className?: string; sizes?: string; priority?: boolean }) {
  if (src.startsWith("data:") || src.startsWith("blob:") || src.startsWith("/api/files/")) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={cx("absolute inset-0 h-full w-full object-cover", className)} />;
  }
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={cx("object-cover", className)} />;
}
