import { App } from "@/components/App";
import {
  CONTACT,
  courseworkFor,
  EDUCATION,
  EXPERIENCE,
  FAVORITES,
  IDENTITY,
  PERSONAL_BLURB,
  PROJECTS,
  SITE,
  SKILL_CLUSTERS,
  STEAM,
} from "@/lib/data";

const url = (label: string) => CONTACT.find((c) => c.label.toLowerCase() === label)?.href;

/** Who the site is about, in the form search engines read. */
const PERSON = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: `${SITE}/`,
  mainEntity: {
    "@type": "Person",
    name: IDENTITY.name,
    url: `${SITE}/`,
    jobTitle: "Software Development Engineer",
    description: `${IDENTITY.roles.join(" and ")}. ${IDENTITY.known}`,
    worksFor: { "@type": "Organization", name: "Amazon Web Services" },
    affiliation: { "@type": "CollegeOrUniversity", name: "University of Illinois Urbana-Champaign" },
    alumniOf: { "@type": "CollegeOrUniversity", name: "Rutgers University" },
    knowsAbout: ["CUDA", "GPU programming", "Machine learning", "LLM evaluation", "Reinforcement learning"],
    sameAs: [url("github"), url("linkedin")].filter(Boolean),
  },
};

const STATUS: Record<(typeof PROJECTS)[number]["status"], string> = {
  COMPLETE: "",
  IN_PROGRESS: " In progress.",
  RESEARCH: " Research.",
  DEPLOYED: " Live.",
  LAUNCHED: " Launched.",
};

/**
 * A plain, server-rendered mirror of every fact on the site.
 * The interactive die is the experience; this is what crawlers and screen
 * readers get, and what survives if WebGL is unavailable.
 */
function StaticMirror() {
  return (
    <div className="sr-only">
      <h1>{IDENTITY.name}</h1>
      <p>
        {IDENTITY.arch}. {IDENTITY.headline}. {IDENTITY.blurb}
      </p>

      <h2>Education</h2>
      <ul>
        {EDUCATION.map((e) => (
          <li key={e.school}>
            {e.degree}, {e.school} ({e.span}). {e.honors.join(", ")}
            <p>
              Coursework:{" "}
              {courseworkFor(e.short)
                .map((c) => c.name)
                .join(", ")}
              .
            </p>
          </li>
        ))}
      </ul>

      <h2>Experience</h2>
      <ul>
        {EXPERIENCE.map((j) => (
          <li key={j.id}>
            <h3>
              {j.role}, {j.org} ({j.start} – {j.end})
            </h3>
            {j.note && <p>{j.note}</p>}
            <ul>
              {j.bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <h2>Projects</h2>
      <ul>
        {PROJECTS.map((p) => (
          <li key={p.id}>
            <h3>{p.name}</h3>
            <p>
              {p.tagline}. {p.date}.{STATUS[p.status]} Tech: {p.tech.join(", ")}.
            </p>
            <ul>
              {p.bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
            {p.links.live && <a href={p.links.live}>{p.links.live}</a>}
            {p.links.github && p.links.github !== "#" && (
              <a href={p.links.github}>{p.links.github}</a>
            )}
            {p.links.docs && <a href={p.links.docs}>{p.links.docs}</a>}
          </li>
        ))}
      </ul>

      <h2>Skills</h2>
      <ul>
        {SKILL_CLUSTERS.map((c) => (
          <li key={c.id}>
            {c.label}: {c.skills.join(", ")}
          </li>
        ))}
      </ul>

      <h2>Beyond engineering</h2>
      {PERSONAL_BLURB.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
      <ul>
        {FAVORITES.map((f) => (
          <li key={f.reg}>
            Favorite {f.label.toLowerCase()}: {f.value} (
            {f.facts.map((x) => [x.value, x.label].filter(Boolean).join(" ")).join(", ")}).
            Runners-up: {f.runners.join(", ")}
          </li>
        ))}
      </ul>
      <a href={STEAM.url}>Steam profile: {STEAM.name}</a>

      <h2>Contact</h2>
      <ul>
        {CONTACT.map((c) => (
          <li key={c.label}>
            <a href={c.href}>
              {c.label}: {c.value}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON).replace(/</g, "\\u003c") }}
      />
      <StaticMirror />
      <App />
    </>
  );
}
