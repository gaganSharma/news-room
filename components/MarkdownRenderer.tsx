"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export function MarkdownRenderer({
  content,
  className = "",
}: MarkdownRendererProps) {
  return (
    <div className={`article-markdown broadsheet-body ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="broadsheet-headline mt-7 mb-3 text-3xl font-bold text-ink first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="broadsheet-headline mt-6 mb-2.5 border-b border-rule pb-1 text-2xl font-bold text-ink first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="broadsheet-headline mt-5 mb-2 text-xl font-bold text-ink first:mt-0">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="mt-4 mb-1.5 font-sans text-sm font-bold uppercase tracking-wider text-ink">
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className="mb-4 text-lg leading-relaxed text-ink last:mb-0">
              {children}
            </p>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-5 border-l-4 border-accent bg-paper/80 py-2.5 pr-4 pl-4 italic text-ink/90">
              {children}
            </blockquote>
          ),
          ul: ({ children }) => (
            <ul className="my-4 list-disc space-y-1.5 pl-6 text-lg leading-relaxed text-ink">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="my-4 list-decimal space-y-1.5 pl-6 text-lg leading-relaxed text-ink">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="pl-1">{children}</li>,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="font-medium text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
            >
              {children}
            </a>
          ),
          hr: () => <hr className="my-6 border-t border-rule" />,
          code: ({ className: codeClassName, children }) => {
            const isBlock = Boolean(codeClassName?.includes("language-"));
            if (isBlock) {
              return (
                <code className="font-mono text-sm text-ink">{children}</code>
              );
            }
            return (
              <code className="rounded bg-paper-muted px-1.5 py-0.5 font-mono text-[0.88em] text-ink">
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="my-4 overflow-x-auto border border-rule bg-paper p-4 font-mono text-sm leading-relaxed text-ink">
              {children}
            </pre>
          ),
          table: ({ children }) => (
            <div className="my-5 overflow-x-auto">
              <table className="w-full border-collapse border border-rule font-sans text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-paper-muted text-left font-mono text-xs uppercase tracking-wider text-ink">
              {children}
            </thead>
          ),
          th: ({ children }) => (
            <th className="border border-rule px-3 py-2 font-semibold">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border border-rule px-3 py-2 text-ink">{children}</td>
          ),
          img: ({ src, alt }) =>
            typeof src === "string" &&
            (src.startsWith("https://") || src.startsWith("http://")) ? (
              <figure className="my-5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={alt ?? ""}
                  className="max-h-[420px] w-full border border-rule object-cover"
                />
                {alt && (
                  <figcaption className="mt-1.5 font-sans text-xs text-ink-muted">
                    {alt}
                  </figcaption>
                )}
              </figure>
            ) : null,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
