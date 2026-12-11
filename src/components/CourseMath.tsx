import { useMemo } from "react";
import { renderToString } from "katex";

export function Equation({ source, display = false }: { source: string; display?: boolean }) {
  const html = useMemo(() => renderToString(source, {
    displayMode: display,
    output: "mathml",
    throwOnError: false,
    trust: false,
  }), [source, display]);
  return <span className={display ? "equation-block" : "equation-inline"} dangerouslySetInnerHTML={{ __html: html }}/>;
}

export function MathText({ children }: { children: string }) {
  const pattern = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^$\n]+?)\$/g;
  const pieces = [];
  let start = 0;
  for (const match of children.matchAll(pattern)) {
    const index = match.index!;
    pieces.push(children.slice(start, index));
    pieces.push(<Equation key={index} source={match[1] ?? match[2] ?? match[3] ?? match[4]} display={!!(match[1] || match[2])}/>);
    start = index + match[0].length;
  }
  pieces.push(children.slice(start));
  return <>{pieces}</>;
}
