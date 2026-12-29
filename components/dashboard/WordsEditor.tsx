"use client";
import { useMemo, useState } from "react";
import type { Wedding } from "@/lib/wedding";
import { WORD_GROUPS, WORD_DEFAULTS, say } from "@/lib/words";
import { Area, Card, Grid, Section, Text } from "./fields";

type Up = (fn: (d: Wedding) => void) => void;

/** Dashboard → Titles & Wording: every title, small line and button that has no field in another tab (lib/words.ts). */
export default function WordsEditor({ c, up }: { c: Wedding; up: Up }) {
  const [q, setQ] = useState("");
  const words = c.words ?? {};
  const groups = useMemo(() => {
    const find = q.trim().toLowerCase();
    return WORD_GROUPS.map((g) => ({
      ...g, words: !find || g.title.toLowerCase().includes(find) ? g.words
        : g.words.filter((x) => `${x.label} ${say(c, x.key)} ${words[x.key] ?? x.def}`.toLowerCase().includes(find)),
    })).filter((g) => g.words.length);
  }, [q, c, words]);
  const set = (key: string, v: string) => up((d) => { d.words = { ...WORD_DEFAULTS, ...d.words, [key]: v }; });

  return (
    <Section id="words" title="Titles & Wording" desc="The titles, small lines and buttons of every section. Empty a line to hide it; an emptied button goes back to its original words.">
      <Card>
        <Text label="Find a wording" value={q} onChange={setQ} placeholder="Type any words you see on the site"
          hint="Put *stars* around the slanted part of a title. {name}, {debutante} and {date} fill themselves in from Name & Date." />
      </Card>
      {groups.map((g) => {
        const changed = g.words.filter((x) => (words[x.key] ?? x.def) !== x.def);
        return (
          <Card key={g.title} title={g.title} aside={changed.length > 0 && (
            <button type="button" className="db-btn db-btn-ghost" onClick={() => window.confirm(`Go back to the original wording of “${g.title}”?`) &&
              up((d) => { d.words = { ...WORD_DEFAULTS, ...d.words, ...Object.fromEntries(changed.map((x) => [x.key, x.def])) }; })}>Original wording</button>
          )}>
            {g.note && <p className="db-hint">{g.note}</p>}
            <Grid>
              {g.words.map((x) => {
                const Field = x.def.length > 60 ? Area : Text;
                return (
                  <Field key={x.key} label={x.label} value={words[x.key] ?? x.def} placeholder={x.must ? x.def : "Hidden"} hint={x.hint} onChange={(v) => set(x.key, v)} />
                );
              })}
            </Grid>
          </Card>
        );
      })}
      {!groups.length && <p className="db-hint">Nothing here says that. Paragraphs and lists are in the tab of their own section.</p>}
    </Section>
  );
}
