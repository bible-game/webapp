"use client";

import React, { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import Spinner from "@/app/study/spinner";
import AppHeader from "@/core/component/app-header";
import CannonConfettiCanvas from "@/core/component/confetti";
import { useDivisionAccent } from "@/core/hook/use-division-accent";
import { getStudy, getStudyVersions, Study } from "@/core/action/study/get-study";
import { byStudy, ReviewState, studyOf } from "@/core/model/state/review-state";
import { StateUtil } from "@/core/util/state-util";
import { nextStudy, ORIGINAL, parseStudyKey } from "@/app/study/study-util";
import Quiz from "@/app/study/[passage]/quiz";
import Results from "@/app/study/[passage]/results";
import GroundWindow from "@/core/component/ground-window";

/**
 * How long a study may take to load before it's taken to be one being written: a stored study comes back in well
 * under a second, while writing one takes 15 to 20
 */
const WRITING_AFTER_MS = 1500;

/**
 * One of a chapter's studies: the quiz until it's done, then your result. Asked for by number (from the chapter's list
 * of studies), or else the next you haven't done, which is written on the spot once you've done every one so far
 * @since 10th July 2025
 */
export default function StudyContent(props: { passage: string; study?: number; state?: Map<string, ReviewState>; info?: any }) {
    const { book, chapter } = parseStudyKey(props.passage);
    const title = book ? `${book.name} ${chapter}` : props.passage.replace(/[a-z](?=\d)|\d(?=[a-z])/gi, "$& ");
    useDivisionAccent(book);

    const [attempts, setAttempts] = useState<ReviewState[]>([]);
    // The attempt whose result is shown, or the new attempt being taken (its number and the study version it's at)
    const [viewing, setViewing] = useState(0);
    const [taking, setTaking] = useState<{ attempt: number, version: number } | undefined>();
    const [studies, setStudies] = useState<Record<number, Study>>({});
    // Why the study couldn't load: true for no reason worth telling, or the service's message
    const [failed, setFailed] = useState<boolean | string>(false);
    const [ready, setReady] = useState(false);
    const [confetti, setConfetti] = useState(false);
    const [writing, setWriting] = useState(false);
    const reducedMotion = useReducedMotion();

    // A study done (here or on the account) opens on its result, one not done on its quiz; with none asked for, the next
    // not done opens, or where every study the chapter can have is done, the latest result
    useEffect(() => {
        if (props.state) StateUtil.setAllReviews(props.state as any);
        const saved = StateUtil.getAttempts(props.passage);
        const done = byStudy(saved);
        let live = true;

        const open = (version: number | undefined) => {
            if (!live) return;
            setAttempts(saved);
            const review = version !== undefined ? done.get(version) : saved[saved.length - 1];
            setViewing(review ? saved.indexOf(review) : saved.length - 1);
            // a study is taken once, so its attempt is numbered by it
            setTaking(review ? undefined : { attempt: version ?? 1, version: version ?? 1 });
            // so a reload, or coming back, lands on this same study
            if (version !== undefined && version !== props.study) window.history.replaceState(null, "", `?study=${version}`);
            setReady(true);
        };

        // a chapter's original study is retired: it opens only for a player looking back at their result
        if (props.study !== undefined && (props.study !== ORIGINAL || done.has(ORIGINAL))) open(props.study);
        else getStudyVersions(props.passage)
            .catch(() => undefined)
            // not knowing which exist, the next after those done is asked for, and written if need be
            .then((found) => open(nextStudy(found?.versions ?? [...done.keys()], [...done.keys()], found?.max)?.version));
        return () => { live = false; };
    }, [props.passage, props.study, props.state]);

    // The study version on screen: the one being taken, or the one the attempt shown was at
    const version = taking?.version ?? (attempts[viewing] ? studyOf(attempts[viewing]) : 1);
    const study = studies[version];

    useEffect(() => {
        if (!ready || studies[version]) return;
        // Only a study no one has opened yet is slow to load, as it's written on the spot: say so once it's clearly that
        setFailed(false);
        const slow = setTimeout(() => setWriting(true), WRITING_AFTER_MS);
        getStudy(props.passage, version)
            .then((response: Study & { busy?: string }) => response?.questions?.length
                ? setStudies((all) => ({ ...all, [version]: response }))
                : setFailed(response?.busy ?? true))
            .catch(() => setFailed(true))
            .finally(() => { clearTimeout(slow); setWriting(false); });
        return () => clearTimeout(slow);
    }, [props.passage, version, ready, studies]);

    useEffect(() => {
        if (!confetti) return;
        const t = setTimeout(() => setConfetti(false), 2000);
        return () => clearTimeout(t);
    }, [confetti]);


    function onSubmit(next: ReviewState) {
        if (next.stars > 0) setConfetti(true);
        setAttempts([...attempts, next]);
        setViewing(attempts.length);
        setTaking(undefined);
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
                    {!ready ? null : !taking && attempts[viewing] ? (
                        <Results passage={props.passage} review={attempts[viewing]} study={study} title={title} />
                    ) : failed ? (
                        <div role="alert" className="flex flex-col items-start gap-3 py-8 text-ui-muted">
                            <p>{typeof failed === "string" ? failed : "Unable to load this study."}</p>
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
                                    <li><Spinner className="text-[0.8em]" />Generating {version > 1 ? 'fresh ' : ''}questions for {title}</li>
                                    <li className="pl-[calc(22px*0.8+12px)] font-sans text-[15px] font-normal text-ui-muted [animation-delay:700ms]">
                                        {version > 1 ? `You’re the first person to take study ${version}` : 'You’re the first person to do this study'}
                                    </li>
                                </>
                            )}
                        </ol>
                    ) : (
                        <Quiz key={`${taking?.attempt}`} passage={props.passage} study={study} title={title}
                              loggedIn={!!props.state} attempt={taking?.attempt ?? 1} onSubmit={onSubmit} />
                    )}
                </div>
            </main>

        </div>
    );
}
