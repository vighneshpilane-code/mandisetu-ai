import { GeminiAdvisorStudio } from '@/components/ai/GeminiAdvisorStudio';

export default async function AdvisorPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  return <GeminiAdvisorStudio initialQuery={params.q} />;
}
