import type { TaskFilterMode } from "../types/tasks";

interface TaskFiltersProps {
  activeFilter: TaskFilterMode;
  disabled: boolean;
  onChange: (mode: TaskFilterMode) => void;
}

const filterOptions: Array<{ mode: TaskFilterMode; label: string }> = [
  { mode: "all", label: "All" },
  { mode: "open", label: "Open" },
  { mode: "completed", label: "Completed" },
];

export function TaskFilters({ activeFilter, disabled, onChange }: TaskFiltersProps) {
  return (
    <div className="filter-bar" aria-label="Task filters" role="group">
      {filterOptions.map((option) => (
        <button
          key={option.mode}
          className={`filter-chip${activeFilter === option.mode ? " is-active" : ""}`}
          type="button"
          aria-pressed={activeFilter === option.mode}
          disabled={disabled}
          onClick={() => onChange(option.mode)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}