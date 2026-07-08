#!/usr/bin/env python3
"""Generate a simple flow diagram as a draw.io (.drawio) file from a JSON spec.

Node types: start / end (terminator), process (rectangle), decision (diamond),
store (cylinder, e.g. a database). Each node carries an explicit x,y so the
layout is fully controlled. Edges connect nodes and may carry a label
(e.g. Yes / No on a decision).

Spec:
{
  "title": "Document Ingestion",
  "nodes": [
    {"id": "n1", "type": "start",   "text": "Raw legal document", "x": 300, "y": 40},
    {"id": "n2", "type": "process", "text": "Clean text",          "x": 300, "y": 140},
    {"id": "db", "type": "store",   "text": "Qdrant",              "x": 300, "y": 600}
  ],
  "edges": [ {"from": "n1", "to": "n2"}, {"from": "n2", "to": "db", "label": "No"} ]
}
Usage: python3 generate_flowchart_drawio.py spec.json out.drawio
"""
import json
import sys
import xml.sax.saxutils as sx

STYLES = {
    "start":    "rounded=1;arcSize=50;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;fontSize=13;",
    "end":      "rounded=1;arcSize=50;whiteSpace=wrap;html=1;fillColor=#d5e8d4;strokeColor=#82b366;fontSize=13;",
    "process":  "rounded=1;whiteSpace=wrap;html=1;fillColor=#dae8fc;strokeColor=#6c8ebf;fontSize=13;",
    "decision": "rhombus;whiteSpace=wrap;html=1;fillColor=#ffe6cc;strokeColor=#d79b00;fontSize=12;",
    "store":    "shape=cylinder3;whiteSpace=wrap;html=1;fillColor=#f8cecc;strokeColor=#b85450;fontSize=13;boundedLbl=1;",
    "external": "rounded=1;whiteSpace=wrap;html=1;fillColor=#e1d5e7;strokeColor=#9673a6;fontSize=12;",
    "layer":    "rounded=0;whiteSpace=wrap;html=1;fillColor=#f5f5f5;strokeColor=#b3b3b3;verticalAlign=top;align=left;spacingLeft=10;spacingTop=6;fontStyle=1;fontSize=14;fontColor=#333333;",
}
SIZE = {
    "start": (200, 50), "end": (200, 50), "process": (220, 64),
    "decision": (200, 100), "store": (170, 80),
    "external": (160, 70), "layer": (920, 120),
}
EDGE = "endArrow=classic;html=1;rounded=0;strokeColor=#000000;fontSize=12;fontColor=#000000;"


def esc(s):
    return sx.quoteattr(s)[1:-1]


def build(spec):
    cells = []
    n = [1]

    def cid():
        n[0] += 1
        return f"c{n[0]}"

    ids = {}
    for node in spec["nodes"]:
        style = STYLES.get(node["type"], STYLES["process"])
        w, h = node.get("w"), node.get("h")
        if not w or not h:
            w, h = SIZE.get(node["type"], (220, 64))
        c = cid()
        ids[node["id"]] = c
        cells.append(
            f'<mxCell id="{c}" value="{esc(node["text"])}" style="{style}" vertex="1" parent="1">'
            f'<mxGeometry x="{int(node["x"])}" y="{int(node["y"])}" width="{int(w)}" '
            f'height="{int(h)}" as="geometry"/></mxCell>')

    for e in spec.get("edges", []):
        if e["from"] not in ids or e["to"] not in ids:
            continue
        c = cid()
        cells.append(
            f'<mxCell id="{c}" value="{esc(e.get("label", ""))}" style="{EDGE}" '
            f'edge="1" parent="1" source="{ids[e["from"]]}" target="{ids[e["to"]]}">'
            f'<mxGeometry relative="1" as="geometry"/></mxCell>')

    body = "\n        ".join(cells)
    title = spec.get("title", "Flow Diagram")
    return f'''<mxfile host="app.diagrams.net">
  <diagram id="flow" name="{esc(title)}">
    <mxGraphModel dx="900" dy="700" grid="1" gridSize="10" guides="1" tooltips="1"
        connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="850"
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
    print(f"Wrote {out}  (nodes={len(spec['nodes'])} edges={len(spec.get('edges', []))})")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
