export const REPS_PER_ROUND = 20;
export const TOTAL_REPS = REPS_PER_ROUND * 2;
export const STORAGE_KEY = "forty:completed-reps:v1";

export type WorkoutStatus = "ready" | "running" | "paused" | "complete";

export type WorkoutState = {
  completed: number;
  status: WorkoutStatus;
  remainingMs: number;
  endsAt: number | null;
  hydrated: boolean;
  canSave: boolean;
};

export type WorkoutAction =
  | { type: "restore"; completed: number; canSave: boolean }
  | { type: "start"; now: number }
  | { type: "tick"; now: number }
  | { type: "pause"; now: number }
  | { type: "reset" }
  | { type: "storage-unavailable" };

export function repDuration(completed: number) {
  return completed < REPS_PER_ROUND ? 10_000 : 5_000;
}

export function validCompleted(value: unknown): number {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= TOTAL_REPS
    ? value
    : 0;
}

export const initialWorkout: WorkoutState = {
  completed: 0,
  status: "ready",
  remainingMs: repDuration(0),
  endsAt: null,
  hydrated: false,
  canSave: false,
};

function finishRep(state: WorkoutState): WorkoutState {
  const completed = Math.min(state.completed + 1, TOTAL_REPS);

  return {
    ...state,
    completed,
    status: completed === TOTAL_REPS ? "complete" : "ready",
    remainingMs: completed === TOTAL_REPS ? 0 : repDuration(completed),
    endsAt: null,
  };
}

export function workoutReducer(
  state: WorkoutState,
  action: WorkoutAction,
): WorkoutState {
  switch (action.type) {
    case "restore": {
      if (state.hydrated) return state;
      const completed = validCompleted(action.completed);

      return {
        ...state,
        completed,
        status: completed === TOTAL_REPS ? "complete" : "ready",
        remainingMs: completed === TOTAL_REPS ? 0 : repDuration(completed),
        hydrated: true,
        canSave: action.canSave,
      };
    }
    case "start":
      if (!state.hydrated || !["ready", "paused"].includes(state.status)) {
        return state;
      }
      return {
        ...state,
        status: "running",
        endsAt: action.now + state.remainingMs,
      };
    case "tick":
    case "pause": {
      if (state.status !== "running" || state.endsAt === null) return state;
      const remainingMs = Math.max(0, state.endsAt - action.now);
      if (remainingMs === 0) return finishRep(state);

      return {
        ...state,
        remainingMs,
        status: action.type === "pause" ? "paused" : "running",
        endsAt: action.type === "pause" ? null : state.endsAt,
      };
    }
    case "reset":
      return { ...initialWorkout, hydrated: true, canSave: state.canSave };
    case "storage-unavailable":
      return { ...state, canSave: false };
  }
}
