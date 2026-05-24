import ReactMarkdown from "react-markdown";

export function ListingDescription({ markdown }: { markdown: string }) {
  if (!markdown.trim()) {
    return <p className="text-zinc-500">No description provided.</p>;
  }

  return (
    <div className="prose prose-invert prose-zinc max-w-none text-zinc-300">
      <ReactMarkdown>{markdown}</ReactMarkdown>
    </div>
  );
}
