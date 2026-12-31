"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Lock } from "lucide-react";
import { Badge, LockedBadge, OsBadge, difficultyTone, humanize } from "@/components/listing/ListingUI";

export interface Machine {
  slug: string;
  name: string;
  title: string;
  overview: string;
  difficulty: string;
  platform: string;
  os: string;
  cover: string;
  locked: boolean;
}

/** Level-select for write-ups: pick a machine and its scene loads on the stage. */
export function MachineSelect({ machines }: { machines: Machine[] }) {
  const [slug, setSlug] = useState(machines[0].slug);
  const m = machines.find((x) => x.slug === slug) ?? machines[0];

  return (
    <div className="select">
      <article className="stage pixel" aria-live="polite">
        {/* key restarts the load-in animation for each scene */}
        <Image key={m.slug} src={m.cover} alt="" width={1376} height={768} unoptimized preload className="stage-art" />
        <div className="stage-info">
          <div className="flex flex-wrap gap-1.5 mb-3">
            <Badge>{humanize(m.platform)}</Badge>
            <Badge tone={difficultyTone(m.difficulty)}>{humanize(m.difficulty)}</Badge>
            <OsBadge os={m.os} />
            {m.locked && <LockedBadge />}
          </div>
          <h2 className="stage-title">{m.name}</h2>
          <p className="mt-2 max-w-2xl leading-relaxed line-clamp-3 sm:line-clamp-2">{m.overview}</p>
          <Link href={`/writeups/${m.slug}`} aria-label={`Read the write-up: ${m.title}`} className="btn-primary btn-lg pixel mt-5">
            Read the write-up
          </Link>
        </div>
      </article>

      <ul className="roster" aria-label="Pick a machine">
        {machines.map((x) => (
          <li key={x.slug}>
            <button type="button" className="roster-btn pixel" aria-pressed={x.slug === m.slug} onClick={() => setSlug(x.slug)}>
              <Image src={x.cover} alt="" width={1376} height={768} unoptimized />
              <span className="min-w-0">
                <span className="block font-semibold leading-snug line-clamp-1">{x.name}</span>
                <span className="flex items-center gap-1.5 text-sm opacity-80">
                  {humanize(x.difficulty)}
                  {x.locked && (
                    <>
                      <Lock className="w-3.5 h-3.5" aria-hidden />
                      <span className="sr-only">Locked</span>
                    </>
                  )}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
