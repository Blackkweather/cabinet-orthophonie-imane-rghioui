import { Fragment } from "react";

/** Plain text with a line break per line and *starred words* in italics. Everything else is escaped by React. */
export default function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {line.split(/\*([^*]+)\*/).map((part, j) => (j % 2 ? <i key={j}>{part}</i> : part))}
        </Fragment>
      ))}
    </>
  );
}
