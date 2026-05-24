import { redirect } from "next/navigation";

type PageProps = {
  params: Promise<{ tag: string }>;
};

export default async function TagPage({ params }: PageProps) {
  const { tag } = await params;
  redirect(`/browse?tag=${encodeURIComponent(tag)}`);
}
