import Image from "next/image";

/** 16:9 cover art. Decorative: the title beside it already names the entry. */
export function Cover({ src, preload, className = "" }: { src: string; preload?: boolean; className?: string }) {
  return (
    <div className={`cover ${className}`}>
      {/* unoptimized: resampling would blur the pixel grid */}
      <Image src={src} alt="" width={1376} height={768} unoptimized preload={preload} />
    </div>
  );
}
