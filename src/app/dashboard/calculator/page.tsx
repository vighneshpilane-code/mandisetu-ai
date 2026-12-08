import { NetRealizationStudio } from '@/components/calculator/NetRealizationStudio';

export default async function CalculatorPage({
  searchParams,
}: {
  searchParams: Promise<{ commodity?: string }>;
}) {
  const params = await searchParams;
  return <NetRealizationStudio initialCommodity={params.commodity} />;
}
