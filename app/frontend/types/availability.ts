export type AvailabilitySummary = {
  total_count: number;
  included_count: number;
  services_selected: boolean;
};

export function availabilityPath(path: string, filtering = false) {
  return filtering ? `${path}?where=everyone` : path;
}
