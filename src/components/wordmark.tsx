/**
 * The Catarina wordmark: the name in wide-spaced Tenor Sans capitals, with a small
 * "by Sandane Homes" line between two short rules. Size and colour come from the
 * className (see .wordmark in globals.css).
 */
export function Wordmark({ name = "Catarina", tagline = "by Sandane Homes", className = "" }: { name?: string; tagline?: string; className?: string }) {
  return (
    <span className={`wordmark ${className}`.trim()}>
      <span className="wm-name">{name}</span>
      {tagline ? (
        <span className="wm-by">
          <span>{tagline}</span>
        </span>
      ) : null}
    </span>
  );
}
