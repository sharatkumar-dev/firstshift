import { notFound } from "next/navigation";
import { ScenarioBriefingClient } from "@/components/scenarios/ScenarioBriefingClient";
import { isScenarioId, SCENARIOS } from "@/lib/scenarios";

export default async function ScenarioBriefingPage({
  params,
}: {
  params: Promise<{ scenarioId: string }>;
}) {
  const { scenarioId } = await params;
  if (!isScenarioId(scenarioId)) {
    notFound();
  }
  return <ScenarioBriefingClient scenario={SCENARIOS[scenarioId]} />;
}
