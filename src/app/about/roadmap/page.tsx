import type { Metadata } from "next";

export const metadata: Metadata = { title: "Roadmap" };

type Season = { name: string; current?: boolean; features: string[] };

// The current season is shown at full brightness; the rest are dimmed
const seasons: Season[] = [
    { name: "Autumn 2026", current: true, features: ["General Enhancements", "Threads"] },
    { name: "Winter 2027", features: ["Voices"] },
    { name: "Future", features: ["Mobile App", "Localisation", "Guess Who?"] },
];

export default function Roadmap() {
    return (
        <main className="app-page">
            <div className="w-full">
                <h1 className="text-[24px] font-semibold mb-3">Roadmap</h1>
                <p className="mb-8 text-[15px] text-ui-muted">
                    Have an idea? Tell us on <a href="https://discord.gg/9ws9krq6u8" target="_blank" rel="noopener noreferrer" className="text-ui-text underline underline-offset-2">Discord</a> or
                    email <a href="mailto:hello@bible.game" className="text-ui-text underline underline-offset-2">hello@bible.game</a>.
                </p>

                <div className="space-y-8">
                    {seasons.map(({ name, current, features }) => (
                        <section key={name} aria-current={current ? "true" : undefined} className={current ? "text-ui-text" : "text-ui-faint"}>
                            <h2 className="mb-2 text-lg font-bold">{name}</h2>
                            <ul className="list-disc space-y-1 pl-5 text-[15px] leading-6">
                                {features.map(feature => <li key={feature}>{feature}</li>)}
                            </ul>
                        </section>
                    ))}
                </div>
            </div>
        </main>
    );
}
