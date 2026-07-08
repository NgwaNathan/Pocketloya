#!/usr/bin/env python3
"""Generate a StarUML .mdj USE CASE diagram from a compact JSON spec.

Mirrors the class-diagram generator's two-layer approach (model + view, cross
linked by _id/$ref) but emits use-case element types: UMLActor, UMLUseCase,
UMLAssociation, UMLInclude, UMLExtend (+ their *View counterparts).

Spec format (positions are explicit so the layout follows the Agile Modeling
guidelines — primary actors top-left, system actors right):

{
  "name": "PocketLoya", "diagram": "Use Case Diagram",
  "actors":   [{"name": "...", "x": 60, "y": 300, "stereotype": "system"?}],
  "usecases": [{"id": "ask", "name": "...", "x": 360, "y": 180}],
  "associations": [["Actor name", "usecase id"], ...],   # plain line, no arrows
  "includes":     [["base id", "included id"], ...],     # base -> «include» -> included
  "extends":      [["extending id", "base id"], ...]      # extending -> «extend» -> base
}

Usage: python3 generate_usecase_mdj.py spec.json out.mdj
"""
import json
import sys

_counter = [0]


def nid(prefix="id"):
    _counter[0] += 1
    return f"{prefix}-{_counter[0]:04d}"


def ref(_id):
    return {"$ref": _id}


FONT = "Arial;13;0"
FONT_BOLD = "Arial;13;1"


def label_view(parent_id, text=None, visible=True, bold=False,
               left=0, top=0, width=0, halign=None):
    lv = {
        "_type": "LabelView", "_id": nid("label"),
        "_parent": ref(parent_id),
        "font": FONT_BOLD if bold else FONT, "parentStyle": True,
        "left": int(left), "top": int(top), "height": 13,
    }
    if width:
        lv["width"] = int(width)
    if not visible:
        lv["visible"] = False
    if text is not None:
        lv["text"] = text
    if halign is not None:
        lv["horizontalAlignment"] = halign
    return lv


def name_compartment(view_id, model_id, name, x, y, w, stereotype=""):
    nc_id = nid("namecomp")
    has_st = bool(stereotype)
    stereo = label_view(nc_id, text=(f"«{stereotype}»" if has_st else None),
                        visible=has_st, left=x + 5, top=y + 2, width=w - 10,
                        halign=2)
    namelbl = label_view(nc_id, text=name, bold=True,
                         left=x + 5, top=y + (16 if has_st else 6),
                         width=w - 10, halign=2)
    namespace = label_view(nc_id, text="(from Model)", visible=False)
    prop = label_view(nc_id, visible=False, halign=1)
    return {
        "_type": "UMLNameCompartmentView", "_id": nc_id,
        "_parent": ref(view_id), "model": ref(model_id),
        "subViews": [stereo, namelbl, namespace, prop],
        "font": FONT, "parentStyle": True,
        "left": x, "top": y, "width": w, "height": 30,
        "stereotypeLabel": ref(stereo["_id"]),
        "nameLabel": ref(namelbl["_id"]),
        "namespaceLabel": ref(namespace["_id"]),
        "propertyLabel": ref(prop["_id"]),
    }


def node_view(node_type, model_id, name, box, stereotype=""):
    view_id = nid("nodeview")
    x, y, w, h = box["x"], box["y"], box["w"], box["h"]
    name_cv = name_compartment(view_id, model_id, name, x, y, w, stereotype)
    view = {
        "_type": node_type, "_id": view_id, "_parent": None,
        "model": ref(model_id),
        "subViews": [name_cv],
        "font": FONT, "fontColor": "#000000", "fillColor": "#ffffff",
        "lineColor": "#000000",
        "parentStyle": False, "containerChangeable": True,
        "left": x, "top": y, "width": w, "height": h,
        "nameCompartment": ref(name_cv["_id"]),
    }
    return view


def edge_label(host_id, model_id, edge_position, text=None, visible=True,
               left=0, top=0):
    el = {
        "_type": "EdgeLabelView", "_id": nid("edgelabel"),
        "_parent": ref(host_id), "model": ref(model_id),
        "font": FONT, "parentStyle": False,
        "left": int(left), "top": int(top), "height": 13,
        "alpha": 1.5708, "distance": 20,
        "hostEdge": ref(host_id), "edgePosition": edge_position,
    }
    if not visible:
        el["visible"] = False
    if text:
        el["text"] = text
        el["width"] = max(10, len(text) * 8)
    return el


