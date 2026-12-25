# From a recommendation to a reviewed design

1. Verify the local [upstream](UPSTREAM.md). Use only synthetic product context. Include role, platform and interaction constraints in each search.
2. Compare at least two directions on task completion, legibility, accessibility and implementation cost. Describe the same task in two ways, such as “wholesale cashier keyboard compact” and “retail checkout touch large controls”. If the results show another kind of product, such as a marketing page for a work tool, say so in the record, keep only the advice that fits and choose the direction yourself.
3. Inspect the suggested type, spacing, palette, navigation and interaction rules. Reject anything that conflicts with accepted business behavior or accessibility. Verify color pairs in context. A design suggestion does not grant permission to redistribute a font or icon.
4. Map chosen values into semantic tokens. Render the component matrix and the highest-risk flow before changing production code. Keep unreviewed recommendations provisional.
5. Record a short entry in the project's DESIGN.md using the [template](../templates/DESIGN.md). Include package version, freshness status, time, query, options, rejected suggestions, rationale, reviewer and affected screens. A new release triggers comparison, never automatic redesign.

For an existing approved design, use search results to identify specific gaps. Preserve approved decisions unless a revision is requested.
