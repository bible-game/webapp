"use server"

export async function getStudy(passageKey: string) {
    const key = encodeURIComponent(passageKey.replace(/ /g, ""));
    const url = `${process.env.SVC_PASSAGE}/study/${key}`;
    const response = await fetch(url, { method: "GET" });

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
}