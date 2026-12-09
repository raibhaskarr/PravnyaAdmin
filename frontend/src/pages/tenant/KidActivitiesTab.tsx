import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../api/client";
import type { Goal } from "../../api/types";
import { RealActivitiesView } from "./realActivities";
import { LoadError } from "../../components/LoadError";

export function KidActivitiesTab({ kidId, kidLabel }: { kidId: string; kidLabel: string }) {
  const { token } = useAuth();
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [error, setError] = useState(false);

  function load() {
    setGoals(null);
    setError(false);
    api.listGoals(token!, kidId).then(setGoals).catch(() => setError(true));
  }

  useEffect(load, [token, kidId]);

  if (error) return <LoadError message="We couldn't load activities for this kid." onRetry={load} />;
  if (!goals) return <p className="empty-state">Loading...</p>;
  return <RealActivitiesView kidLabel={kidLabel} goals={goals} />;
}