def qualifier_compartment(host_id, model_id):
    return {
        "_type": "UMLQualifierCompartmentView", "_id": nid("qualcomp"),
        "_parent": ref(host_id), "model": ref(model_id),
        "visible": False, "font": FONT, "parentStyle": True,
        "left": 0, "top": 0, "width": 10, "height": 10,
    }


def center(box):
    return (box["x"] + box["w"] / 2, box["y"] + box["h"] / 2)


def edge_point(box, toward):
    cx, cy = center(box)
    dx, dy = toward[0] - cx, toward[1] - cy
    if dx == 0 and dy == 0:
        return cx, cy
    hw, hh = box["w"] / 2, box["h"] / 2
    if abs(dx) * hh >= abs(dy) * hw:
        sx = hw if dx > 0 else -hw
        sy = dy * (sx / dx)
    else:
        sy = hh if dy > 0 else -hh
        sx = dx * (sy / dy)
    return cx + sx, cy + sy


def edge_points(box_a, box_b):
    p1 = edge_point(box_a, center(box_b))
    p2 = edge_point(box_b, center(box_a))
    return (f"{int(p1[0])}:{int(p1[1])};{int(p2[0])}:{int(p2[1])}",
            ((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2))


def build(spec):
    proj = {"_type": "Project", "_id": nid("project"),
            "name": spec.get("name", "Untitled"), "ownedElements": []}
    model = {"_type": "UMLModel", "_id": nid("model"),
             "_parent": ref(proj["_id"]), "name": "Model", "ownedElements": []}
    proj["ownedElements"].append(model)
    diagram = {"_type": "UMLUseCaseDiagram", "_id": nid("diagram"),
               "_parent": ref(model["_id"]),
               "name": spec.get("diagram", "Use Case Diagram"),
               "defaultDiagram": True, "ownedViews": []}
    model["ownedElements"].append(diagram)

    actors = {}   # name -> {model, box, view_id}
    cases = {}    # id   -> {model, box, view_id}

    # --- model + node views: actors ---
    for a in spec.get("actors", []):
        mid = nid("actor")
        elem = {"_type": "UMLActor", "_id": mid, "_parent": ref(model["_id"]),
                "name": a["name"], "ownedElements": []}
        model["ownedElements"].append(elem)
        box = {"x": a["x"], "y": a["y"], "w": 100, "h": 80}
        v = node_view("UMLActorView", mid, a["name"], box, a.get("stereotype", ""))
        v["_parent"] = ref(diagram["_id"])
        diagram["ownedViews"].append(v)
        actors[a["name"]] = {"model": elem, "box": box, "view_id": v["_id"]}

    # --- model + node views: use cases ---
    for u in spec.get("usecases", []):
        mid = nid("uc")
        elem = {"_type": "UMLUseCase", "_id": mid, "_parent": ref(model["_id"]),
                "name": u["name"], "ownedElements": []}
        model["ownedElements"].append(elem)
        box = {"x": u["x"], "y": u["y"], "w": 165, "h": 55}
        v = node_view("UMLUseCaseView", mid, u["name"], box)
        v["_parent"] = ref(diagram["_id"])
        diagram["ownedViews"].append(v)
        cases[u["id"]] = {"model": elem, "box": box, "view_id": v["_id"]}

    warnings = []

    # --- associations (actor -- use case): plain line, no arrowheads ---
    for actor_name, uc_id in spec.get("associations", []):
        if actor_name not in actors or uc_id not in cases:
            warnings.append(f"skip association {actor_name!r}->{uc_id!r}")
            continue
        a, c = actors[actor_name], cases[uc_id]
        points, mid = edge_points(a["box"], c["box"])
        assoc_id = nid("assoc")
        end1 = {"_type": "UMLAssociationEnd", "_id": nid("end"),
                "_parent": ref(assoc_id), "reference": ref(a["model"]["_id"])}
        end2 = {"_type": "UMLAssociationEnd", "_id": nid("end"),
                "_parent": ref(assoc_id), "reference": ref(c["model"]["_id"])}
        assoc = {"_type": "UMLAssociation", "_id": assoc_id,
                 "_parent": ref(a["model"]["_id"]), "end1": end1, "end2": end2}
        a["model"]["ownedElements"].append(assoc)

        host = nid("assocview")
        subs = [
            edge_label(host, assoc_id, 1, visible=False),                 # name
            edge_label(host, assoc_id, 1, visible=False),                 # stereotype
            edge_label(host, assoc_id, 1, visible=False),                 # property
            edge_label(host, end1["_id"], 0, visible=False),             # tail role
            edge_label(host, end1["_id"], 0, visible=False),             # tail prop
            edge_label(host, end1["_id"], 0, visible=False),             # tail mult
            edge_label(host, end2["_id"], 2, visible=False),             # head role
            edge_label(host, end2["_id"], 2, visible=False),             # head prop
            edge_label(host, end2["_id"], 2, visible=False),             # head mult
            qualifier_compartment(host, end1["_id"]),
            qualifier_compartment(host, end2["_id"]),
        ]
        view = {
            "_type": "UMLAssociationView", "_id": host,
            "_parent": ref(diagram["_id"]), "model": ref(assoc_id),
            "subViews": subs, "font": FONT, "parentStyle": False,
            "lineColor": "#000000",
            "head": ref(c["view_id"]), "tail": ref(a["view_id"]),
            "lineStyle": 1, "points": points, "showVisibility": True,
            "showEndOrder": "hide",
            "nameLabel": ref(subs[0]["_id"]),
            "stereotypeLabel": ref(subs[1]["_id"]),
            "propertyLabel": ref(subs[2]["_id"]),
            "tailRoleNameLabel": ref(subs[3]["_id"]),
            "tailPropertyLabel": ref(subs[4]["_id"]),
            "tailMultiplicityLabel": ref(subs[5]["_id"]),
            "headRoleNameLabel": ref(subs[6]["_id"]),
            "headPropertyLabel": ref(subs[7]["_id"]),
            "headMultiplicityLabel": ref(subs[8]["_id"]),
            "tailQualifiersCompartment": ref(subs[9]["_id"]),
            "headQualifiersCompartment": ref(subs[10]["_id"]),
        }
        diagram["ownedViews"].append(view)

    # --- include / extend (dashed dependency-style, source -> target) ---
    def directed(kind, view_type, src_id, tgt_id):
        if src_id not in cases or tgt_id not in cases:
            warnings.append(f"skip {kind} {src_id!r}->{tgt_id!r}")
            return
        s, t = cases[src_id], cases[tgt_id]
        points, mid = edge_points(s["box"], t["box"])
        rid = nid(kind)
        rel = {"_type": kind, "_id": rid, "_parent": ref(s["model"]["_id"]),
               "source": ref(s["model"]["_id"]), "target": ref(t["model"]["_id"])}
        s["model"]["ownedElements"].append(rel)
        host = nid("reledge")
        subs = [edge_label(host, rid, 1, visible=False),
                edge_label(host, rid, 1, visible=False),
                edge_label(host, rid, 1, visible=False)]
        view = {"_type": view_type, "_id": host,
                "_parent": ref(diagram["_id"]), "model": ref(rid),
                "subViews": subs, "font": FONT, "parentStyle": False,
                "lineColor": "#000000",
                "head": ref(t["view_id"]), "tail": ref(s["view_id"]),
                "lineStyle": 1, "points": points,
                "nameLabel": ref(subs[0]["_id"]),
                "stereotypeLabel": ref(subs[1]["_id"]),
                "propertyLabel": ref(subs[2]["_id"])}
        diagram["ownedViews"].append(view)

    for base, included in spec.get("includes", []):
        directed("UMLInclude", "UMLIncludeView", base, included)
    for extending, base in spec.get("extends", []):
        directed("UMLExtend", "UMLExtendView", extending, base)

    return proj, warnings


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 1
    spec = json.loads(open(argv[1], encoding="utf-8").read())
    proj, warnings = build(spec)
    out = argv[2] if len(argv) > 2 else argv[1].rsplit(".", 1)[0] + ".mdj"
    json.dump(proj, open(out, "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    print(f"Wrote {out}")
    print(f"  actors={len(spec.get('actors', []))} "
          f"usecases={len(spec.get('usecases', []))} "
          f"assoc={len(spec.get('associations', []))} "
          f"include={len(spec.get('includes', []))} "
          f"extend={len(spec.get('extends', []))}")
    for w in warnings:
        print("  WARNING:", w, file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
