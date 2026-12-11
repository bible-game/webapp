import useSWR from "swr";

const fetcher = async (url: string) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Unable to load passage");
    return response.json();
};

type Verse = { verse: number; text: string };

/**
 * The passage being studied, shown in place of the question: set as on Read, verse by verse with its number raised,
 * but plainly (no drop cap, no lit verses). It's fetched once and kept, so it opens at once the next time.
 */
export function PassageText({ title }: { title: string }) {
    const { data, error, isLoading } = useSWR(`${process.env.SVC_BIBLE}/${title}`, fetcher, { revalidateOnFocus: false });
    const verses: Verse[] = data?.verses ?? [];

    if (isLoading) {
        return (
            <div className="reading-skeleton" role="status" aria-label={`Loading ${title}`}>
                {[100, 92, 100, 84, 96, 60].map((w, i) => <span key={i} style={{ width: `${w}%` }} />)}
            </div>
        );
    }
    if (error || !verses.length) return <p role="alert" className="text-ui-muted">Unable to load {title}.</p>;

    return (
        <section aria-label={title}>
            <h2 className="mb-4 font-condensed text-[24px] font-medium leading-[1.3]">{title}</h2>
            <p className="reading-prose study-passage">
                {verses.map((v) => (
                    <span key={v.verse}><sup>{v.verse}</sup>{v.text.trim()}{" "}</span>
                ))}
            </p>
        </section>
    );
}
