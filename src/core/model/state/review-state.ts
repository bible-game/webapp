/**
 * Review State Model
 * @since 17th July 2025
 */
export type ReviewState = {
    passageKey: string
    date: string
    stars: number
    answers: string[]
    /** The chapter’s events, in the order the player put them; missing or empty for a study taken before event ordering */
    ordering?: string[]
    /** The player's summary of the chapter */
    summary?: string
    /** Which of the study's key points the summary covered, as positions from 0 */
    pointsCovered?: number[]
    /** Legacy: how a summary was scored before key points */
    gradingResult?: GradingResult
    /** Which of the player's attempts at this chapter's study this is, from 1; absent before retakes, meaning 1 */
    attempt?: number
    /**
     * Which of the chapter's studies (from 1) the attempt was at; absent from a review before 1.2.4, meaning the
     * chapter's original study, now retired as version 0
     */
    version?: number
}

/** Which of a chapter's studies a review is of: one with no study number is from before 1.2.4, at the original (0) */
export function studyOf(review: { version?: number }): number {
    return review.version ?? 0;
}

/**
 * Where an attempt is kept: one per study of a chapter, so the same study done on two devices is one attempt, not two.
 * A chapter's original study is kept under the chapter's key, as reviews always were, and each study since under the
 * key and its number
 */
export function reviewKey(review: { passageKey: string, version?: number }): string {
    return studyOf(review) > 0 ? `${review.passageKey}#${studyOf(review)}` : review.passageKey;
}

/**
 * A chapter's attempts, one per study done, by study version: a study done more than once (only possible before
 * studies were listed) keeps its best attempt, the earliest of equals
 */
export function byStudy(attempts: ReviewState[]): Map<number, ReviewState> {
    const studies = new Map<number, ReviewState>();
    for (const a of attempts) {
        const best = studies.get(studyOf(a));
        if (!best || a.stars > best.stars) studies.set(studyOf(a), a);
    }
    return new Map([...studies.entries()].sort((a, b) => a[0] - b[0]));
}

/** A chapter's stars: each study's, added up */
export function chapterStars(attempts: ReviewState[]): number {
    return [...byStudy(attempts).values()].reduce((sum, r) => sum + r.stars, 0);
}

export type GradingResult = {
    score: number,
    message: string
} | null;
