# Data Plan

Data is populated by user input and the app's own actions (users, projects, walls, imported plans).

One built-in reference dataset ships in code: the structural block catalog in
`client/src/lib/catalog.ts` (classes A/B with fbk 4,0–18 MPa, class C with
fbk ≥ 3,0 MPa, lines 19/14/9 and their pieces, pillar blocks, J blocks and
pre-molded pieces, and the L/T tie rules). It was transcribed from the
manufacturer catalog sheet image the user sent in the chat on 2026-12-09
(workspace/user/media_library/image/0b/0b33ec40fcd7dc238ee4b84c499203d3fa1c133f6973976b467293f143bf663d.jpg).
The catalog dimensions drive the modulation engine (`client/src/lib/modulation.ts`):
the project picks a line (thickness 19/14/9 cm), and pagination, elevation,
material counts and the PDF report all use that line's pieces.

Each wall also stores the pillar block model the user picks for it
(19 × 19 × 19, 19 × 19 × 29 or 19 × 19 × 39 cm — models named by the user
in the chat on 2026-12-09) and an optional pillar spacing in meters
(one pillar every X m along the wall, for fence walls — also specified by
the user in the same message). Manual pillar points keep being stored per
wall as before.

Pillar separation rule (user message on 2026-12-09): at a pillar point,
only the pillar stands — it is its own column with the width of the
chosen model's length, and the wall is interrupted there: wall blocks
stop before the pillar and the wall continues after it, with no wall
blocks in the pillar's stretch. The modulation engine therefore treats
each pillar point as a blocked zone in every course (zone = point ±
model length/2, clamped to the wall ends), paginates the stretches on
each side separately, and the drawings render a solid violet column in
that zone instead of an overlay on top of wall blocks.

No filler beside the pillar, on either side (user messages on
2026-12-09): no spacer or compensator piece may sit between the
pillar and the wall — not before it and not after it. The pillar
must touch the wall blocks directly on both sides. The wall
modulates normally with whole and half blocks, and the pillar takes
its own place in the pagination. The engine enforces this by
searching, for each pillar, the smallest zone shift (0.5 cm steps,
up to one module either way, both edges moving together so the
column keeps exactly the chosen model's length, never crossing the
neighbouring pillar's stretch or the wall ends) whose full
pagination — every course, both parities — leaves no compensator
touching either side of any pillar zone; the pillar's grout point
is the centre of the final column. Shifting by one course's
leftover alone was not enough, because what closes one course can
open a leftover in the next (even courses start with a half block),
so each candidate position is checked against the whole pagination
before being accepted.

Start pillar and per-pillar manual height (user message on
2026-12-09): a wall can start with a pillar — a manual pillar point
at position 0 (the form has a "Pilar no início da parede (posição
0)" option; position equal to the wall length closes the wall the
same way). At an end point the column occupies the full model
length flush with the wall end. Each manual pillar carries its own
height: wall height (default), or a custom height given in meters
or in courses, stored per point inside the wall's existing pillars
JSON (`alturaModo`/`alturaValor`, defaulted so older rows keep
reading). A custom height may exceed the wall height — the use
case is a 1 m mini wall (veranda) with taller pillars — or stay
below it, in which case the wall paginates over the column. Pillar
block counts are one block per course of each column (custom
columns count their own courses), spacing pillars keep the wall
height, and grout/steel estimates use each pillar point's own
column height. The elevation draws each column at its own height,
with the height labelled above columns taller than the wall.

Spacing pillar manual height (user message on 2026-12-09): the
spacing pillars ("Pilar a cada (m)") also get a manual height
option, in meters or in courses, allowed to exceed the wall
height, exactly like the manual pillars — one height applies to
all spacing pillars of the wall. Stored per wall in two new
columns (`pilar_spacing_altura_modo` /
`pilar_spacing_altura_valor`, migration 0007, defaulted so older
rows keep reading as wall height). The engine feeds that height
into each spacing point's column courses, so block counts,
grout/steel estimates and the elevation (column drawn at its own
height, labelled above the wall when taller) all follow it.

End pillar option (user message on 2026-12-09): beside the
"Pilar no início da parede (posição 0)" checkbox, the wall form
has "Pilar no fim da parede". It adds/removes the ordinary
manual pillar point at position equal to the wall length in cm —
no new storage. That end point uses the existing per-point
manual height (wall height, meters or courses, allowed to
exceed the wall height, like veranda pillars), and the engine
already places the column flush with the wall end.

