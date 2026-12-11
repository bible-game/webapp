import moment from "moment";
import { Book, findBook } from "@/core/model/bible/books";
import { StudyEvent } from "@/core/action/study/get-study";

/** The format reviews store their completion date in */
export const REVIEW_DATE_FORMAT = "dddd, MMMM Do YYYY, h:mm:ss a";

/** A study's key, as used in its address and saved state (e.g. "1John4") */
export function studyKey(book: string, chapter: number | string): string {
    return `${book.replace(/\s/g, "")}${chapter}`;
}

/** The book and chapter in a study key (e.g. "1John4" → 1 John, 4) */
export function parseStudyKey(key: string): { book?: Book; chapter: number } {
    let k = key;
    try { k = decodeURIComponent(key); } catch { /* already decoded */ }
    const match = k.match(/^(.*?)(\d+)$/);
    return { book: findBook(match?.[1]), chapter: match ? parseInt(match[2], 10) : 1 };
}

/** A review's completion date, or undefined if it can't be read */
export function parseReviewDate(date?: string): Date | undefined {
    if (!date) return undefined;
    const parsed = moment(date, REVIEW_DATE_FORMAT, true);
    return parsed.isValid() ? parsed.toDate() : undefined;
}

/** A study's events in the order they happen in the chapter */
export function rightOrder(events: StudyEvent[]): string[] {
    return [...events].sort((a, b) => a.verse - b.verse).map((e) => e.text);
}

/** A study's events in a random order that is never already the right one */
export function shuffledOrder(events: StudyEvent[]): string[] {
    const right = rightOrder(events);
    if (right.length < 2) return right;

    let order = right;
    while (sameOrder(order, right)) {
        order = [...right];
        for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
        }
    }
    return order;
}

/** Whether two orders of events are the same */
export function sameOrder(a: string[], b: string[]): boolean {
    return a.length === b.length && a.every((text, i) => text === b[i]);
}

/** Moves the item at one position to another, leaving the original untouched */
export function move<T>(items: T[], from: number, to: number): T[] {
    if (to < 0 || to >= items.length || from === to) return items;
    const next = [...items];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    return next;
}

/** How many multiple-choice questions a study asks; older studies have a fourth, which is left out */
export const QUESTION_COUNT = 3;


/** Fewer words than this are a fragment, not yet worth checking */
export const SUMMARY_MIN_WORDS = 6;

/** The most words a summary may have: room for every key point, too few to list the whole chapter */
export const SUMMARY_MAX_WORDS = 50;

/** How many words a text has */
export function wordCount(text: string): number {
    return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * What a summary becomes after an edit, given the 50-word limit. Under the limit, any edit stands. Once the summary
 * has its 50 words, an edit that would start another is ignored, so typing simply stops there; a paste that carries
 * it past the limit from under it keeps the words up to the 50th.
 */
export function editSummary(before: string, after: string, max = SUMMARY_MAX_WORDS): string {
    const words = wordCount(after);
    if (words < max) return after;
    // At the limit, one space may follow the last word, as typed before the next; anything more is ignored
    if (words === max) return /\s\s$/.test(after) && after.length > before.length ? before : after;
    return wordCount(before) >= max ? before : limitWords(after, max);
}

/** A text cut after its last allowed word, keeping what the player typed up to there */
export function limitWords(text: string, max = SUMMARY_MAX_WORDS): string {
    if (wordCount(text) <= max) return text;
    const words = [...text.matchAll(/\S+/g)];
    const last = words[max - 1];
    return text.slice(0, (last.index ?? 0) + last[0].length);
}

/** Whether a summary is long enough to check */
export function checkable(summary: string): boolean {
    return wordCount(summary) >= SUMMARY_MIN_WORDS;
}

/** 1st, 2nd, 3rd, 4th, 5th… */
export function ordinal(n: number) {
    const tens = n % 100;
    const suffix = tens >= 11 && tens <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th';
    return `${n}${suffix}`;
}

/** The most studies a chapter can have */
export const MAX_VERSIONS = 10;

/**
 * The version of a chapter's original study, from before 1.2.4: retired, so it's never taken again, but the players
 * who did it can still look back at their result
 */
export const ORIGINAL = 0;

/** A study's name, as players see it: "Study 2", or "Original study" */
export function studyName(version: number): string {
    return version === ORIGINAL ? 'Original study' : `Study ${version}`;
}

/**
 * The study a player goes to next in a chapter: the first written that they haven't done; else, once they've done all
 * written so far, a new one to write (unless the chapter has the most it can); else none
 */
export function nextStudy(existing: number[], done: number[], max = MAX_VERSIONS): { version: number, isNew: boolean } | undefined {
    // a chapter's original study is retired: never one to take, whether done or not
    const current = existing.filter((v) => v !== ORIGINAL);
    const unfinished = current.find((v) => !done.includes(v));
    if (unfinished !== undefined) return { version: unfinished, isNew: false };
    const next = Math.max(0, ...current) + 1;
    return next <= max ? { version: next, isNew: true } : undefined;
}
