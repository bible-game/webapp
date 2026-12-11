"use server"

import React from "react";
import isLoggedIn from "@/core/util/auth-util";
import { ReviewState } from "@/core/model/state/review-state";
import { getReviewState } from "@/core/action/state/get-state-review";
import StudyContent from "@/app/study/[passage]/study-content";
import getUserInfo, {UserInfo} from "@/core/action/user/get-user-info";

/**
 * Study Page
 * @since 10th July 2025
 */
export default async function Study({ params, searchParams }: { params: Promise<{ passage: string }>; searchParams: Promise<{ study?: string }> }) {
    const { passage } = await params;
    // which of the chapter's studies is asked for: its number, from 1, or 0 for the chapter's original; anything else
    // asks for none in particular
    const asked = (await searchParams).study;
    const study = asked !== undefined && /^\d+$/.test(asked) ? Number(asked) : undefined;

    let info: UserInfo | undefined;
    let state: Map<string,ReviewState> | undefined;
    if (await isLoggedIn()) {
        info = await getUserInfo();
        state = await getReviewState();
    }

    return <StudyContent passage={passage} study={study} state={state} info={info}/>;
}
