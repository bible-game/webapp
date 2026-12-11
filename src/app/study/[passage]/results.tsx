'use client'

import React from 'react';
import Link from 'next/link';
import { BookOpenIcon, CheckCircle2, ListIcon, StarIcon, XCircle } from 'lucide-react';
import { Star } from '@/app/play/[game]/star';
import { Study } from '@/core/action/study/get-study';
import { ReviewState } from '@/core/model/state/review-state';
import { ordinal, parseReviewDate, ORIGINAL, QUESTION_COUNT, rightOrder, studyName } from '@/app/study/study-util';
import { LETTERS, optionsOf } from '@/app/study/[passage]/quiz';
import { PointDots } from '@/app/study/[passage]/summary-step';

const MAX_STARS = 5;

type Props = {
    passage: string;
    /** The attempt whose result is shown */
    review: ReviewState;
    /** The study it was at */
    study?: Study;
    title: string;
};

/** An answer as reviewed: right or wrong in colour, and always by icon and label too */
function Answer({ letter, text, right, label }: { letter: string; text: string; right: boolean; label: string }) {
    const Icon = right ? CheckCircle2 : XCircle;
    return (
        <div className="study-option !cursor-default" data-result={right ? 'right' : 'wrong'}>
            <span aria-hidden className="badge !bg-transparent ring-1 ring-current">{letter}</span>
            <span className="min-w-0 flex-1">
                <span className="block text-[11px] font-medium uppercase tracking-wide opacity-80">{label}</span>
                <span className="block text-ui-text">{text}</span>
            </span>
            <Icon aria-hidden className="size-5 shrink-0" />
        </div>
    );
}

/** A key point, marked by whether the player's summary covered it */
function CoveredPoint({ text, covered }: { text: string; covered: boolean }) {
    const Icon = covered ? CheckCircle2 : XCircle;
    return (
        <li className="study-option !cursor-default" data-result={covered ? 'right' : 'wrong'}>
            <span className="min-w-0 flex-1 text-ui-text">
                {text}<span className="sr-only">{covered ? ', covered' : ', not covered'}</span>
            </span>
            <Icon aria-hidden className="size-5 shrink-0" />
        </li>
    );
}

/** An event in its right place, marked by whether the player put it there */
/**
 * An event in its right place, numbered; where the player put it somewhere else, their number for it sits on the
 * right in place of a tick, so a swap reads at a glance
 */
function PlacedEvent({ place, yours, text }: { place: number; yours: number; text: string }) {
    const right = yours === place;
    return (
        <li className="study-option !cursor-default" data-result={right ? 'right' : 'wrong'}>
            <span aria-hidden className="badge place tabular-nums">{place + 1}</span>
            <span className="min-w-0 flex-1 text-ui-text">
                <span className="sr-only">{ordinal(place + 1)}: </span>{text}
                {/* the events end in a full stop already */}
                <span className="sr-only">{right ? ' You put it here.' : yours >= 0 ? ` You put it ${ordinal(yours + 1)}.` : ' You didn’t place it.'}</span>
            </span>
            {right ? (
                <CheckCircle2 aria-hidden className="size-5 shrink-0" />
            ) : (
                <span aria-hidden className="study-yours">You<b>{yours >= 0 ? yours + 1 : '–'}</b></span>
            )}
        </li>
    );
}

/** A legacy summary score as brightness, not hue: green and red belong to the map's regions */
const scoreTone = (score: number) => score > 60 ? 'var(--ui-text)' : score > 40 ? 'var(--ui-muted)' : 'var(--ui-faint)';

/**
 * Your result: stars, and every answer reviewed
 * @since 8th October 2026
 */
