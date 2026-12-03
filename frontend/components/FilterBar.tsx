import { activities, activityOptions, difficulties } from "@/lib/places";
import type { Activity, Difficulty } from "@/lib/types";
import Icon from "./Icon";

export default function FilterBar({
  activity, difficulty, onActivity, onDifficulty,
}: {
  activity?: Activity;
  difficulty?: Difficulty;
  onActivity: (value: string) => void;
  onDifficulty: (value: string) => void;
}) {
  return (
    <div className="filters">
      <div className="activity-filters" role="group" aria-label="Activity">
        <button type="button" className="filter-chip" aria-pressed={!activity} onClick={() => onActivity("")}>
          All activities
        </button>
        {activityOptions.map((option) => (
          <button key={option} type="button" className="filter-chip" aria-pressed={activity === option} onClick={() => onActivity(option)}>
            <Icon name={option} /> {activities[option].label}
          </button>
        ))}
      </div>
      <label className="filter-label">
        <span className="visually-hidden">Difficulty</span>
        <select value={difficulty ?? ""} onChange={(event) => onDifficulty(event.target.value)}>
          <option value="">Any difficulty</option>
          {difficulties.map((option) => (
            <option key={option} value={option}>{option[0].toUpperCase() + option.slice(1)}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
