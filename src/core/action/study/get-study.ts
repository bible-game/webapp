"use server"

/** Which of a chapter's studies exist so far, and the most it can have; undefined if that can't be told */
export async function getStudyVersions(passageKey: string): Promise<{ versions: number[], max: number } | undefined> {
    const key = encodeURIComponent(passageKey.replace(/ /g, ""));
    const response = await fetch(`${process.env.SVC_PASSAGE}/study/${key}/versions`, { method: "GET", cache: "no-store" });
    if (!response.ok) return undefined;
    return response.json();
}

/**
 * A study of a chapter: the first, a later one for a player who has done the ones before, or (as version 0) its retired
 * original, for a player looking back at their result
 */
export async function getStudy(passageKey: string, version = 1) {
    const key = encodeURIComponent(passageKey.replace(/ /g, ""));
    const url = `${process.env.SVC_PASSAGE}/study/${key}${version !== 1 ? `?version=${version}` : ''}`;
    const response = await fetch(url, { method: "GET" });

    // too many new studies written lately: the service says when to come back, for the player to see
    if (response.status === 429) return { busy: (await response.json().catch(() => ({})))?.error ?? "Try again in a little while." };
    return response.json();
}

export interface Question {
    content: string;
    optionOne: string;
    optionTwo: string;
    optionThree: string;
    correct: string;
    /** Where in the chapter the answer is found, e.g. "12-14" */
    verses?: string;
}

/** One of a chapter's main events, which the study asks to be put in order */
export interface StudyEvent {
    text: string;
    /** The verse where it happens: the right order is by this */
    verse: number;
}

/** One of the two to four things a good summary of the chapter covers, with a clue towards it */
export interface KeyPoint {
    text: string;
    clue: string;
}

export interface Study {
    passageKey: string;
    questions: Question[];
    /** The chapter's main events, absent from a study that couldn't be given them */
    events?: StudyEvent[];
    /** The key points a summary is checked against, absent from a study that couldn't be given them */
    points?: KeyPoint[];
    /** The model answer: a one-sentence summary (older studies hold a longer one) */
    goldenSummary?: string;
    /** Which of the chapter's studies this is, from 1, or 0 for its retired original from before 1.2.4 */
    version?: number;
}