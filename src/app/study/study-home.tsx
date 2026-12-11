"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeftIcon, BookOpenIcon, ChevronRightIcon, GraduationCapIcon, PlusIcon, SearchIcon, Shuffle, StarIcon } from "lucide-react";
import { Star } from "@/app/play/[game]/star";
import Spinner from "@/app/study/spinner";
import { BOOKS, Book, divisionColour } from "@/core/model/bible/books";
import { byStudy, chapterStars, ReviewState } from "@/core/model/state/review-state";
import { StateUtil } from "@/core/util/state-util";
import { getStudyVersions } from "@/core/action/study/get-study";
import { MAX_VERSIONS, nextStudy, parseReviewDate, parseStudyKey, studyKey, studyName } from "@/app/study/study-util";

type Testament = "ALL" | "OT" | "NT";

const MAX_STARS = 5;

const normalise = (s: string) => s.replace(/\s/g, "").toLowerCase();

/** Every chapter in the Bible, each with studies of its own */
const ALL_CHAPTERS = BOOKS.reduce((sum, b) => sum + b.chapters, 0);

/** Your studying so far: studies done, the stars they earned, and how many chapters they cover; shown once there's any */
function StudyFigures({ byChapter }: { byChapter: Map<string, ReviewState[]> }) {
    const all = [...byChapter.values()];
    const studies = all.reduce((sum, a) => sum + byStudy(a).size, 0);
    if (!studies) return null;
    const figures = [
        { label: "Studies", value: studies, icon: GraduationCapIcon, colour: "text-ui-text" },
        { label: "Stars", value: all.reduce((sum, a) => sum + chapterStars(a), 0), icon: StarIcon, colour: "text-ui-accent" },
        { label: "Chapters", value: <>{all.length}<span className="text-[14px] font-normal text-ui-muted"> of {ALL_CHAPTERS.toLocaleString()}</span></>, icon: BookOpenIcon, colour: "text-ui-text" },
    ];
    return (
        <dl className="mb-6 grid grid-cols-3 gap-x-4 border-y border-ui-line py-5">
            {figures.map(({ label, value, icon: Icon, colour }) => (
                <div key={label}>
                    <dt className="flex items-center gap-2 text-[13px] text-ui-muted"><Icon aria-hidden className={`size-4 ${colour}`} />{label}</dt>
                    <dd className="mt-1.5 text-[22px] font-semibold tabular-nums">{value}</dd>
                </div>
            ))}
        </dl>
    );
}

/** A row of earned stars, in Play's gold */
function Stars({ stars }: { stars: number }) {
    return (
        <span className="flex items-center" aria-label={`${stars} of ${MAX_STARS} stars`} role="img">
            {Array.from({ length: MAX_STARS }, (_, i) => i < stars
                ? <Star key={i} filled shadow={false} className="!size-3.5 !text-play-accent" />
                : <StarIcon key={i} aria-hidden className="size-3.5 text-ui-faint" strokeWidth={1.5} />)}
        </span>
    );
}

/**
 * A chapter's studies, to choose from: each written so far, done (with its stars) or not yet; then, once every one is
 * done, a new one to write
 */
