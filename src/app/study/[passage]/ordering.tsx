'use client'

import React, { useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ordinal } from '@/app/study/study-util';

type Props = {
    /** Every event, in the order the list shows those not yet numbered */
    pool: string[];
    /** The events tapped so far, in the order the player says they happened */
    order: string[];
    /** The id of the heading that names the step */
    labelledBy: string;
    onChange: (order: string[]) => void;
};

/** The tallest an event panel grows, and the gap kept above the footer */
const MAX_PANEL = 56;
const FOOT_GAP = 12;

/** Each style the list can take, roomiest first, matching .study-events; with a panel's least height there */
const STYLES = [
    { name: undefined, min: 44 },
    { name: 'compact', min: 44 },
    { name: 'tight', min: 40 },
] as const;

/** Where an element starts on the page, by layout alone */
function pageTop(el: HTMLElement) {
    let top = 0;
    for (let node: HTMLElement | null = el; node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
    return top;
}

/**
 * Shares the room between the list's top and the fixed footer among its panels, so it all fits the screen without
 * scrolling. Starting from the roomiest style whenever the screen changes, it steps down a style for as long as the
 * text still pushes past the footer; all before the browser paints.
 */
function useFitToScreen(count: number) {
    const list = useRef<HTMLOListElement>(null);
    const [level, setLevel] = useState(0);
    const [height, setHeight] = useState<number>();
    const [resized, setResized] = useState(0);

    useLayoutEffect(() => {
        function restart() {
            setLevel(0);
            setResized((n) => n + 1);
        }
        // again once the step has faded in, once fonts have loaded, and whenever the heading above the list or the
        // footer below it changes height (a heading rewrapping in its web font, the footer settling)
        const settled = setTimeout(restart, 400);
        document.fonts?.ready.then(restart);
        const watched = [list.current?.previousElementSibling, document.querySelector('.chrome-foot')]
            .filter((el): el is Element => !!el);
        const heights = new Map(watched.map((el) => [el, el.getBoundingClientRect().height]));
        const observer = new ResizeObserver((entries) => {
            const changed = entries.filter((e) => {
                const h = e.target.getBoundingClientRect().height;
                const was = heights.get(e.target);
                heights.set(e.target, h);
                return h !== was;
            });
            if (changed.length) restart();
        });
        watched.forEach((el) => observer.observe(el));
        window.addEventListener('resize', restart);
        return () => { clearTimeout(settled); observer.disconnect(); window.removeEventListener('resize', restart); };
    }, []);

    useLayoutEffect(() => {
        const el = list.current;
        if (!el) return;

        const foot = document.querySelector('.chrome-foot')?.getBoundingClientRect().top ?? window.innerHeight;
        // positions with the page scrolled to the top, as the footer is fixed
        const top = pageTop(el);
        const room = foot - top - FOOT_GAP;

        // Everything but the panels themselves (the gaps) keeps its size
        const panels = [...el.querySelectorAll<HTMLElement>('.study-event')];
        const rest = el.offsetHeight - panels.reduce((sum, p) => sum + p.offsetHeight, 0);
        const { min } = STYLES[level];
        const fitted = Math.floor(Math.min(MAX_PANEL, Math.max(min, (room - rest) / count)));

        // Size the panels first, then see whether their text lets it all fit
        if (fitted !== height) { setHeight(fitted); return; }
        if (top + el.offsetHeight > foot - FOOT_GAP + 1 && level < STYLES.length - 1) setLevel(level + 1);
    }, [level, height, resized, count]);

    return { list, height, style: STYLES[level].name };
}

/**
 * The chapter's events, for the player to tap in the order they happened: each tap numbers an event and moves it up
 * after those already numbered, so the list reads down in the player's order; tapping a numbered event clears it,
 * closing up the numbers after it and returning it among the rest
 * @since 10th December 2026
 */
export default function Ordering({ pool, order, labelledBy, onChange }: Props) {
    const [announcement, setAnnouncement] = useState('');
    const { list, height, style } = useFitToScreen(pool.length);
    const reduced = useReducedMotion();
    const shown = [...order, ...pool.filter((text) => !order.includes(text))];

    function toggle(text: string) {
        if (order.includes(text)) {
            onChange(order.filter((t) => t !== text));
            setAnnouncement(`Cleared: ${text}`);
        } else {
            onChange([...order, text]);
            const place = order.length + 1;
            setAnnouncement(place === pool.length ? `${ordinal(place)}, and last: ${text}` : `${ordinal(place)}: ${text}`);
        }
    }

    return (
        <>
            <ol ref={list} aria-labelledby={labelledBy} aria-describedby="ordering-hint" data-fit={style}
                style={height ? { ['--event-h' as string]: `${height}px` } : undefined}
                className="study-events mt-4 sm:mt-6">
                {shown.map((text) => {
                    const place = order.indexOf(text) + 1;
                    return (
                        // Events glide to their new places when the order changes, and only then: never as the
                        // panels are sized to the screen, so the step simply fades in
                        <motion.li key={text} layout={reduced ? false : 'position'} layoutDependency={order.join('\n')}
                                   transition={{ type: 'spring', stiffness: 500, damping: 40 }}>
                            <button type="button" onClick={() => toggle(text)} aria-pressed={place > 0}
                                    aria-label={place ? `${text}, ${ordinal(place)}` : text}
                                    data-placed={place ? 'true' : undefined}
                                    className="study-option study-event">
                                <span aria-hidden className="badge tabular-nums">{place || ''}</span>
                                <span aria-hidden className="min-w-0 flex-1">{text}</span>
                            </button>
                        </motion.li>
                    );
                })}
            </ol>
            <p id="ordering-hint" className="sr-only">
                Choose the events in the order they happened; each moves up after those already chosen. Choose a numbered
                event again to clear it.
            </p>
            <p aria-live="polite" className="sr-only">{announcement}</p>
        </>
    );
}
