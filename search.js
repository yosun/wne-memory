export function search(
  worlds,
  lamp,
  { query = "", required = {}, limit = 3, cursor = 0, operation = "visit" },
) {
  const words = query
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w && !["of", "the", "a", "only", "in"].includes(w));
  const evening = words.includes("evening"),
    terms = words.filter((w) => w !== "evening");
  const hits = [];
  for (const w of [
    ...worlds,
    ...(lamp
      ? [
          {
            ...lamp,
            title: lamp.label,
            views: [lamp.view],
            variants: [],
            description: [lamp.placeLabel, ...lamp.tags].join(" "),
          },
        ]
      : []),
  ]) {
    const { title, coord, rev, digest, rights, credit, placements } = w;
    const text = [
      title,
      w.description,
      coord,
      rev,
      w.id,
      ...w.views,
      ...w.variants,
      ...(w.programs || []),
    ]
      .join(" ")
      .toLowerCase();
    if (!terms.every((t) => text.includes(t))) continue;
    const view =
      required.view ??
      w.views.find((v) => terms.includes(v.toLowerCase())) ??
      w.view;
    const variant =
      required.variant ??
      (evening
        ? w.variants.find((v) => /illumination|evening/i.test(v))
        : undefined);
    const fields = {
      coord,
      rev,
      rights,
      engine: w.engine,
      id: w.id,
      location:
        w.placeLabel ??
        (title.includes("San Francisco") ? "San Francisco" : undefined),
    };
    if (
      !Object.entries(required).every(([k, v]) =>
        k === "view"
          ? w.views.includes(v)
          : k === "variant"
            ? w.variants.includes(v)
            : k === "maxPlacements"
              ? placements <= v
              : Object.hasOwn(fields, k) && fields[k] === v,
      )
    )
      continue;
    if (operation === "reuse" && !w.id) continue;
    const url = new URL("https://worldneverends.com/go/" + coord);
    url.searchParams.set("rev", rev);
    if (variant) url.searchParams.set("variant", variant);
    if (view) url.searchParams.set("view", view);
    hits.push({
      title,
      coord,
      rev,
      digest,
      view,
      variant,
      rights,
      credit,
      placements,
      remaining: placements == null ? null : 24000 - placements,
      url: w.sourceUrl ?? url.href,
      action: w.id
        ? "Use component"
        : "Open · copying requires separate authority",
      gaps: evening && !variant ? ["Evening treatment needed"] : [],
      matches: terms,
      head: w.head === rev,
      asset: w.id ? lamp : undefined,
    });
  }
  hits.sort(
    (a, b) =>
      a.gaps.length - b.gaps.length ||
      Number(b.head) - Number(a.head) ||
      a.rev.localeCompare(b.rev),
  );
  const groups = new Map();
  for (const h of hits) {
    const key = h.asset?.id ?? h.coord;
    if (!groups.has(key)) groups.set(key, { ...h, versions: [] });
    else groups.get(key).versions.push(h);
  }
  const end = cursor + Math.min(30, limit);
  return {
    candidates: [...groups.values()].slice(cursor, end),
    nextCursor: end < groups.size ? end : null,
    unmet: groups.size ? [] : [query, required],
    alternative: "Start fresh",
  };
}
