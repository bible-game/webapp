/**
 * A small spinner in the text's own colour, so it reads as clearly as the words beside it; hidden from screen readers,
 * as the words say what's happening
 */
export default function Spinner({ className = '' }: { className?: string }) {
    return <span aria-hidden className={`study-spinner ${className}`} />;
}
