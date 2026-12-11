'use client'

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import moment from 'moment';
import { ArrowLeftIcon, BookOpenIcon, XIcon } from 'lucide-react';
import { Question, Study } from '@/core/action/study/get-study';
import { ReviewState } from '@/core/model/state/review-state';
import { StateUtil } from '@/core/util/state-util';
import { post } from '@/core/action/http/post';
import { QUESTION_COUNT, REVIEW_DATE_FORMAT, rightOrder, sameOrder, shuffledOrder, checkable } from '@/app/study/study-util';
import GroundWindow from "@/core/component/ground-window";
import Ordering from '@/app/study/[passage]/ordering';
import SummaryStep, { useSummaryCheck } from '@/app/study/[passage]/summary-step';
import { PassageText } from '@/app/study/[passage]/passage-viewer';

export const LETTERS = ['A', 'B', 'C'];

/** A question's options, in order */
export const optionsOf = (q: Question) => [q.optionOne, q.optionTwo, q.optionThree];

type Props = {
    /** The study's key, as in its address; reviews are saved under it */
    passage: string;
    study: Study;
    title: string;
    loggedIn: boolean;
    /** Which attempt at the chapter this is: the study's number, as each study is taken once */
    attempt: number;
    onSubmit: (review: ReviewState) => void;
};

/**
 * The study, one step at a time: three questions, the chapter's events to place in order, then a short summary
 * @since 8th October 2026
 */