export default function Results({ passage, review, study, title }: Props) {
    // A review with no study number is from before 1.2.4, at the chapter's original study
    const version = review.version ?? ORIGINAL;
    // Older studies asked four questions and newer ones three: show as many as this review answered
    const questions = (study?.questions ?? []).slice(0, review.answers.length || QUESTION_COUNT);
    const date = parseReviewDate(review.date);
    const inOrder = rightOrder(study?.events ?? []);
    const ordering = review.ordering ?? [];
    // A review from before event ordering ends with the player's summary instead
    const legacy = !ordering.length;
    // Only an ordering of this study's own events can be marked
    const ordered = !legacy && ordering.length === inOrder.length && ordering.every((text) => inOrder.includes(text));
    const points = study?.points ?? [];
    const covered = review.pointsCovered ?? [];
    // A summary checked against key points, rather than scored the old way
    const summarised = !legacy && review.summary !== undefined;
    const summaryNumber = questions.length + (ordered ? 2 : 1);

    return (
        <div className="pb-16">
            <header className="mb-6">
                <div className="flex items-start justify-between gap-4">
                    <h1 className="text-[30px] font-semibold leading-tight">{title}</h1>
                    <span className="mt-2 flex shrink-0 items-center" role="img" aria-label={`${review.stars} of ${MAX_STARS} stars`}>
                        {Array.from({ length: MAX_STARS }, (_, i) => i < review.stars
                            ? <Star key={i} filled className="!size-6 !text-play-accent" />
                            : <StarIcon key={i} aria-hidden className="size-6 text-ui-faint" strokeWidth={1.5} />)}
                    </span>
                </div>
                <p className="mt-1 text-[14px] text-ui-muted">
                    {studyName(version)}
                    {date ? <> – completed on {date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}</> : null}
                </p>
            </header>

            <section aria-labelledby="review" className="-mx-4 rounded-t-3xl bg-ui-surface px-4 pb-8 pt-6 sm:mx-0 sm:rounded-3xl sm:px-6">
                <h2 id="review" className="mb-6 text-[20px] font-semibold">Study Questions</h2>

                {!study ? (
                    <div className="reading-skeleton" role="status" aria-label="Loading review">
                        {[92, 70, 84, 60].map((w, i) => <span key={i} style={{ width: `${w}%` }} />)}
                    </div>
                ) : (
                    <ol className="grid gap-8">
                        {questions.map((q, i) => {
                            const options = optionsOf(q);
                            const chosen = review.answers[i];
                            const right = chosen === q.correct;
                            return (
                                <li key={i}>
                                    <p className="mb-3 flex gap-2 text-[15px] font-medium">
                                        <span className="tabular-nums text-ui-muted">{String(i + 1).padStart(2, '0')}</span>
                                        {q.content}
                                    </p>
                                    <div className="grid gap-2">
                                        {chosen ? (
                                            <Answer letter={LETTERS[options.indexOf(chosen)] ?? '–'} text={chosen} right={right}
                                                    label={right ? 'Correct' : 'Your answer'} />
                                        ) : null}
                                        {!right ? (
                                            <Answer letter={LETTERS[options.indexOf(q.correct)] ?? '–'} text={q.correct} right label="Correct answer" />
                                        ) : null}
                                    </div>
                                </li>
                            );
                        })}

                        {ordered ? (
                            <li>
                                <p className="mb-3 flex gap-2 text-[15px] font-medium">
                                    <span className="tabular-nums text-ui-muted">{String(questions.length + 1).padStart(2, '0')}</span>
                                    Put the events in order
                                </p>
                                <ol className="grid gap-2">
                                    {inOrder.map((text, i) => (
                                        <PlacedEvent key={text} place={i} yours={ordering.indexOf(text)} text={text} />
                                    ))}
                                </ol>
                            </li>
                        ) : null}

                        {summarised ? (
                            <li>
                                <p className="mb-3 flex gap-2 text-[15px] font-medium">
                                    <span className="tabular-nums text-ui-muted">{String(summaryNumber).padStart(2, '0')}</span>
                                    Your summary
                                </p>
                                {review.summary ? (
                                    <p className="rounded-lg border border-[var(--reader-line)] bg-ui-surface p-3 text-[15px] leading-[1.6]">{review.summary}</p>
                                ) : (
                                    <p className="text-[14px] text-ui-muted">No summary written.</p>
                                )}
                                {points.length ? (
                                    <>
                                        <p className="mb-2 mt-4 flex items-center gap-3 text-[13px]">
                                            <PointDots covered={covered.length} total={points.length} />
                                            <span>{covered.length} of {points.length} key points</span>
                                        </p>
                                        <ul className="grid gap-2">
                                            {points.map((p, i) => <CoveredPoint key={i} text={p.text} covered={covered.includes(i)} />)}
                                        </ul>
                                    </>
                                ) : null}
                                {study.goldenSummary ? (
                                    <div className="mt-4 rounded-lg bg-ui-raised p-3">
                                        <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-ui-muted">Chapter summary</p>
                                        <p className="font-mono text-[16px] leading-[1.5]">{study.goldenSummary}</p>
                                    </div>
                                ) : null}
                            </li>
                        ) : null}

                        {legacy ? (
                            <li>
                                <p className="mb-3 flex gap-2 text-[15px] font-medium">
                                    <span className="tabular-nums text-ui-muted">{String(questions.length + 1).padStart(2, '0')}</span>
                                    Your summary
                                </p>
                                {review.summary ? (
                                    <>
                                        <p className="rounded-lg border border-[var(--reader-line)] bg-ui-surface p-3 text-[15px] leading-[1.6]">{review.summary}</p>
                                        {review.gradingResult?.message ? (
                                            <p className="mt-2 flex items-start gap-2 text-[13px]">
                                                <span className="shrink-0 rounded px-2 py-0.5 font-semibold tabular-nums"
                                                      style={{ color: scoreTone(review.gradingResult.score), background: `color-mix(in srgb, ${scoreTone(review.gradingResult.score)} 14%, transparent)` }}>
                                                    {review.gradingResult.score}
                                                </span>
                                                <span className="text-ui-muted">{review.gradingResult.message}</span>
                                            </p>
                                        ) : null}
                                    </>
                                ) : (
                                    <p className="text-[14px] text-ui-muted">No summary written.</p>
                                )}
                                {study.goldenSummary ? (
                                    <div className="mt-4 rounded-lg bg-ui-raised p-3">
                                        <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-ui-muted">Chapter summary</p>
                                        <p className="font-mono text-[16px] leading-[1.5]">{study.goldenSummary}</p>
                                    </div>
                                ) : null}
                            </li>
                        ) : null}
                    </ol>
                )}

                <div className="mt-10 grid grid-cols-2 gap-3">
                    <Link href={`/read/${passage}`} className="ui-button min-w-0">
                        <BookOpenIcon className="size-4 shrink-0" /><span className="truncate">Read {title}</span>
                    </Link>
                    {/* the chapter's studies, where the next can be taken */}
                    <Link href={`/study?chapter=${passage}`} className="ui-button">
                        <ListIcon className="size-4 shrink-0" />All studies
                    </Link>
                </div>
            </section>
        </div>
    );
}
