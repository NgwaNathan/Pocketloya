#!/usr/bin/env python3
"""Generate a Chen-notation ER diagram as a draw.io (.drawio) file.

Chen symbols (per the ER-model guide):
  entity            -> rectangle
  weak entity       -> double rectangle
  attribute         -> ellipse (oval)
  key attribute     -> underlined oval
  multivalued attr  -> double oval
  derived attr      -> dashed oval
  relationship      -> diamond
  identifying rel.  -> double diamond
  links             -> plain lines (cardinality 1 / N / M labelled near the ends)

Open the output in draw.io (diagrams.net), tidy any overlaps by dragging, and
export to PNG/PDF for the report.

Usage: python3 generate_chen_erd_drawio.py spec.json out.drawio
"""
import json
import sys
import xml.sax.saxutils as sx

GREEN_FILL = "#d5e8d4"
GREEN_STROKE = "#82b366"

ENTITY = f"rounded=0;whiteSpace=wrap;html=1;fillColor={GREEN_FILL};strokeColor={GREEN_STROKE};fontSize=13;fontStyle=1;"
ENTITY_OUTLINE = f"rounded=0;whiteSpace=wrap;html=1;fillColor=none;strokeColor={GREEN_STROKE};"
DIAMOND = f"rhombus;whiteSpace=wrap;html=1;fillColor={GREEN_FILL};strokeColor={GREEN_STROKE};fontSize=12;"
DIAMOND_OUTLINE = f"rhombus;whiteSpace=wrap;html=1;fillColor=none;strokeColor={GREEN_STROKE};"
OVAL = f"ellipse;whiteSpace=wrap;html=1;fillColor={GREEN_FILL};strokeColor={GREEN_STROKE};fontSize=11;"
OVAL_OUTLINE = f"ellipse;whiteSpace=wrap;html=1;fillColor=none;strokeColor={GREEN_STROKE};"
LINE = "endArrow=none;html=1;strokeColor=#000000;fontSize=11;"

EW, EH = 150, 60          # entity box
DW, DH = 130, 70          # relationship diamond
OW, OH = 110, 44          # attribute oval
CELL_W, CELL_H = 520, 440  # grid cell per entity (room for its ovals above)
COLS = 4


class Builder:
    def __init__(self):
        self.cells = []
        self.n = 1

    def nid(self, p="c"):
        self.n += 1
        return f"{p}{self.n}"

    def vertex(self, value, style, x, y, w, h):
        cid = self.nid("v")
        self.cells.append(
            f'<mxCell id="{cid}" value="{sx.quoteattr(value)[1:-1]}" style="{style}" '
            f'vertex="1" parent="1"><mxGeometry x="{int(x)}" y="{int(y)}" '
            f'width="{int(w)}" height="{int(h)}" as="geometry"/></mxCell>')
        return cid

    def edge(self, src, tgt, value=""):
        cid = self.nid("e")
        self.cells.append(
            f'<mxCell id="{cid}" value="{sx.quoteattr(value)[1:-1]}" style="{LINE}" '
            f'edge="1" parent="1" source="{src}" target="{tgt}">'
            f'<mxGeometry relative="1" as="geometry"/></mxCell>')
        return cid

    def entity(self, name, x, y, weak):
        if weak:                                 # double rectangle
            self.vertex("", ENTITY_OUTLINE, x - 5, y - 5, EW + 10, EH + 10)
        cid = self.vertex(name, ENTITY, x, y, EW, EH)
        if weak:                                 # inner outline -> double look
            self.vertex("", ENTITY_OUTLINE, x + 4, y + 4, EW - 8, EH - 8)
        return cid

    def diamond(self, name, x, y, identifying):
        if identifying:
            self.vertex("", DIAMOND_OUTLINE, x - 5, y - 5, DW + 10, DH + 10)
        cid = self.vertex(name, DIAMOND, x, y, DW, DH)
        if identifying:
            self.vertex("", DIAMOND_OUTLINE, x + 5, y + 5, DW - 10, DH - 10)
        return cid

    def attribute(self, attr, x, y):
        name = attr["name"]
        if attr.get("key"):
            value = f"<u>{name}</u>"
            style = OVAL
        elif attr.get("derived"):
            value, style = name, OVAL + "dashed=1;"
        else:
            value, style = name, OVAL
        if attr.get("multi"):                    # double oval
            self.vertex("", OVAL_OUTLINE, x - 4, y - 4, OW + 8, OH + 8)
        return self.vertex(value, style, x, y, OW, OH)


def build(spec):
    b = Builder()
    ents = spec["entities"]
    pos = {}            # entity id -> (entity_cx, entity_cy, cell_x, cell_y)
    ent_cell = {}
    for i, e in enumerate(ents):
        r, c = divmod(i, COLS)
        cx = c * CELL_W + 60
        cy = r * CELL_H + 60
        ex = cx + (CELL_W - EW) / 2 - 60
        ey = cy + CELL_H - EH - 60               # entity sits near the bottom of its cell
        eid = b.entity(e["name"], ex, ey, e.get("weak", False))
        pos[e["id"]] = (eid, ex + EW / 2, ey + EH / 2)
        ent_cell[e["id"]] = (cx, cy, ex, ey)
        # attributes fanned above the entity
        attrs = e.get("attributes", [])
        n = len(attrs)
        span = CELL_W - 80
        for j, a in enumerate(attrs):
            ax = cx + (span / max(1, n)) * j + (span / max(1, n) - OW) / 2 - 40
            ay = cy + 20 + (j % 2) * 56          # stagger two rows to reduce overlap
            aid = b.attribute(a, ax, ay)
            b.edge(aid, eid)

    for rel in spec.get("relationships", []):
        a, c = rel["from"], rel["to"]
        if a not in pos or c not in pos:
            continue
        (aid, acx, acy) = pos[a]
        (cid, ccx, ccy) = pos[c]
        dx = (acx + ccx) / 2 - DW / 2
        dy = (acy + ccy) / 2 - DH / 2
        did = b.diamond(rel.get("name", ""), dx, dy, rel.get("identifying", False))
        b.edge(aid, did, rel.get("fromCard", "1"))
        b.edge(did, cid, rel.get("toCard", "N"))

    body = "\n        ".join(b.cells)
    return f'''<mxfile host="app.diagrams.net">
  <diagram id="erd-chen" name="ER Diagram (Chen)">
    <mxGraphModel dx="1200" dy="800" grid="1" gridSize="10" guides="1" tooltips="1"
        connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1600"
        pageHeight="1100" math="0" shadow="0" background="#ffffff">
      <root>
        <mxCell id="0" />
        <mxCell id="1" parent="0" />
        {body}
      </root>
    </mxGraphModel>
  </diagram>
</mxfile>
'''


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 1
    spec = json.loads(open(argv[1], encoding="utf-8").read())
    out = argv[2] if len(argv) > 2 else argv[1].rsplit(".", 1)[0] + ".drawio"
    open(out, "w", encoding="utf-8").write(build(spec))
    print(f"Wrote {out}")
    print(f"  entities={len(spec['entities'])} "
          f"relationships={len(spec.get('relationships', []))}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
