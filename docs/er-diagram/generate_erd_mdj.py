#!/usr/bin/env python3
"""Generate a StarUML .mdj ENTITY-RELATIONSHIP diagram from a compact JSON spec.

Emits StarUML's native ERD element types (ERDDataModel / ERDEntity / ERDColumn /
ERDRelationship + their *View counterparts), cross-linked by _id/$ref across the
model and view layers — the same two-layer approach as the class generator.

Spec:
{
  "name": "PocketLoya",
  "entities": [
    { "id": "User", "name": "User",
      "columns": [
        { "name": "id", "type": "INTEGER", "pk": true },
        { "name": "country_id", "type": "INTEGER", "fk": true },
        { "name": "phone_number", "type": "VARCHAR" }
      ] }
  ],
  "relationships": [
    { "from": "SupportedCountry", "to": "User", "fromCard": "1", "toCard": "0..*",
      "identifying": false, "name": "has" }
  ]
}

Cardinality strings: "1", "0..1", "0..*", "1..*".
Usage: python3 generate_erd_mdj.py spec.json out.mdj
"""
import json
import math
import sys

_c = [0]


def nid(p="id"):
    _c[0] += 1
    return f"{p}-{_c[0]:04d}"


def ref(i):
    return {"$ref": i}


FONT = "Arial;13;0"
FONT_BOLD = "Arial;13;1"
NAME_H = 25
ROW_H = 16
HGAP = 70
VGAP = 70


def label_view(parent, text=None, visible=True, bold=False, left=0, top=0,
               width=0, halign=None):
    lv = {"_type": "LabelView", "_id": nid("label"), "_parent": ref(parent),
          "font": FONT_BOLD if bold else FONT, "parentStyle": True,
          "left": int(left), "top": int(top), "height": 13}
    if width:
        lv["width"] = int(width)
    if not visible:
        lv["visible"] = False
    if text is not None:
        lv["text"] = text
    if halign is not None:
        lv["horizontalAlignment"] = halign
    return lv


def name_compartment(view_id, model_id, name, x, y, w):
    nc = nid("namecomp")
    st = label_view(nc, visible=False)
    nm = label_view(nc, text=name, bold=True, left=x + 5, top=y + 6, width=w - 10, halign=2)
    ns = label_view(nc, text="(from Model)", visible=False)
    pr = label_view(nc, visible=False, halign=1)
    return {"_type": "UMLNameCompartmentView", "_id": nc, "_parent": ref(view_id),
            "model": ref(model_id), "subViews": [st, nm, ns, pr],
            "font": FONT, "parentStyle": True,
            "left": x, "top": y, "width": w, "height": NAME_H,
            "stereotypeLabel": ref(st["_id"]), "nameLabel": ref(nm["_id"]),
            "namespaceLabel": ref(ns["_id"]), "propertyLabel": ref(pr["_id"])}


def column_text(col):
    flags = []
    if col.get("pk"):
        flags.append("PK")
    if col.get("fk"):
        flags.append("FK")
    pre = ("[" + ",".join(flags) + "] ") if flags else ""
    return f"{pre}{col['name']}: {col.get('type', '')}".rstrip()


def columns_compartment(view_id, model_id, col_models, x, y, w):
    comp = nid("colcomp")
    subs = []
    for i, cm in enumerate(col_models):
        subs.append({"_type": "ERDColumnView", "_id": nid("colview"),
                     "_parent": ref(comp), "model": ref(cm["_id"]),
                     "font": FONT, "parentStyle": True,
                     "left": x + 5, "top": y + 5 + i * ROW_H, "width": w - 10,
                     "height": 13, "text": column_text(cm["_spec"]),
                     "horizontalAlignment": 0})
    h = max(ROW_H, len(col_models) * ROW_H + 6)
    return {"_type": "ERDColumnCompartmentView", "_id": comp, "_parent": ref(view_id),
            "model": ref(model_id), "subViews": subs, "font": FONT,
            "parentStyle": True, "left": x, "top": y, "width": w, "height": h}, h


def edge_label(host, model_id, pos, text=None, visible=True, left=0, top=0, distance=20):
    el = {"_type": "EdgeLabelView", "_id": nid("edgelabel"), "_parent": ref(host),
          "model": ref(model_id), "font": FONT, "parentStyle": False,
          "left": int(left), "top": int(top), "height": 13,
          "alpha": 1.5708, "distance": distance, "hostEdge": ref(host),
          "edgePosition": pos}
    if not visible:
        el["visible"] = False
    if text:
        el["text"] = text
        el["width"] = max(10, len(text) * 8)
    return el


def center(b):
    return (b["x"] + b["w"] / 2, b["y"] + b["h"] / 2)


def edge_point(b, toward):
    cx, cy = center(b)
    dx, dy = toward[0] - cx, toward[1] - cy
    if dx == 0 and dy == 0:
        return cx, cy
    hw, hh = b["w"] / 2, b["h"] / 2
    if abs(dx) * hh >= abs(dy) * hw:
        sx = hw if dx > 0 else -hw
        sy = dy * (sx / dx)
    else:
        sy = hh if dy > 0 else -hh
        sx = dx * (sy / dy)
    return cx + sx, cy + sy


