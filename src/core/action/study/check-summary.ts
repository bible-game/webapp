'use server'

import { limitWords } from '@/app/study/study-util';

/** Which of a study's key points a summary covers, as positions from 0 */
export async function checkSummary(passageKey: string, summary: string, version = 1): Promise<number[]> {
    const key = encodeURIComponent(passageKey.replace(/ /g, ""));
    const text = encodeURIComponent(limitWords(summary).slice(0, 600));
    const response = await fetch(`${process.env.SVC_PASSAGE}/study/summary/${key}?text=${text}${version > 1 ? `&version=${version}` : ''}`, { method: "GET" });
    if (!response.ok) throw new Error(`Summary check failed: ${response.status}`);

    const body = await response.json();
    return Array.isArray(body?.covered) ? body.covered.filter((n: unknown) => Number.isInteger(n)) : [];
}
