"""Omnie's flat symbol and curl for brand/kit.json, from the smoothed app-icon drawing (omnie_icon.py, DESK-056).
usage: python3 -I -B brand/omnie-derive.py OMNIE_ICON_PY EPS > out.json   (also writes truth.svg: the icon's own silhouette)

OMNIE_ICON_PY is apps/desktop/src-tauri/icons/source/omnie_icon.py in amiriteorg/omnieproject (the app icon's drawing).
The centreline and width below are omnie() in that file (coil_turn 172, flare 0.35, fit 0.86): keep them in step when
the drawing changes, then paste the symbol and curl into brand/kit.json and run brand/gen.py."""
import sys, math, json, importlib.util
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("omnie_icon", sys.argv[1]); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
EPS = float(sys.argv[2]) if len(sys.argv) > 2 else 0.3
FIT, C, V = 0.86, 512, 350             # the icon's fit; its centre; the kit's 700 viewBox centre
f = lambda p: ((p[0] - C) * FIT + V, (p[1] - C) * FIT + V)
pts = m.centreline(118, 46, 384, 54, 172)
width = m.smooth(102, 1.2, flare=0.35)

def ring(pts, width):
    left, right, n = [], [], len(pts)
    for i, (x, y) in enumerate(pts):
        a, b = pts[max(i - 1, 0)], pts[min(i + 1, n - 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1
        nx, ny = -dy / L, dx / L; w = width(i, i / (n - 1)) / 2
        left.append((x + nx * w, y + ny * w)); right.append((x - nx * w, y - ny * w))
    return left + right[::-1]

def dp(points, eps):
    """Douglas-Peucker on an open polyline."""
    if len(points) < 3: return points
    (ax, ay), (bx, by) = points[0], points[-1]; L = math.hypot(bx - ax, by - ay) or 1e-9
    dist = [abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L for x, y in points[1:-1]]
    i = max(range(len(dist)), key=dist.__getitem__)
    if dist[i] <= eps: return [points[0], points[-1]]
    return dp(points[:i + 2], eps)[:-1] + dp(points[i + 1:], eps)

def closed(points, eps, keep=()):
    """Simplify a closed ring, keeping the given indices as fixed vertices."""
    cuts = sorted(set([0, *keep])); out = []
    for a, b in zip(cuts, cuts[1:] + [len(points)]):
        out += dp(points[a:b + 1] if b < len(points) else points[a:] + [points[0]], eps)[:-1]
    return out

def bezier(ring):
    """A closed path of cubic Béziers through the points: tangents from the neighbours (Catmull-Rom), handles a third
    of each chord, so uneven spacing never overshoots."""
    n = len(ring); fmt = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
    def tan(i):
        p0, p2 = ring[(i - 1) % n], ring[(i + 1) % n]; dx, dy = p2[0] - p0[0], p2[1] - p0[1]; L = math.hypot(dx, dy) or 1
        return dx / L, dy / L
    d = [f"M{fmt(ring[0][0])} {fmt(ring[0][1])}"]
    for i in range(n):
        p1, p2 = ring[i], ring[(i + 1) % n]; L = math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 3
        (t1x, t1y), (t2x, t2y) = tan(i), tan((i + 1) % n)
        c1, c2 = (p1[0] + t1x * L, p1[1] + t1y * L), (p2[0] - t2x * L, p2[1] - t2y * L)
        d.append("C" + " ".join(fmt(v) for v in (*c1, *c2, *p2)))
    return "".join(d) + "Z"


def _bez(c, u):
    v = 1 - u
    return tuple(v**3 * c[0][i] + 3 * v * v * u * c[1][i] + 3 * v * u * u * c[2][i] + u**3 * c[3][i] for i in (0, 1))

def _fit1(P, u, t1, t2):
    p0, p3 = P[0], P[-1]
    C = [[0, 0], [0, 0]]; X = [0, 0]
    for p, s in zip(P, u):
        v = 1 - s; b0, b1, b2, b3 = v**3, 3 * v * v * s, 3 * v * s * s, s**3
        A1, A2 = (t1[0] * b1, t1[1] * b1), (t2[0] * b2, t2[1] * b2)
        C[0][0] += A1[0] * A1[0] + A1[1] * A1[1]; C[0][1] += A1[0] * A2[0] + A1[1] * A2[1]
        C[1][1] += A2[0] * A2[0] + A2[1] * A2[1]
        tx, ty = p[0] - (p0[0] * (b0 + b1) + p3[0] * (b2 + b3)), p[1] - (p0[1] * (b0 + b1) + p3[1] * (b2 + b3))
        X[0] += A1[0] * tx + A1[1] * ty; X[1] += A2[0] * tx + A2[1] * ty
    C[1][0] = C[0][1]; det = C[0][0] * C[1][1] - C[0][1] * C[1][0]
    seg = math.hypot(p3[0] - p0[0], p3[1] - p0[1])
    a1 = (X[0] * C[1][1] - X[1] * C[0][1]) / det if abs(det) > 1e-12 else 0
    a2 = (C[0][0] * X[1] - C[1][0] * X[0]) / det if abs(det) > 1e-12 else 0
    if a1 < 1e-6 * seg or a2 < 1e-6 * seg: a1 = a2 = seg / 3
    return [p0, (p0[0] + t1[0] * a1, p0[1] + t1[1] * a1), (p3[0] + t2[0] * a2, p3[1] + t2[1] * a2), p3]

def _err(c, P, u):
    e = [math.hypot(*(a - b for a, b in zip(_bez(c, s), p))) for p, s in zip(P, u)]
    i = max(range(len(e)), key=e.__getitem__); return e[i], i

def _unit(dx, dy):
    L = math.hypot(dx, dy) or 1; return (dx / L, dy / L)

def fitcurve(P, tol, t1, t2):
    """Least-squares cubic Béziers through the points (Schneider), split where the error is largest."""
    if len(P) == 2:
        L = math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) / 3
        return [[P[0], (P[0][0] + t1[0] * L, P[0][1] + t1[1] * L), (P[1][0] + t2[0] * L, P[1][1] + t2[1] * L), P[1]]]
    d = [0.0]
    for a, b in zip(P, P[1:]): d.append(d[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    u = [x / d[-1] for x in d]
    for _ in range(6):
        c = _fit1(P, u, t1, t2); e, i = _err(c, P, u)
        if e < tol: return [c]
        # Newton step on each parameter
        nu = []
        for p, s in zip(P, u):
            q = _bez(c, s)
            d1 = [3 * ((1 - s)**2 * (c[1][k] - c[0][k]) + 2 * (1 - s) * s * (c[2][k] - c[1][k]) + s * s * (c[3][k] - c[2][k])) for k in (0, 1)]
            d2 = [6 * ((1 - s) * (c[2][k] - 2 * c[1][k] + c[0][k]) + s * (c[3][k] - 2 * c[2][k] + c[1][k])) for k in (0, 1)]
            num = sum((q[k] - p[k]) * d1[k] for k in (0, 1)); den = sum(d1[k]**2 + (q[k] - p[k]) * d2[k] for k in (0, 1))
            nu.append(min(1, max(0, s - num / den)) if den else s)
        nu[0], nu[-1] = 0.0, 1.0; u = nu
    i = max(1, min(len(P) - 2, i))
    tc = _unit(P[i + 1][0] - P[i - 1][0], P[i + 1][1] - P[i - 1][1])
    return fitcurve(P[:i + 1], tol, t1, (-tc[0], -tc[1])) + fitcurve(P[i:], tol, tc, t2)

def fitring(R, tol, corners):
    """A closed ring as Béziers, with sharp corners only at the given indices."""
    n = len(R); cuts = sorted(set(corners)); out = []
    for a, b in zip(cuts, cuts[1:] + [cuts[0] + n]):
        P = [R[k % n] for k in range(a, b + 1)]
        t1 = _unit(P[1][0] - P[0][0], P[1][1] - P[0][1]); t2 = _unit(P[-2][0] - P[-1][0], P[-2][1] - P[-1][1])
        out += fitcurve(P, tol, t1, t2)
    return out

def encode(curves):
    """Relative cubic commands, one decimal, measured from the rounded current point so rounding never accumulates."""
    f = lambda v: f"{v:.1f}".rstrip("0").rstrip(".").replace("-0.", "-.").removeprefix("0.").join(["", ""]) if False else (f"{v:.1f}".rstrip("0").rstrip(".") or "0")
    x, y = round(curves[0][0][0], 1), round(curves[0][0][1], 1)
    out = f"M{f(x)} {f(y)}c"
    for c in curves:
        rel = []
        for px, py in c[1:]: rel += [round(px - x, 1) + 0.0, round(py - y, 1) + 0.0]
        x, y = round(x + rel[4], 1), round(y + rel[5], 1)
        for v in rel:
            t = f(v); t = "0" if t in ("-0",) else t
            out += t if out[-1] == "c" or t.startswith("-") else " " + t
    return out + "z"

def area(r): return sum(r[i][0] * r[(i + 1) % len(r)][1] - r[(i + 1) % len(r)][0] * r[i][1] for i in range(len(r))) / 2

# The symbol: eight arms and the body, one compound path (nonzero), like the kit's previous one.
arm = [f(p) for p in ring(pts, lambda i, t: width(t))]
tip = len(pts) - 1                    # left tip at index tip, right tip at tip + 1
curves = fitring(arm, EPS, (0, tip, tip + 1, len(pts) * 2 - 1))
def rot(p, k):
    a = math.radians(45 * k); x, y = p[0] - V, p[1] - V
    return (V + x * math.cos(a) - y * math.sin(a), V + x * math.sin(a) + y * math.cos(a))
arms = "".join(encode([[rot(p, k) for p in c] for c in curves]) for k in range(8))
r = 146 * FIT
# The circle turns the same way as the arms, so nonzero fills their overlap (no hole).
sweep = 1 if area(arm) > 0 else 0
body = f"M{V - r:.1f} {V}A{r:.1f} {r:.1f} 0 1 {sweep} {V + r:.1f} {V}A{r:.1f} {r:.1f} 0 1 {sweep} {V - r:.1f} {V}Z"
symbol = arms + body

# The curl: the same arm from the point that matches the old cut (old point 70 of a 90-step sweep, here 86 of 110)
# to the tip, its cut end tapered to a point over the first third, set in its own box with a 2-unit margin.
start = round(70 / 90 * 110)
tail = pts[start:]
s = [0.0]
for a, b in zip(tail, tail[1:]): s.append(s[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
ramp = lambda i: 1 - (1 - min(1.0, s[i] / (s[-1] * 0.85))) ** 2
n_all = len(pts) - 1
cr = [f(p) for p in ring(tail, lambda i, t: max(width((start + i) / n_all) * ramp(i), 0.8))]
cut = len(tail)
xs, ys = [p[0] for p in cr], [p[1] for p in cr]
ox, oy = min(xs) - 2, min(ys) - 2
cr = [(x - ox, y - oy) for x, y in cr]
cw, ch = math.ceil(max(xs) - ox + 2), math.ceil(max(ys) - oy + 2)
ccurves = fitring(cr, EPS * 0.5, (0, cut - 1, cut, 2 * cut - 1))
curl = encode(ccurves)

# The truth: the app icon's own silhouette (its arm path, body and mask geometry), mapped into the same 700 box.
armd = m.outline(pts, width)
uses = "".join(f'<use href="#a" transform="rotate({45 * i} {C} {C})"/>' for i in range(8))
open("truth.svg", "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 700"><defs><path id="a" d="{armd}"/></defs><rect width="700" height="700" fill="#000"/><g fill="#fff" transform="translate({V} {V}) scale({FIT}) translate(-{C} -{C})"><circle cx="{C}" cy="{C}" r="146"/>{uses}</g></svg>')
print(json.dumps({"d": symbol, "curl": {"viewBox": f"0 0 {cw} {ch}", "d": curl}, "armCurves": len(curves), "curlCurves": len(ccurves), "start": start, "of": len(pts)}))