def grid(boxes):
    n = len(boxes)
    if not n:
        return
    cols = max(1, round(math.sqrt(n * 1.6)))
    rows = (n + cols - 1) // cols
    cw = [0] * cols
    rh = [0] * rows
    for i, b in enumerate(boxes):
        r, c = divmod(i, cols)
        cw[c] = max(cw[c], b["w"])
        rh[r] = max(rh[r], b["h"])
    cx, x = [], 60
    for c in range(cols):
        cx.append(x)
        x += cw[c] + HGAP
    ry, y = [], 60
    for r in range(rows):
        ry.append(y)
        y += rh[r] + VGAP
    for i, b in enumerate(boxes):
        r, c = divmod(i, cols)
        b["x"], b["y"] = cx[c], ry[r]


def build(spec):
    proj = {"_type": "Project", "_id": nid("project"),
            "name": spec.get("name", "Untitled"), "ownedElements": []}
    dm = {"_type": "ERDDataModel", "_id": nid("datamodel"),
          "_parent": ref(proj["_id"]), "name": "Data Model", "ownedElements": []}
    proj["ownedElements"].append(dm)
    diagram = {"_type": "ERDDiagram", "_id": nid("diagram"), "_parent": ref(dm["_id"]),
               "name": spec.get("diagram", "ERD"), "defaultDiagram": True,
               "ownedViews": []}
    dm["ownedElements"].append(diagram)

    reg = {}
    boxes = []
    # ---- model layer: entities + columns ----
    for e in spec.get("entities", []):
        eid = nid("entity")
        col_models = []
        for col in e.get("columns", []):
            cm = {"_type": "ERDColumn", "_id": nid("col"), "_parent": ref(eid),
                  "name": col["name"], "type": col.get("type", "")}
            if col.get("pk"):
                cm["primaryKey"] = True
            if col.get("fk"):
                cm["foreignKey"] = True
            if col.get("nullable"):
                cm["nullable"] = True
            cm["_spec"] = col
            col_models.append(cm)
        elem = {"_type": "ERDEntity", "_id": eid, "_parent": ref(dm["_id"]),
                "name": e["name"],
                "columns": [{k: v for k, v in cm.items() if k != "_spec"} for cm in col_models],
                "ownedElements": []}
        dm["ownedElements"].append(elem)
        longest = max([len(e["name"])] + [len(column_text(c["_spec"])) for c in col_models] + [10])
        w = max(150, longest * 7 + 24)
        h = NAME_H + max(ROW_H, len(col_models) * ROW_H + 6)
        box = {"w": w, "h": h}
        reg[e["id"]] = {"model": elem, "cols": col_models, "box": box}
        boxes.append(box)

    grid(boxes)

    # ---- view layer: entity views ----
    # Minimal views: geometry + model link only. StarUML builds the name/column
    # compartments and their labels from the model on open. (Shipping our own
    # labels makes StarUML render a second, offset copy of every label.)
    for eid_key, info in reg.items():
        elem, box = info["model"], info["box"]
        view_id = nid("entityview")
        view = {"_type": "ERDEntityView", "_id": view_id, "_parent": ref(diagram["_id"]),
                "model": ref(elem["_id"]),
                "fontColor": "#000000", "fillColor": "#ffffff", "lineColor": "#000000",
                "left": box["x"], "top": box["y"], "width": box["w"], "height": box["h"]}
        info["view_id"] = view["_id"]
        diagram["ownedViews"].append(view)

    # ---- relationships ----
    warns = []
    for r in spec.get("relationships", []):
        a, b = r.get("from"), r.get("to")
        if a not in reg or b not in reg:
            warns.append(f"skip relationship {a!r}->{b!r}")
            continue
        ai, bi = reg[a], reg[b]
        p1 = edge_point(ai["box"], center(bi["box"]))
        p2 = edge_point(bi["box"], center(ai["box"]))
        points = f"{int(p1[0])}:{int(p1[1])};{int(p2[0])}:{int(p2[1])}"
        rid = nid("erdrel")
        end1 = {"_type": "ERDRelationshipEnd", "_id": nid("relend"), "_parent": ref(rid),
                "reference": ref(ai["model"]["_id"]), "cardinality": r.get("fromCard", "1")}
        end2 = {"_type": "ERDRelationshipEnd", "_id": nid("relend"), "_parent": ref(rid),
                "reference": ref(bi["model"]["_id"]), "cardinality": r.get("toCard", "0..*")}
        rel = {"_type": "ERDRelationship", "_id": rid, "_parent": ref(ai["model"]["_id"]),
               "end1": end1, "end2": end2,
               "identifying": bool(r.get("identifying", False))}
        if r.get("name"):
            rel["name"] = r["name"]
        ai["model"]["ownedElements"].append(rel)

        # Minimal edge view — StarUML draws the cardinality / crow's-foot ends and
        # any labels from the relationship model.
        host = nid("relview")
        view = {"_type": "ERDRelationshipView", "_id": host, "_parent": ref(diagram["_id"]),
                "model": ref(rid), "lineColor": "#000000",
                "head": ref(bi["view_id"]), "tail": ref(ai["view_id"]),
                "lineStyle": 1, "points": points}
        diagram["ownedViews"].append(view)

    return proj, warns


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 1
    spec = json.loads(open(argv[1], encoding="utf-8").read())
    proj, warns = build(spec)
    out = argv[2] if len(argv) > 2 else argv[1].rsplit(".", 1)[0] + ".mdj"
    json.dump(proj, open(out, "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    print(f"Wrote {out}")
    print(f"  entities={len(spec.get('entities', []))} "
          f"relationships={len(spec.get('relationships', []))}")
    for w in warns:
        print("  WARNING:", w, file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
