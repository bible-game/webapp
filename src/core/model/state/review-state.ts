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
}

export type GradingResult = {
    score: number,
    message: string
} | null;
