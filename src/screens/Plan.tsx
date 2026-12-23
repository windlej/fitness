import { Overview } from './plan/Overview';
import { SessionPage } from './plan/SessionPage';
import './plan.css';

export function PlanScreen({ sessionId }: { sessionId?: string }) {
  return sessionId ? <SessionPage key={sessionId} sessionId={sessionId} /> : <Overview />;
}