function ChapterStudies({ book, chapter, attempts }: { book: Book; chapter: number; attempts: ReviewState[] }) {
    const key = studyKey(book.name, chapter);
    const [found, setFound] = useState<{ versions: number[], max: number } | null | undefined>();
    const reducedMotion = useReducedMotion();

    useEffect(() => {
        let live = true;
        setFound(undefined);
        getStudyVersions(key).then((v) => live && setFound(v ?? null)).catch(() => live && setFound(null));
        return () => { live = false; };
    }, [key]);

    const done = byStudy(attempts);
    // Where the studies can't be listed, those done are still shown, and the study page finds the next itself
    const existing = [...new Set([...(found?.versions ?? []), ...done.keys()])].sort((a, b) => a - b);
    const next = found ? nextStudy(existing, [...done.keys()], found.max ?? MAX_VERSIONS) : undefined;

    const row = "flex min-h-12 items-center gap-3 rounded-lg px-3 text-[15px] hover:bg-white/5";
    return (
        <motion.div id="chapter-studies" className="col-span-full my-1 rounded-xl bg-ui-surface p-1.5"
                    initial={reducedMotion ? false : { opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }}>
            <h4 className="sr-only">Studies of {book.name} {chapter}</h4>
            <ul className="grid">
                {existing.map((v) => {
                    const review = done.get(v);
                    const date = review ? parseReviewDate(review.date) : undefined;
                    return (
                        <li key={v}>
                            <Link href={`/study/${key}?study=${v}`} className={row}>
                                <span className="flex-1 font-medium">{studyName(v)}</span>
                                {review ? (
                                    <>
                                        <Stars stars={review.stars ?? 0} />
                                        <span className="w-12 text-right text-[12px] tabular-nums text-ui-muted">
                                            {date?.toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                                        </span>
                                    </>
                                ) : (
                                    <span className="text-[13px] text-ui-muted">Not done yet</span>
                                )}
                                <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-ui-muted" />
                            </Link>
                        </li>
                    );
                })}
                {found === undefined ? (
                    <li className={`${row} text-ui-muted hover:bg-transparent`} role="status">
                        <Spinner className="text-[14px]" />Finding studies
                    </li>
                ) : found === null ? (
                    // couldn't list them: the study page works out which comes next
                    <li>
                        <Link href={`/study/${key}`} className={row}>
                            <PlusIcon aria-hidden className="size-4 shrink-0" />
                            <span className="flex-1 font-medium">{existing.length ? "Next study" : "Start studying"}</span>
                            <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-ui-muted" />
                        </Link>
                    </li>
                ) : next?.isNew ? (
                    <li>
                        <Link href={`/study/${key}?study=${next.version}`} className={`${row} text-[var(--chip)]`}>
                            <PlusIcon aria-hidden className="size-4 shrink-0" />
                            <span className="flex-1 font-medium">{existing.length ? "New study" : "Start studying"}</span>
                            <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-ui-muted" />
                        </Link>
                    </li>
                ) : !next ? (
                    <li className={`${row} text-[13px] text-ui-muted hover:bg-transparent`}>Every study of this chapter is done</li>
                ) : null}
            </ul>
        </motion.div>
    );
}

/**
 * Study home: choosing a passage to study, its chapters showing the stars earned
 * @since 8th October 2026
 */
export default function StudyHome(props: { state?: Map<string, ReviewState>; chapter?: string }) {
    const router = useRouter();
    const [byChapter, setByChapter] = useState<Map<string, ReviewState[]>>(new Map());
    const [testament, setTestament] = useState<Testament>("ALL");
    const [query, setQuery] = useState("");
    // Opened on a chapter's studies when coming back from one of them
    const opened = props.chapter ? parseStudyKey(props.chapter) : undefined;
    const [book, setBook] = useState<Book | undefined>(opened?.book);
    const [selected, setSelected] = useState<number | undefined>(opened?.book ? Number(opened.chapter) : undefined);
    const grid = useRef<HTMLDivElement>(null);
    const [columns, setColumns] = useState(1);

    useEffect(() => {
        if (props.state) StateUtil.setAllReviews(props.state as any);
        try {
            // each chapter's attempts, by its name
            const map = new Map<string, ReviewState[]>();
            StateUtil.getAttemptsByChapter().forEach((attempts, key) => {
                const { book: b, chapter } = parseStudyKey(key);
                if (b) map.set(normalise(`${b.name}${chapter}`), attempts);
            });
            setByChapter(map);
        } catch { /* no saved studies */ }
    }, [props.state]);

    // The chapter grid's columns, so a chapter's studies open beneath its row
    useLayoutEffect(() => {
        const el = grid.current;
        if (!el) return;
        const measure = () => setColumns(getComputedStyle(el).gridTemplateColumns.split(" ").length || 1);
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, [book]);

    const books = useMemo(() => BOOKS
        .filter((b) => testament === "ALL" || b.testament === testament)
        .filter((b) => !query.trim() || normalise(b.name).includes(normalise(query))), [testament, query]);

    function random() {
        const pool = books.length ? books : BOOKS;
        const b = pool[Math.floor(Math.random() * pool.length)];
        router.push(`/study/${studyKey(b.name, Math.floor(Math.random() * b.chapters) + 1)}`);
    }

    return (
        <div className="study pb-16">
            <header className="page-heading">
                <h1>Study</h1>
            </header>

            <StudyFigures byChapter={byChapter} />

            <section aria-labelledby="choose">
                {book ? (
                    <div style={{ "--chip": divisionColour(book) } as React.CSSProperties}>
                        <button type="button" onClick={() => { setBook(undefined); setSelected(undefined); }}
                                className="-ml-2 mb-2 flex min-h-11 items-center gap-2 rounded-lg px-2 text-[14px] text-ui-muted hover:text-ui-text">
                            <ArrowLeftIcon className="size-4" />All books
                        </button>
                        <h3 className="mb-3 text-[22px] font-semibold" style={{ color: "var(--chip)" }}>{book.name}</h3>
                        <div ref={grid} className="grid grid-cols-[repeat(auto-fill,minmax(52px,1fr))] gap-1">
                            {Array.from({ length: book.chapters }, (_, i) => i + 1).map((c) => {
                                const attempts = byChapter.get(normalise(`${book.name}${c}`));
                                // every study's stars, added up
                                const stars = attempts ? chapterStars(attempts) : undefined;
                                // the open chapter's studies sit beneath the end of its row
                                const rowEnd = selected !== undefined && c === Math.min(Math.ceil(selected / columns) * columns, book.chapters);
                                return (
                                    <React.Fragment key={c}>
                                        <button type="button" onClick={() => setSelected(selected === c ? undefined : c)}
                                                aria-expanded={selected === c} aria-controls={selected === c ? "chapter-studies" : undefined}
                                                aria-label={`${book.name} ${c}${stars !== undefined ? `, ${stars} stars` : ""}`}
                                                className="study-chapter" data-studied={stars !== undefined || undefined}
                                                data-selected={selected === c || undefined}>
                                            {c}
                                            {stars !== undefined ? (
                                                <span aria-hidden className="flex items-center gap-px text-[9px] leading-none">
                                                    <Star filled shadow={false} className="!size-2.5 !text-play-accent" />{stars}
                                                </span>
                                            ) : null}
                                        </button>
                                        {rowEnd ? <ChapterStudies key={`s${selected}`} book={book} chapter={selected!} attempts={byChapter.get(normalise(`${book.name}${selected}`)) ?? []} /> : null}
                                    </React.Fragment>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                            <div role="group" aria-label="Testament" className="flex items-center gap-1 rounded-lg bg-ui-surface p-1">
                                {(["ALL", "OT", "NT"] as const).map((t) => (
                                    <button key={t} type="button" aria-pressed={testament === t} onClick={() => setTestament(t)}
                                            aria-label={t === "ALL" ? "All books" : t === "OT" ? "Old Testament" : "New Testament"}
                                            className={`min-h-10 flex-1 whitespace-nowrap rounded-md px-3 text-sm transition sm:flex-none ${testament === t ? "bg-ui-raised text-ui-text" : "text-ui-muted hover:text-ui-text"}`}>
                                        {t === "ALL" ? "All" : t === "OT" ? "Old" : "New"}
                                        <span className="hidden sm:inline">{t === "ALL" ? "" : " Testament"}</span>
                                    </button>
                                ))}
                            </div>
                            {/* search takes what Random leaves */}
                            <div className="flex flex-1 items-center gap-2">
                                <label className="reader-field flex min-w-0 flex-1 items-center gap-2">
                                    <SearchIcon aria-hidden className="size-4 shrink-0 text-ui-muted" />
                                    <input type="search" aria-label="Search books" placeholder="Search books"
                                           value={query} onChange={(e) => setQuery(e.target.value)}
                                           className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-ui-muted" />
                                </label>
                                <button type="button" onClick={random} className="ui-button min-h-10 shrink-0 px-3">
                                    <Shuffle className="size-4" />Random
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {books.map((b) => (
                                <button key={b.name} type="button" onClick={() => setBook(b)}
                                        className="book-chip" style={{ "--chip": divisionColour(b) } as React.CSSProperties}>
                                    {b.name}
                                </button>
                            ))}
                        </div>
                        {books.length === 0 ? (
                            <p className="py-6 text-[14px] text-ui-muted">No books match “{query}”.</p>
                        ) : null}
                    </>
                )}
            </section>
        </div>
    );
}