Start/end pillar is always the first/last element (user message
on 2026-12-09, with a photo showing B34 tie pieces drawn BEFORE
the start pillar column): when a wall has a pillar at its start,
the column is always the first element of the wall, at position
0, with no piece before it — no B34, no spacer, no compensator
between the wall edge and the column — and the wall modulation
starts after the pillar. The same holds at the end: the end
pillar is the last element, with nothing after it. The cause was
the no-compensator zone search shifting the start zone from
[0, 29] to [6, 35] (and the end zone from [971, 1000] to
[961.5, 990.5]), leaving an end stretch that pagination filled
with the corner/end tie piece before (or after) the column. The
engine now never shifts a zone flush with the wall start (x0 = 0
cannot move right) or flush with the wall end (x1 = length
cannot move left). Because the end column can no longer move to
close the last stretch, a fallback phase was added: if shifting
the movable columns still leaves a compensator touching a
pillar, the leftover of the stretch ending at a column is spread
over its last common blocks (the same closure the mid-wall T
already uses, up to half a module) instead of becoming a
compensator against the column. Verified by a 408-combination
sweep (families 39/29, the 3 pillar models, lengths 4–12 m,
spacings none/2/2.5/3 m, start + end pillars): no end zone ever
displaced, no piece before the start column or after the end
column, and no compensator touching any pillar.

First course in 3D in the PDF report (user message on
2026-12-10): each wall's report sheet gains a 3D image of the
modulated first course — the whole course in oblique perspective
plus two enlarged details, the first three blocks at the start
of the wall and the three blocks at the end, in laying order,
with the tie pieces (red; the short T block of the 1st course
stays vertical and shows by its head, marked "X"), the grout
points of the course, and the pillar block (violet) in its own
separate stretch when the wall has one — including a start
pillar as the first element and an end pillar as the last. The
image is drawn by a new SVG component (`FirstCourse3D` in
`client/src/lib/drawings.tsx`) from the same modulation result
(`mod.courses[0]` and `mod.pilarZonas`) the elevation and the
counts already use; no new storage or external source.

Drag and join walls in the 3D view (user messages on
2026-12-10): in the "Construção 3D" tab, the "Mover paredes"
mode lets the user tap a wall and drag it along the ground to
the desired spot, with rotate buttons (−15°/+15°/90°) for the
selected wall's angle. On drop, the wall's new position and
angle are saved into the wall's existing `geom` (the 3D
placement transform is inverted to plan-normalized
coordinates), so the wall stays where it was put. When the
dragged wall's end is dropped onto another wall's end, the two
snap together and form an "União em L": both walls record the
L encounter on the touching ends. When the end lands on the
middle of another wall, they form an "União em T": the dragged
wall records the T encounter on its end and the other wall
gains a mid-wall T encounter at the touch point (validated
like the form: inside the wall, outside openings, not on a
manual pillar point). Dragging a wall away from a previous
contact undoes that pair's union. The view announces the union
as it forms ("Soltar para unir: União em L/T com …", then
"União em L/T registrada: A + B") and lists the project's
current unions under the canvas. Because the unions are stored
in the walls' existing encounter fields (`startConn`/`endConn`
/ `midConns`), they feed the modulation tie rules (B34/B54,
grout points) in the elevation, the counts, the PDF report and
the 3D view itself. No new storage: saving reuses the
`updateWall` action with the wall's full draft.

Scanner tab removed (user message on 2026-12-10): the
"Escanear planta baixa" tab and the "Escanear planta baixa"
button in the Visão geral were removed from the app — the
scanner no longer appears anywhere in the UI, which keeps only
Visão geral, Modulação, Catálogo de blocos and Relatório PDF.
The ScannerTab component and its client imports were deleted
from `client/src/App.tsx`; the plan-related server actions and
the walls' stored geometry were left untouched, so walls saved
earlier keep their plan geometry in the Modulação overlay and
in the report.

3D construction view (user message on 2026-12-10): a button
"Ver construção em 3D" (in Visão geral, in the Modulação tab and
as its own "Construção 3D" tab) opens a three.js view that builds
the whole construction from the project's already-modulated
walls: every course and block with the 2D drawing's colours
(whole = light blue, half = green, L/T/end ties = red, channel =
amber, compensator = orange), the vertical tie blocks crossing
the wall as they really run (along the perpendicular wall),
openings left open by the pagination with glass in the windows
and a door leaf in the doors, red grout cylinders up to the wall
top (or the column top at pillar points), and the violet pillar
column alone in its stretch at its own height. Walls with plan
geometry are placed at their plan position and angle (average
scale of the geomed walls, same approach as the plan drawing);
walls without geometry are lined up in a row. OrbitControls give
rotation, zoom and pan, plus view buttons (general/top/front),
an auto-rotate toggle and per-wall camera focus chips. No new
storage: the scene is rebuilt from `modulateWall` results in the
browser (`client/src/components/Construction3D.tsx`); the
`three` and `@types/three` packages were added with `bun add`.

Spacing points become individual manual points (user message on
2026-12-09, superseding the group behaviour above in the form):
the spacing pillars must also appear in "Pontos manuais de
pilar", so each one can be adjusted individually — its own
position and height — or removed. In the wall form the spacing
is now a generator: "Gerar pontos do espaçamento na lista"
materializes the spacing points (with the spacing's initial
height on each) into the manual points list, marked as
spacing-generated; saving with the spacing still filled does
the same materialization. Opening the edit form of a wall saved
with a spacing also materializes its spacing points into the
list. The form therefore always submits `pilarSpacingM: null`
and the points live in the wall's pillars JSON with per-point
heights. The server columns and the engine's spacing support
remain for walls that still carry a saved spacing and have not
been edited since.
