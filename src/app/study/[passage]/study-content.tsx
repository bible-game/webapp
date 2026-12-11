"use client";

import React, { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import Spinner from "@/app/study/spinner";
import AppHeader from "@/core/component/app-header";
import CannonConfettiCanvas from "@/core/component/confetti";
import { useDivisionAccent } from "@/core/hook/use-division-accent";
import { getStudy, Study } from "@/core/action/study/get-study";
import { ReviewState } from "@/core/model/state/review-state";
import { StateUtil } from "@/core/util/state-util";
import { parseStudyKey } from "@/app/study/study-util";
import Quiz from "@/app/study/[passage]/quiz";
import Results from "@/app/study/[passage]/results";
import GroundWindow from "@/core/component/ground-window";

/**
 * How long a study may take to load before it's taken to be one being written: a stored study comes back in well
 * under a second, while writing one takes 15 to 20
 */
const WRITING_AFTER_MS = 1500;

/**
 * A study: the quiz until it's submitted, then your result
 * @since 10th July 2025
 */
export default function StudyContent(props: { passage: string; state?: Map<string, ReviewState>; info?: any }) {
    const { book, chapter } = parseStudyKey(props.passage);
    const title = book ? `${book.name} ${chapter}` : props.passage.replace(/[a-z](?=\d)|\d(?=[a-z])/gi, "$& ");
    useDivisionAccent(book);

    const [study, setStudy] = useState<Study | undefined>();
    const [failed, setFailed] = useState(false);
    const [review, setReview] = useState<ReviewState | undefined>();
    const [ready, setReady] = useState(false);
    const [confetti, setConfetti] = useState(false);
    const [writing, setWriting] = useState(false);
    const reducedMotion = useReducedMotion();

    // A submitted study (answers saved, here or on the account) opens on its result
    useEffect(() => {
        if (props.state) StateUtil.setAllReviews(props.state as any);
        const saved = StateUtil.getReview(props.passage);
        setReview(saved.answers?.length ? saved : undefined);
        setReady(true);
    }, [props.passage, props.state]);

    useEffect(() => {
        // Only a study no one has opened yet is slow to load, as it's written on the spot: say so once it's clearly that
        const slow = setTimeout(() => setWriting(true), WRITING_AFTER_MS);
        getStudy(props.passage)
            .then((response: Study) => response?.questions?.length ? setStudy(response) : setFailed(true))
            .catch(() => setFailed(true))
            .finally(() => { clearTimeout(slow); setWriting(false); });
        return () => clearTimeout(slow);
    }, [props.passage]);

    useEffect(() => {
        if (!confetti) return;
        const t = setTimeout(() => setConfetti(false), 2000);
        return () => clearTimeout(t);
    }, [confetti]);


    function onSubmit(next: ReviewState) {
        if (next.stars > 0) setConfetti(true);
        setReview(next);
        window.scrollTo({ top: 0 });
    }


    return (
        <div className="study min-h-dvh">
            <CannonConfettiCanvas fire={confetti && !reducedMotion} />
            <div className="reader-header">
                <GroundWindow />
                <div className="app-header">
                    <AppHeader info={props.info}>
                        <span className="reader-title min-w-0 truncate">{title}</span>
                    </AppHeader>
                </div>
            </div>

            <main className="app-page">
                <div>
                    {!ready ? null : review ? (
                        <Results passage={props.passage} review={review} study={study} title={title} />
                    ) : failed ? (
                        <div role="alert" className="flex flex-col items-start gap-3 py-8 text-ui-muted">
                            <p>Unable to load this study.</p>
                            <button type="button" className="ui-button" onClick={() => window.location.reload()}>Try again</button>
                        </div>
                    ) : !study ? (
                        // A short log of what's happening, as a sleeping service shows while it wakes: fetching straight
                        // away, then, once it's clearly a study being written, that, and why
                        <ol role="status" className="study-loading flex flex-col gap-3 pt-14 font-condensed text-[22px] font-medium leading-[1.3]">
                            <li data-done={writing || undefined}>
                                {writing ? <span className="w-[0.8em] shrink-0" /> : <Spinner className="text-[0.8em]" />}
                                Fetching study
                            </li>
                            {writing && (
                                <>
                                    <li><Spinner className="text-[0.8em]" />Generating questions for {title}</li>
                                    <li className="pl-[calc(22px*0.8+12px)] font-sans text-[15px] font-normal text-ui-muted [animation-delay:700ms]">
                                        You’re the first person to do this study
                                    </li>
                                </>
                            )}
                        </ol>
                    ) : (
                        <Quiz passage={props.passage} study={study} title={title} loggedIn={!!props.state}
                              onSubmit={onSubmit} />
                    )}
                </div>
            </main>

        </div>
    );
}
