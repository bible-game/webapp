import { useEffect, useState } from "react";
import Link from "next/link";
import { StateUtil } from "@/core/util/state-util";
import { onZoom } from "@/app/play/[game]/tutorial/map-handle";
import { hasZoomed } from "@/app/play/[game]/tutorial/round-tips";

/**
 * A new player's first round: no game finished on this device, and never logged in here (a player who has, plays on
 * other devices already). Once this round ends, it's saved as finished, and the calendar comes back
 */
export const firstRound = (known: boolean): boolean =>
    !known && ![...StateUtil.getAllGames().values()].some(game => !game.playing);

/**
 * Whether the note shows: in a new player's first round (`eligible`), until they first act on the page, as the zoom note
 * leaves (round-tips.tsx): their first zoom of the map (remembered on this device) or their first guess
 */
export function useDesktopNote(eligible: boolean, guesses: number): boolean {
    const [zoomed, setZoomed] = useState(hasZoomed);
    useEffect(() => eligible && !zoomed ? onZoom(() => setZoomed(true)) : undefined, [eligible, zoomed]);
    return eligible && !zoomed && guesses === 0;
}

/**
 * In the calendar's place in Play's header, during a new player's first round on desktop: the game is made for a phone's
 * browser, and an app is on the roadmap. `calendar` stays everywhere else. CSS decides which shows, so neither flashes:
 * desktop is a mouse or trackpad that can hover, as the round's tips tell it apart (round-tips.tsx); phones and tablets
 * never match. The classes are written out in full so Tailwind finds them
 */
export default function DesktopNote({ calendar }: { calendar: React.ReactNode }) {
    return <>
        <p className="hidden text-center text-[13px] leading-[1.35] text-play-muted text-balance [@media(hover:hover)_and_(pointer:fine)]:block">
            Best played in your mobile browser. Here&apos;s our{" "}
            <Link href="/about/roadmap" className="text-play-text underline underline-offset-2">Roadmap</Link>
        </p>
        <div className="contents [@media(hover:hover)_and_(pointer:fine)]:hidden">{calendar}</div>
    </>;
}
