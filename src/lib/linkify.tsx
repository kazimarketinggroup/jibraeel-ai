import { Fragment, type ReactNode } from "react";

const URL_RE = /(https?:\/\/[^\s]+)/g;

/**
 * Turn bare URLs in a chat message into clickable links (new tab, safe rel).
 * Everything else stays plain text.
 */
export function linkify(text: string): ReactNode {
  const parts = text.split(URL_RE);
  return parts.map((part, i) => {
    if (URL_RE.test(part)) {
      // Reset lastIndex since URL_RE is global and reused.
      URL_RE.lastIndex = 0;
      return (
        <a
          key={i}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:opacity-80"
        >
          {part}
        </a>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}
