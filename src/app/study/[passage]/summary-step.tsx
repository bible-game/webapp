'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LightbulbIcon } from 'lucide-react';
import Spinner from '@/app/study/spinner';
import { KeyPoint } from '@/core/action/study/get-study';
import { checkSummary } from '@/core/action/study/check-summary';
import { checkable, editSummary, SUMMARY_MAX_WORDS, wordCount } from '@/app/study/study-util';

/** How long typing must pause before the summary is checked */
const PAUSE_MS = 900;

type Check = { text: string; covered: number[] };

/**
 * Checks a summary against its key points after each pause in typing, keeping the last result on screen
 * while the player types on. `check` runs one straight away, for submitting.
 */
export function useSummaryCheck(passage: string, text: string, enabled: boolean, version = 1) {
    const [last, setLast] = useState<Check>({ text: '', covered: [] });
    const [checking, setChecking] = useState(false);
    const [failed, setFailed] = useState(false);
    const latest = useRef(0);

    const check = useCallback(async (value: string): Promise<number[] | null> => {
        if (!checkable(value)) {
            latest.current++;
            setChecking(false);
            setLast({ text: value, covered: [] });
            return [];
        }
        const id = ++latest.current;
        setChecking(true);
        try {
            const covered = await checkSummary(passage, value, version);
            if (id === latest.current) { setLast({ text: value, covered }); setFailed(false); }
            return covered;
        } catch {
            if (id === latest.current) setFailed(true);
            return null;
        } finally {
            if (id === latest.current) setChecking(false);
        }
    }, [passage, version]);

    useEffect(() => {
        if (!enabled) return;
        const timer = setTimeout(() => check(text), PAUSE_MS);
        return () => clearTimeout(timer);
    }, [text, enabled, check]);

    return { covered: last.covered, checkedText: last.text, checking, failed, check };
}

/** A mark for each key point, filled for each covered */
export function PointDots({ covered, total = 3, className = '' }: { covered: number; total?: number; className?: string }) {
    // How many were filled before, so only the newly filled are staggered
    const [from, setFrom] = useState(covered);
    const [shown, setShown] = useState(covered);
    if (covered !== shown) { setFrom(Math.min(shown, covered)); setShown(covered); }

    return (
        <span className={`study-dots ${className}`} role="img" aria-label={`${covered} of ${total} key points`}>
            {Array.from({ length: total }, (_, i) => (
                // --i staggers dots that fill in together, counted from the first newly filled
                <i key={i} data-on={i < covered ? 'true' : undefined} style={{ '--i': Math.max(0, i - from) } as React.CSSProperties} />
            ))}
        </span>
    );
}

type Props = {
    title: string;
    points: KeyPoint[];
    text: string;
    onText: (text: string) => void;
    covered: number[];
    checking: boolean;
    failed: boolean;
};

/**
 * The last question: summarise the chapter in a few words, watching key points fill in, with a clue towards the next
 * @since 11th December 2026
 */
export default function SummaryStep({ title, points, text, onText, covered, checking, failed }: Props) {
    const next = points.findIndex((_, i) => !covered.includes(i));
    const short = text.trim().length > 0 && !checkable(text);
    const words = wordCount(text);
    const clue = useRef<HTMLDivElement>(null);
    const wasChecking = useRef(false);

    // When a check comes back with points still to find, light the clue up for a moment, as it points to the next
    useEffect(() => {
        const done = wasChecking.current && !checking;
        wasChecking.current = checking;
        const el = clue.current;
        if (!done || failed || next === -1 || !el) return;
        el.removeAttribute('data-flash');
        void el.offsetWidth; // restart the animation if it's still running
        el.setAttribute('data-flash', '');
    }, [checking, failed, next]);

    return (
        <>
            <h2 id="summary-label" className="mb-2 font-condensed text-[24px] font-medium leading-[1.3] text-pretty">
                Summarise {title}
            </h2>
            <div id="summary-status" className="mb-3 flex min-h-6 items-center gap-3 text-[13px]" aria-live="polite">
                <PointDots covered={covered.length} total={points.length} className="live" />
                <span className="tabular-nums text-ui-text">{covered.length} of {points.length} key points</span>
                <span className="text-ui-muted">
                    {checking ? (
                        <span className="inline-flex items-center gap-2 text-ui-text">
                            <Spinner className="text-[12px]" />Checking…
                        </span>
                    ) : failed ? 'Couldn’t check just now' : short ? 'A few more words before it’s checked' : ''}
                </span>
                <span aria-hidden className="ml-auto tabular-nums" style={{ color: words >= SUMMARY_MAX_WORDS ? 'var(--ui-text)' : 'var(--ui-muted)' }}>
                    {words}/{SUMMARY_MAX_WORDS}
                </span>
            </div>
            <p id="summary-limit" className="sr-only">Up to {SUMMARY_MAX_WORDS} words.</p>
            {/* .reader-field sets no vertical padding, so give the text room from the border as from the sides */}
            <textarea
                value={text}
                onChange={(e) => onText(editSummary(text, e.target.value))}
                rows={3}
                aria-labelledby="summary-label"
                aria-describedby="summary-limit summary-status summary-clue"
                className="reader-field w-full resize-none !py-3.5 text-[16px] leading-[1.6] outline-none"
                placeholder="What happens in this chapter?"
            />
            <div id="summary-clue" ref={clue} className="study-clue mt-4" aria-live="polite"
                 onAnimationEnd={(e) => { if (e.target === e.currentTarget) e.currentTarget.removeAttribute('data-flash'); }}>
                <LightbulbIcon aria-hidden className="size-4 shrink-0" />
                {next === -1 ? (
                    <span>All {points.length} key points covered.</span>
                ) : (
                    <span><span className="sr-only">Clue: </span>{points[next].clue}</span>
                )}
            </div>
        </>
    );
}
