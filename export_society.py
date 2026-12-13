"""Reconstruct illustrative paired trials using the existing FunRL checkpoints."""
import csv
import json
from pathlib import Path
import sys

import mujoco as mj
import numpy as np
import torch

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from coordination.society import initial, run_round, Policies
from coordination.step import body, OUT, SEEDS
from coordination.utils import digest, load_json


def rows(path):
    with path.open(encoding="utf-8-sig") as f:
        return [{k: (float(v) if v and k not in ("mode", "edit") else v)
                 for k, v in r.items()} for r in csv.DictReader(f)]


def geometry(w, poses):
    """Project MuJoCo capsule ends, sphere centers and box corners onto x,z."""
    m = w.m
    data = mj.MjData(m)
    frames = []
    for pose in poses:
        data.qpos[:] = pose
        mj.mj_forward(m, data)
        parts = []
        for i in range(1, m.ngeom):
            x, y, z = data.geom_xpos[i]
            rotation = data.geom_xmat[i].reshape(3, 3)[[0, 2], :]
            a, b, c = m.geom_size[i]
            center = np.array([x, z])
            if m.geom_type[i] == mj.mjtGeom.mjGEOM_BOX:
                points = [center + rotation @ [u*a, 0, v*c]
                          for u, v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
                shape = [0, *np.ravel(points)]
            else:
                offset = rotation[:, 2] * b
                shape = [a, *(center - offset), *(center + offset)]
            parts.append([round(float(n), 5) for n in [y, *shape]])
        frames.append(sorted(parts, key=lambda p: -p[0]))
    return frames


def pick(folder, topic):
    if topic == "union":
        options = [r for r in rows(folder/"walkout.csv")
                   if r["mode"] == "bargain" and 824001 <= r["batch"] <= 824016
                   and r["took"] == 1 and r["ended"] == 1 and r["soloSuccess"] == 0]
        r = max(options, key=lambda v: v["after"] - v["before"])
        return r, ["", "deal", "alone"], [r[k] for k in ("before","after","alone")]
    if topic == "wage":
        options = [r for r in rows(folder/"wage_signal.csv") if r["mode"] == "individual"]
        r = max((v for v in options if v["edit"] == "otherSplit" and v["normal"] and not v["changed"]),
                key=lambda v: v["original"] - v["edited"])
        total = next(v for v in options if v["edit"] == "otherTotal"
                     and all(v[k] == r[k] for k in ("seed", "batch", "round", "trial")))
        return r, ["", "otherTotal", "otherSplit"], [r["original"], total["edited"], r["edited"]]
    options = [r for seed in SEEDS for r in rows(folder/f"s{seed}"/"voluntary"/"trials.csv")]
    r = max((v for v in options if v["edit"] == "ten" and v["round"] == 0 and v["change"] and not v["reverse"]),
            key=lambda v: abs(v["dx"]))
    def ref(edit):
        return next(v["dx"] for v in options if v["edit"] == edit and (edit!="flip" or v["target"]==0) and
                    all(v[k] == r[k] for k in ("seed", "batch", "round", "trial")))
    return r, ["", "ten", "flip"], [ref("normal"), r["dx"], ref("flip")]


@torch.inference_mode()
def replay(m, topic):
    folder = OUT/f"m{m}"
    r, edits, expected = pick(folder, topic)
    seed, batch, t, i = (int(r[k]) for k in ("seed", "batch", "round", "trial"))
    mode = r["mode"]
    target = int(r["target"]) if topic == "union" else 0
    path = folder/f"s{seed}"
    model = path/mode/"last.pt"
    saved = torch.load(model, weights_only=True)
    assert digest(model) == load_json(model.with_name("done.json"))["source"]
    assert saved["config"]["source"] == digest(path/"drive"/"last.pt")
    drive = torch.load(path/"drive"/"last.pt", weights_only=True)["theta"].sigmoid()
    policy = Policies(m)
    policy.load_state_dict(saved["policy"])
    w = body(64, seed, m)
    try:
        state = initial(64, m, batch)
        for j in range(t):
            state = run_round(w, policy, drive, state, mode, j, batch*10+j)[0]
        step = w.step
        def record(*args):
            if not poses:
                poses.append(w.q[i].copy())
            result = step(*args)
            poses.append(w.q[i].copy())
            return result
        w.step = record
        clips = []
        for edit, check in zip(edits, expected):
            poses = []
            stats = run_round(w, policy, drive, state, mode, t, batch*10+t, edit, target)[1]
            def value(k):
                return float(stats[k][i, 0])
            actual = value("dx" if topic == "vote" else "progress")
            assert abs(actual - check) < 1e-5, (topic, m, actual, check)
            assert len(poses) == 21 and abs(poses[-1][0]-poses[0][0]-value("dx")) < 1e-5
            clip = dict(frames=geometry(w, poses), dx=value("dx"), goal=int(value("goal")),
                        reached=bool(value("reached")), fall=bool(value("fall")))
            if topic == "union":
                clip.update(price=float(stats["offer"][i,target]), took=int(stats["accepted"][i,target]),
                            strikers=int((stats["collectiveStop"][i]*(1-stats["accepted"][i])).sum()))
            if topic == "vote":
                ballot = stats["ballot"][i]
                clip.update(right=int((ballot>0).sum()+9*(edit=="ten" and ballot[0]>0)),
                            votes=m+9*(edit=="ten"))
            if topic == "wage":
                clip.update(cost=float(stats["offer"][i].sum()), took=int(stats["accepted"][i].sum()))
            if clips:
                assert clip["frames"][0] == clips[0]["frames"][0]
            clips.append(clip)
        print(topic,m,seed,batch,t,i,expected,flush=True)
        return dict(seed=seed,batch=batch,round=t,trial=i,target=target,clips=clips,totals=summary(folder,topic))
    finally:
        w.close()


def summary(folder,topic):
    if topic == "union":
        fresh = [r for r in rows(folder/"walkout.csv") if 824001 <= r["batch"] <= 824016]
        events = [r for r in fresh if r["round"]>=0]
        voluntary = [r for r in events if r["mode"]=="bargain"]
        binding = [r for r in events if r["mode"]=="commit"]
        assert len(fresh)==6144 and not any(r["took"] for r in binding)
        return [len(voluntary),*(int(sum(r[k] for r in voluntary)) for k in ("took","ended","soloSuccess")),len(binding)]
    if topic == "vote":
        votes = [r for r in rows(folder/"audited.csv") if r["mode"]=="voluntary"]
        assert sum(r["n"] for r in votes)==1536
        return [round(sum(r[k]*r["n"] for r in votes)) for k in ("changedVotes","reversedMotion")]
    wages = {r["edit"]:r for r in rows(folder/"wage_signal_audit.csv") if r["mode"]=="individual"}
    assert wages["otherTotal"]["n"]==wages["otherSplit"]["n"]==1536
    return [int(wages["otherTotal"]["normal"]),int(wages["otherTotal"]["changed"]),int(wages["otherSplit"]["changed"])]


if __name__ == "__main__":
    torch.set_num_threads(1)
    data = {topic:{m:replay(m,topic) for m in (32,24,12)}
            for topic in ("union","vote","wage")}
    (HERE/"docs"/"society-data.js").write_text(
        "window.societyData="+json.dumps(data,separators=(",",":"))+";\n",encoding="utf-8",newline="\n")
