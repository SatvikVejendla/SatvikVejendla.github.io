import { EDUCATION, EXPERIENCE, FAVORITES, PROJECTS, SKILL_CLUSTERS } from "./data";
import { useApp } from "./store";
import { VIEWS } from "./views";

/** Projects in the current filter, in board order. */
export function visible(filter: string) {
  return PROJECTS.map((p, i) => ({ p, i })).filter(({ p }) => filter === "ALL" || p.category === filter);
}

/** Pick the next (or previous) item in the open room, round and round. */
export function cycle(dir: 1 | -1) {
  const s = useApp.getState();
  const next = (i: number | null, n: number) => ((i ?? 0) + dir + n) % n;
  switch (VIEWS[s.view].id) {
    case "work":
      return s.set({ job: next(s.job, EXPERIENCE.length) });
    case "projects": {
      const list = visible(s.filter);
      const k = Math.max(0, list.findIndex((x) => x.i === s.project));
      return s.set({ project: list[next(k, list.length)].i });
    }
    case "skills":
      return s.set({ skill: next(s.skill, SKILL_CLUSTERS.length) });
    case "education":
      return s.set({ school: next(s.school, EDUCATION.length) });
    case "life":
      return s.set({ fav: next(s.fav, FAVORITES.length) });
  }
}
