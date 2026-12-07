import { SOURCES } from "@/content/sources";

/** A numbered pointer to one or more entries in the list of sources. */
export function Ref({ to }: { to: string | string[] }) {
  return (
    <>
      {[to].flat().map((id, i) => {
        const number = SOURCES.findIndex((source) => source.id === id) + 1;
        if (!number) throw new Error(`No source called ${id}`);
        return (
          <a
            key={id}
            className="ref"
            href={`#source-${number}`}
            aria-label={`Source ${number}`}
            style={i ? { marginLeft: "0.4em" } : undefined}
          >
            {number}
          </a>
        );
      })}
    </>
  );
}
