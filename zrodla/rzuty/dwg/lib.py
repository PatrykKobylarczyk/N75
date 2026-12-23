import json,math,re
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union
def load(n):
    d=json.load(open(f'/home/claude/dwg/{n}.json'))
    B={b['name']:b for b in d['tables']['BLOCK_RECORD']['entries']}
    L={l['name']:l for l in d['tables']['LAYER']['entries']}
    return d['entities'],B,L
def arc(cx,cy,r,a0,a1,n=None):
    while a1<=a0:a1+=2*math.pi
    n=n or max(4,int((a1-a0)/(math.pi/24)))
    return [(cx+r*math.cos(a0+(a1-a0)*i/n),cy+r*math.sin(a0+(a1-a0)*i/n)) for i in range(n+1)]
def bulge(p,q,b):
    if abs(b)<1e-6:return [p]
    th=4*math.atan(b);c=math.dist(p,q);
    if c<1e-9:return [p]
    r=c/2/math.sin(th/2);mx,my=(p[0]+q[0])/2,(p[1]+q[1])/2;h=r*math.cos(th/2)
    ux,uy=(q[0]-p[0])/c,(q[1]-p[1])/c;cx,cy=mx-uy*h,my+ux*h
    a0=math.atan2(p[1]-cy,p[0]-cx);n=max(3,int(abs(th)/(math.pi/24)))
    return [(cx+abs(r)*math.cos(a0+th*i/n),cy+abs(r)*math.sin(a0+th*i/n)) for i in range(n)]
def poly(vs,closed):
    P=[(v['x'],v['y'],v.get('bulge',0) or 0) for v in vs];o=[]
    m=len(P)
    for i in range(m if closed else m-1):
        a,b=P[i],P[(i+1)%m];o+=bulge(a[:2],b[:2],a[2])
    o.append(P[0][:2] if closed else P[-1][:2]);return o
def geom(e):
    t=e['type']
    if t=='LINE':return [[(e['startPoint']['x'],e['startPoint']['y']),(e['endPoint']['x'],e['endPoint']['y'])]]
    if t=='ARC':
        c=e['center'];p=arc(c['x'],c['y'],e['radius'],e['startAngle'],e['endAngle'])
        if (e.get('extrusionDirection')or{}).get('z',1)<0:p=[(-x,y) for x,y in p]
        return [p]
    if t=='CIRCLE':
        c=e['center'];return [arc(c['x'],c['y'],e['radius'],0,2*math.pi,48)]
    if t=='LWPOLYLINE':return [poly(e['vertices'],bool(e.get('flag',0)&1 or e.get('flag',0)&512))]
    if t=='ELLIPSE':
        c,m=e['center'],e['majorAxisEndPoint'];k=e['axisRatio'];a0,a1=e['startAngle'],e['endAngle']
        if a1<=a0:a1+=2*math.pi
        return [[(c['x']+math.cos(a)*m['x']-math.sin(a)*k*m['y'],c['y']+math.cos(a)*m['y']+math.sin(a)*k*m['x']) for a in [a0+(a1-a0)*i/36 for i in range(37)]]]
    if t=='SPLINE':
        pts=e.get('fitPoints') or e.get('controlPoints') or [];return [[(p['x'],p['y']) for p in pts]] if len(pts)>1 else []
    return []
def hatch(e):
    r=[]
    for b in e.get('boundaryPaths',[]):
        if 'vertices' in b:r.append(poly(b['vertices'],True));continue
        o=[]
        for g in b.get('edges',[]):
            if g['type']==1:q=[(g['start']['x'],g['start']['y']),(g['end']['x'],g['end']['y'])]
            elif g['type']==2:
                c=g['center'];a0,a1=g['startAngle'],g['endAngle'];q=arc(c['x'],c['y'],g['radius'],a0,a1)
                if not g.get('isCCW',True):q=[(2*c['x']*0+x,2*c['y']-y) for x,y in q]
            else:q=[(p['x'],p['y']) for p in g.get('controlPoints',[])]
            if o and q and math.dist(o[-1],q[0])>math.dist(o[-1],q[-1]):q=q[::-1]
            o+=q
        if len(o)>2:r.append(o)
    return r
def walk(E,B,f=lambda p:p,top=None,name=None,dep=0):
    """yield (toplayer, blockname, layer, kind, pts)"""
    for e in E:
        l=e['layer'];tl=top or l
        if e['type']=='INSERT':
            b=B.get(e['name'])
            if not b or dep>6:continue
            p=e['insertionPoint'];sx,sy=e['xScale'],e['yScale'];c,s=math.cos(e['rotation']),math.sin(e['rotation']);bp=b.get('basePoint')or{'x':0,'y':0}
            zn=-1 if (e.get('extrusionDirection')or{}).get('z',1)<0 else 1
            g=lambda q,p=p,sx=sx,sy=sy,c=c,s=s,bp=bp,zn=zn:f((zn*(p['x']+(q[0]-bp['x'])*sx*c-(q[1]-bp['y'])*sy*s),p['y']+(q[0]-bp['x'])*sx*s+(q[1]-bp['y'])*sy*c))
            yield from walk(b['entities'],B,g,tl,name or e['name'],dep+1)
        elif e['type']=='HATCH':
            for h in hatch(e):yield tl,name,l,'H',[f(q) for q in h]
        else:
            for h in geom(e):yield tl,name,l,'L',[f(q) for q in h]
def xstr(e):
    r=[];
    for x in e.get('xdata',[]):
        if x['appName']=='REVIT':r=[v['value'] for v in x['value'] if v['code'] in(1000,1070)]
    return r
