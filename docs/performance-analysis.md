# Performance analysis (520 activities)

![React Profiler chart](profiler-chart.png)

Data: [profiler-export.json](profiler-export.json) from `<Profiler id="ItineraryBoard">` (development build).
`actualDuration` is the real render time. `baseDuration` is React's estimate for rendering the whole board with no memoization.

| Action | Commits | Avg actual | Avg base (no memo) |
|---|---|---|---|
| Type "museum" in search | 6 | 14.3 ms | 27.7 ms |
| Edit the cost of one card | 5 | 3.4 ms | 149.7 ms |
| Drag one card to another day | 3 | 8.0 ms | 142.0 ms |
| Click the Food tag filter | 1 | 138.1 ms | 115.8 ms |

## Analysis (about 210 words)

The test used 520 seeded activities in 11 columns, about 47 cards each. Editing one card takes 3.4 ms
instead of the 149.7 ms that a full re-render would take. Three things make this work. `ActivityCard` and
`DayColumn` are wrapped in `React.memo`. Every callback they receive is created with `useCallback`, so
the props stay equal. The reducer only makes a new array for the day that changed, so the other ten
columns keep the same `day` object and are skipped. Dragging a card works the same way: only the source
and target columns re-render (8.0 ms against 142.0 ms).

Typing in the search box costs 14.3 ms per key. Every column has to filter again, so memo saves less
here. Two things still help: cards whose props did not change are skipped, and columns with more than
30 cards are virtualized, so only about 7 of 47 cards exist in the DOM.

The bottleneck we found is the tag filter (138.1 ms). Filtering by Food leaves about 12 cards per
column. Each column drops below the 30-card limit and leaves virtual mode, so about 130 cards mount
at once, and memo cannot skip a mount. Possible fixes are a lower threshold or `startTransition` for
the filter update. We kept the brief's 30-card rule.
