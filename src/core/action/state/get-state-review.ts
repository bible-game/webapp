"use server"

import { ReviewState, reviewKey } from "@/core/model/state/review-state";
import { getToken } from "@/core/util/auth-util";

export async function getReviewState(): Promise<Map<string,ReviewState> | undefined> {
    const url = `${process.env.SVC_USER}/state/review`;

    const headers = { authorization: `Bearer ${await getToken()}`};
    const response = await fetch(url, { method: "GET", headers });
    if (!response.ok) return undefined; // e.g. 401 once a password reset has ended the session
    const states: ReviewState[] = await response.json();

    // One attempt per study of a chapter; where the account has two at the same study (from before), the better counts
    const map = new Map<string, ReviewState>();
    for (const state of states) {
        const kept = map.get(reviewKey(state));
        if (!kept || state.stars > kept.stars) map.set(reviewKey(state), state);
    }
    return map;
}