export default function Quiz({ passage, study, title, loggedIn, attempt, onSubmit }: Props) {
    const questions = study.questions.slice(0, QUESTION_COUNT);
    const events = study.events ?? [];
    const points = study.points ?? [];
    const hasOrdering = events.length > 1;
    const hasSummary = points.length > 0;
    const orderingStep = hasOrdering ? questions.length : -1;
    const summaryStep = hasSummary ? questions.length + (hasOrdering ? 1 : 0) : -1;
    const steps = questions.length + (hasOrdering ? 1 : 0) + (hasSummary ? 1 : 0);
    const [step, setStep] = useState(0);
    const [answers, setAnswers] = useState<string[]>([]);
    // Events start in a tray, shuffled, and the player places them in order
    const [pool] = useState<string[]>(() => shuffledOrder(events));
    const [order, setOrder] = useState<string[]>([]);
    const [summary, setSummary] = useState('');
    const [submitting, setSubmitting] = useState(false);
    // The passage, shown in place of the question while the player reads it
    const [reading, setReading] = useState(false);
    const summaryCheck = useSummaryCheck(passage, summary, hasSummary && step === summaryStep, study.version ?? 1);
    const reduced = useReducedMotion();
    const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

    const onOrdering = step === orderingStep;
    const onSummary = step === summaryStep;
    const isLast = step === steps - 1;
    const question = questions[step];
    const allAnswered = questions.every((_, i) => answers[i]);

    useEffect(() => {
        window.scrollTo({ top: 0 });
    }, [step]);

    function choose(option: string) {
        const next = [...answers];
        next[step] = option;
        setAnswers(next);
    }

    // Arrow keys move the choice within the group, as for native radios
    function onOptionKey(e: React.KeyboardEvent, index: number) {
        const delta = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
        if (!delta) return;
        e.preventDefault();
        const options = optionsOf(question);
        const nextIndex = (index + delta + options.length) % options.length;
        choose(options[nextIndex]);
        optionRefs.current[nextIndex]?.focus();
    }

    async function submit() {
        setSubmitting(true);
        // The star is settled on the summary as submitted, so check it again if it changed since the last check
        let covered = summaryCheck.covered;
        if (hasSummary && summaryCheck.checkedText !== summary) {
            covered = checkable(summary) ? (await summaryCheck.check(summary)) ?? covered : [];
        }

        let stars = questions.reduce((acc, q, i) => acc + (answers[i] === q.correct ? 1 : 0), 0);
        if (hasOrdering && sameOrder(order, rightOrder(events))) stars += 1;
        // the summary's star needs every key point
        if (hasSummary && points.every((_, i) => covered.includes(i))) stars += 1;

        const review: ReviewState = {
            stars,
            answers,
            ordering: hasOrdering ? order : [],
            summary: hasSummary ? summary.trim() : undefined,
            pointsCovered: hasSummary ? covered : undefined,
            passageKey: passage,
            date: moment(new Date()).format(REVIEW_DATE_FORMAT),
            attempt,
            version: study.version ?? 1,
        };

        if (loggedIn) post(`${process.env.SVC_USER}/state/review`, review);
        StateUtil.setReview(review);
        onSubmit(review);
    }

    const motionProps = reduced
        ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.12 } }
        : { initial: { opacity: 0, x: 16 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -16 }, transition: { duration: 0.18 } };

    const selectedIndex = question ? optionsOf(question).indexOf(answers[step]) : -1;

    return (
        // Room for the fixed footer and a 12px gap, less the page's own 48px bottom padding, so a step that fits
        // the screen (the events to order) never scrolls
        <div className="pb-[calc(24px+max(16px,env(safe-area-inset-bottom)))]">
            {/* Progress as a row of ruled cells, like the guess slots: done, current, still to come */}
            <ol aria-hidden className="mb-1 flex gap-1">
                {Array.from({ length: steps }, (_, i) => (
                    <li key={i} className="h-1.5 flex-1 transition-colors"
                        style={{ background: i < step ? "var(--ui-light-3)" : i === step ? "var(--ui-text)" : "var(--ui-light-1)" }} />
                ))}
            </ol>
            <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
                <span className="text-[13px] tabular-nums text-ui-muted">Question {step + 1} of {steps}</span>
                <button type="button" onClick={() => { setReading(!reading); window.scrollTo({ top: 0 }); }}
                        className="-mr-2 flex min-h-11 items-center gap-2 rounded-lg px-2 text-[13px] text-ui-muted hover:text-ui-text">
                    {reading
                        ? <><XIcon className="size-4" />Close Passage</>
                        : <><BookOpenIcon className="size-4" />Open Passage</>}
                </button>
            </div>

            <AnimatePresence mode="wait" initial={false}>
                <motion.section key={reading ? 'passage' : step} {...motionProps} aria-live="polite">
                    {reading ? (
                        <PassageText title={title} />
                    ) : onSummary ? (
                        <SummaryStep title={title} points={points} text={summary} onText={setSummary}
                                     covered={summaryCheck.covered} checking={summaryCheck.checking} failed={summaryCheck.failed} />
                    ) : !onOrdering ? (
                        <>
                            <h2 id={`q-${step}`} className="mb-8 font-condensed text-[24px] font-medium leading-[1.3] text-pretty">
                                {question.content}
                            </h2>
                            <div role="radiogroup" aria-labelledby={`q-${step}`} className="grid gap-3">
                                {optionsOf(question).map((option, i) => {
                                    const checked = answers[step] === option;
                                    return (
                                        <button key={i} type="button" role="radio" aria-checked={checked}
                                                ref={(el) => { optionRefs.current[i] = el; }}
                                                tabIndex={checked || (selectedIndex === -1 && i === 0) ? 0 : -1}
                                                onClick={() => choose(option)}
                                                onKeyDown={(e) => onOptionKey(e, i)}
                                                className="study-option">
                                            <span aria-hidden className="badge">{LETTERS[i]}</span>
                                            <span>{option}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </>
                    ) : (
                        <>
                            <h2 id="ordering-label" className="mb-2 font-condensed text-[24px] font-medium leading-[1.3] text-pretty [@media(max-height:600px)]:text-[20px]">
                                {/* "Click" with a mouse, "Tap" on a touch screen: chosen by CSS, so it renders the same on the server */}
                                <span className="[@media(pointer:fine)]:hidden">Tap</span>
                                <span className="hidden [@media(pointer:fine)]:inline">Click</span> to order these events from {title}
                            </h2>
                            <Ordering pool={pool} order={order} labelledBy="ordering-label" onChange={setOrder} />
                        </>
                    )}
                </motion.section>
            </AnimatePresence>

            <div className="chrome-foot fixed inset-x-0 bottom-0 z-30 pt-3">
                <GroundWindow />
                <div className="mx-auto flex max-w-page items-center gap-3 px-4 pb-[max(16px,env(safe-area-inset-bottom))] sm:px-6">
                    {step > 0 ? (
                        <button type="button" aria-label="Previous question" onClick={() => { setReading(false); setStep(step - 1); }}
                                className="grid size-12 shrink-0 place-items-center rounded-lg bg-ui-raised text-ui-text hover:bg-ui-line">
                            <ArrowLeftIcon className="size-5" />
                        </button>
                    ) : null}
                    {isLast ? (
                        <button type="button" onClick={submit} disabled={!allAnswered || submitting}
                                className="ui-button reader-primary h-12 flex-1 text-[15px] disabled:!bg-ui-raised disabled:!text-ui-faint">
                            {!allAnswered ? 'Answer every question to submit' : submitting ? 'Checking your summary…' : 'Submit'}
                        </button>
                    ) : (
                        <button type="button" onClick={() => { setReading(false); setStep(step + 1); }} disabled={onOrdering ? order.length < events.length : !answers[step]}
                                className="ui-button reader-primary h-12 flex-1 text-[15px] disabled:!bg-ui-raised disabled:!text-ui-faint">
                            Next
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
