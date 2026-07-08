#!/usr/bin/env python3
"""Generate a StarUML .mdj SEQUENCE diagram from a compact JSON spec.

Model layer:  Project > UMLModel > UMLCollaboration > UMLInteraction
              with participants (UMLLifeline) and messages (UMLMessage).
View  layer:  UMLSequenceDiagram with UMLSeqLifelineView (one per lifeline) and
              UMLSeqMessageView (one per message, ordered top->bottom).

Views are kept minimal (geometry + model link); StarUML draws the lifeline
heads/stems, message arrows (per messageSort) and labels from the model on open.

Spec:
{
  "name": "PocketLoya", "diagram": "Billing Flow",
  "lifelines": [ {"id": "user", "name": "User"}, ... ],   # left-to-right order
  "messages":  [ {"from": "user", "to": "backend", "name": "ask()",
                  "sort": "synchCall"} ]                   # synchCall|reply|createMessage|deleteMessage|asynchCall
}
Usage: python3 generate_sequence_mdj.py spec.json out.mdj
"""
import json
import sys

_c = [0]


def nid(p="id"):
    _c[0] += 1
    return f"{p}-{_c[0]:04d}"


def ref(i):
    return {"$ref": i}


COL_W = 200          # horizontal gap between lifelines
HEAD_W, HEAD_H = 120, 40
TOP = 40
MSG_TOP = 130        # y of the first message
MSG_GAP = 45         # vertical gap between messages


def build(spec):
    lifelines = spec["lifelines"]
    messages = spec.get("messages", [])

    proj = {"_type": "Project", "_id": nid("project"),
            "name": spec.get("name", "Untitled"), "ownedElements": []}
    model = {"_type": "UMLModel", "_id": nid("model"), "_parent": ref(proj["_id"]),
             "name": "Model", "ownedElements": []}
    proj["ownedElements"].append(model)
    collab = {"_type": "UMLCollaboration", "_id": nid("collab"),
              "_parent": ref(model["_id"]),
              "name": spec.get("name", "PocketLoya"), "ownedElements": []}
    model["ownedElements"].append(collab)
    inter = {"_type": "UMLInteraction", "_id": nid("interaction"),
             "_parent": ref(collab["_id"]),
             "name": spec.get("diagram", "Sequence"),
             "participants": [], "messages": [], "ownedElements": []}
    collab["ownedElements"].append(inter)
    diagram = {"_type": "UMLSequenceDiagram", "_id": nid("diagram"),
               "_parent": ref(inter["_id"]),
               "name": spec.get("diagram", "Sequence"),
               "defaultDiagram": True, "ownedViews": []}
    inter["ownedElements"].append(diagram)

    total_h = MSG_TOP + max(1, len(messages)) * MSG_GAP + 40

    reg = {}
    for i, ll in enumerate(lifelines):
        lid = nid("lifeline")
        elem = {"_type": "UMLLifeline", "_id": lid, "_parent": ref(inter["_id"]),
                "name": ll["name"]}
        inter["participants"].append(elem)
        x = 60 + i * COL_W
        view = {"_type": "UMLSeqLifelineView", "_id": nid("llview"),
                "_parent": ref(diagram["_id"]), "model": ref(lid),
                "fontColor": "#000000", "fillColor": "#ffffff", "lineColor": "#000000",
                "left": x, "top": TOP, "width": HEAD_W, "height": total_h}
        diagram["ownedViews"].append(view)
        reg[ll["id"]] = {"model_id": lid, "view_id": view["_id"],
                         "cx": x + HEAD_W / 2}

    for idx, m in enumerate(messages):
        s, t = m["from"], m["to"]
        if s not in reg or t not in reg:
            continue
        si, ti = reg[s], reg[t]
        mid = nid("message")
        elem = {"_type": "UMLMessage", "_id": mid, "_parent": ref(inter["_id"]),
                "name": m.get("name", ""),
                "messageSort": m.get("sort", "synchCall"),
                "source": ref(si["model_id"]), "target": ref(ti["model_id"])}
        inter["messages"].append(elem)

        y = MSG_TOP + idx * MSG_GAP
        if s == t:                                  # self message — small loop
            x = si["cx"]
            points = f"{int(x)}:{y};{int(x+50)}:{y};{int(x+50)}:{y+18};{int(x)}:{y+18}"
        else:
            points = f"{int(si['cx'])}:{y};{int(ti['cx'])}:{y}"
        view = {"_type": "UMLSeqMessageView", "_id": nid("msgview"),
                "_parent": ref(diagram["_id"]), "model": ref(mid),
                "lineColor": "#000000",
                "tail": ref(si["view_id"]), "head": ref(ti["view_id"]),
                "points": points}
        diagram["ownedViews"].append(view)

    return proj


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 1
    spec = json.loads(open(argv[1], encoding="utf-8").read())
    proj = build(spec)
    out = argv[2] if len(argv) > 2 else argv[1].rsplit(".", 1)[0] + ".mdj"
    json.dump(proj, open(out, "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    print(f"Wrote {out}")
    print(f"  lifelines={len(spec['lifelines'])} messages={len(spec.get('messages', []))}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
