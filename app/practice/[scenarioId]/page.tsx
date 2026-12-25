import { notFound } from "next/navigation";
import { PracticeRoomClient } from "@/components/practice/PracticeRoomClient";
import { isScenarioId, SCENARIOS } from "@/lib/scenarios";

export default async function PracticePage({
  params,
}: {
  params: Promise<{ scenarioId: string }>;
}) {
  const { scenarioId } = await params;
  if (!isScenarioId(scenarioId)) {
    notFound();
  }
  return <PracticeRoomClient scenario={SCENARIOS[scenarioId]} />;
}
