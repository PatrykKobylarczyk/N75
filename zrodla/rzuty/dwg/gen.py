import sys,pickle,math,json,re,random,subprocess
sys.path.insert(0,'/home/claude/dwg')
from lib import *
from shapely.geometry import box,MultiPolygon,GeometryCollection
from shapely.ops import unary_union
from shapely.validation import make_valid
from shapely.prepared import prep
import cairocffi as C
import numpy as np, cv2
K=0.4275;W,H=1504,1925;OX,OY=2522-106/K,-4149+145/K
SITE='/home/claude/n75/'
INK=(.208,.188,.169);PAPER=(.969,.953,.925);ROOM=(.965,.941,.914);LINE=(.60,.55,.48);GL=(.45,.55,.60)
def P(g):
    try:
        p=Polygon(g);return p if p.is_valid else make_valid(p).buffer(0)
    except Exception:return Polygon()
def polys(g):
    if g.is_empty:return []
    if g.geom_type=='Polygon':return [g]
    return [q for x in getattr(g,'geoms',[]) for q in polys(x)]
def close(g,d):return g.buffer(d,join_style=2).buffer(-d,join_style=2)
SCHED=json.load(open('/home/claude/rooms.json'))
UN=json.loads(subprocess.run(['node','-e',"global.window={};require('/home/claude/n75/assets/js/units.js');console.log(JSON.stringify(window.N75_UNITS))"],capture_output=True,text=True).stdout)
OUT={'LOGGIA','TARAS'}
class Floor:
    def __init__(s,fl):
        s.fl=fl;s.G,pat,R,T,s.DR=pickle.load(open(f'/home/claude/dwg/{101+fl}.pkl','rb'))
        s.rooms=[]
        def fix(g):
            a,b=g[0],g[-1]
            if math.dist(a,b)>30 and min(abs(a[0]-b[0]),abs(a[1]-b[1]))>30:return max([g+[(a[0],b[1])],g+[(b[0],a[1])]],key=lambda q:Polygon(q).area if Polygon(q).is_valid else 0)
            return g
        R=[(d,P(fix(g) if s.fl<6 else g)) for d,g,_ in R if len(g)>3]
        s.iw=[LineString(p) for t,nm,l,k,p in s.G if t=='I-WALL' and not nm and k=='L' and len(p)==2 and math.dist(*p)>2]
        # otwory w pomieszczeniach (wyspy) – mniejsze obrysy o tych samych danych
        for d,p in R:
            if p.area<800 or 101 not in d:continue
            if any(q is not p and dd==d and q.contains(p.representative_point()) and q.area>p.area for dd,q in R):continue
            s.rooms.append({'n':d[101],'k':str(d.get(102,'')),'g':d.get(104,''),'p':p})
        clip=box(2400,-8030,5656,-4100)
        s.hw=unary_union([q for q in (P(h) for l,_,h in pat if l in('A-WALL-PATT','S-COLS')) if q.area>5 and not (s.fl==1 and q.distance(Point(4478,-6323))<150 and q.area<40000 and q.centroid.x<4640 and q.centroid.x>4330 and q.centroid.y>-6560 and q.centroid.y<-6100)]).intersection(clip)
        s.hw=close(s.hw,1.5)
        s.jac=box(4350,-6495,4586,-6190) if s.fl==1 else Polygon()
        s.hw=s.hw.difference(s.jac)
        for r in s.rooms:
            r['out']=r['n'] in OUT or 'BIOL' in r['n'];r['com']=r['k'][:2] in('K.','SW') or r['g'] in('KOMUNIKACJA','STREFA WSPÓLNA')
        s.assign(T)
        ind=[r['p'] for r in s.rooms if not r['out']]
        s.ind=unary_union(ind)
        part=close(s.ind,21).difference(s.ind)
        s.openings();
        s.walls=close(unary_union([s.hw,part]),2).difference(s.ind.buffer(-.5)).difference(s.doors)
        full=unary_union([Polygon(q.exterior) for q in polys(close(unary_union([s.ind,s.walls,s.doors]),16))])
        void=full.difference(unary_union([s.ind,s.walls,s.doors])).buffer(-2).buffer(2)
        out=unary_union([r['p'] for r in s.rooms if r['out']]+[Polygon()]).buffer(8)
        ring=[]
        for q in polys(void):
            if 300<q.area<45000 and q.distance(out)>5:
                ring.append(q.buffer(3,join_style=2).difference(q.buffer(-9,join_style=2)) if q.area>1500 else q)
        def pb(x0,y0,x1,y1):return box(x0/K+OX,OY-y1/K,x1/K+OX,OY-y0/K)
        tips=[pb(336.5,1500,356,1525),pb(365.5,396,378,412)] if s.fl<5 else []
        s.walls=unary_union([s.walls]+ring);ring=[]
        for t in tips:s.walls=s.walls.difference(t)
        s.walls=unary_union([q for q in polys(unary_union([s.walls]+ring).difference(s.doors).difference(s.jac)) if q.area>60])
    def assign(s,T):
        num=[(int(t),x,y) for t,x,y in T if re.fullmatch(r'\d{1,2}',t.strip())]
        for r in s.rooms:
            r['a']=r['p'].area/1e4;r['nr']=None
            for t,x,y in num:
                if r['p'].contains(Point(x,y)) or r['p'].contains(Point(x+6,y-10)):r['nr']=t
        free=[r for r in s.rooms if not r['out'] and not r['com']]
        want=[]
        for u in UN:
            if s.fl in u['levels']:
                for f_,nr,nm,a in SCHED[u['id']]:
                    if f_==s.fl and not(u['id']=='M6.01' and (nr>7)!=(s.fl==7)) and not(u['id']=='M6.04' and (nr>7)!=(s.fl==7)):want.append([u['id'],nr,nm,a])
        cand={}
        for i,w in enumerate(want):cand[i]=[r for r in free if r['n']==w[2] and abs(r['a']-w[3])<.06 and (r['nr'] in(None,w[1]) or True)]
        s.miss=[want[i] for i in cand if not cand[i]]
        done={};used=set()
        # duplikaty: preferuj zgodny numer, potem bliskość
        for ps in range(3):
            for i,w in enumerate(want):
                if i in done:continue
                cs=[r for r in cand[i] if id(r) not in used]
                if len(cs)>1:
                    c2=[r for r in cs if r['nr']==w[1]];cs=c2 or cs
                if len(cs)>1:
                    mine=[done[j]['p'] for j in done if want[j][0]==w[0]]
                    if mine:cs=[min(cs,key=lambda r:min(r['p'].distance(m) for m in mine))]
                if len(cs)==1 or (ps==2 and cs):done[i]=cs[0];used.add(id(cs[0]));cs[0]['u']=w[0];cs[0]['nr']=w[1]
        for r in sorted([r for r in free if 'u' not in r],key=lambda r:-r['a']):
            js=[i for i,w in enumerate(want) if w[2]==r['n'] and (i not in done or done[i]['a']+r['a']<w[3]*1.05)]
            if js:
                def dd(i):
                    m=[done[j]['p'] for j in done if want[j][0]==want[i][0]];return min((r['p'].distance(q) for q in m),default=1e9)
                i=min(js,key=lambda i:(i in done,dd(i)));r['u'],r['nr']=want[i][0],want[i][1]
                if i not in done:done[i]=r
        s.want={(w[0],w[1]):w[3] for w in want}
        for r in free:r['w']=s.want.get((r.get('u'),r['nr']),r['a'])
        s.left=[(r['n'],round(r['a'],2),r['nr']) for r in free if 'u' not in r]
        for r in s.rooms:r.setdefault('u',None)
        for r in s.rooms:r['own']=False;r['near']=None
        for u in UN:
            if s.fl not in u['levels']:continue
            mine=unary_union([r['p'] for r in s.rooms if r['u']==u['id']])
            for lab,ar in u.get('outdoor') or []:
                c=[r for r in s.rooms if r['out'] and not r['own'] and abs(r['a']-ar)<(1.8 if 'zielony' in lab else .2) and r['p'].distance(mine)<90]
                if c:
                    r=min(c,key=lambda r:r['p'].distance(mine));r['own']=True;r['a']={85.7:85.69,77.1:75.91}.get(round(r['a'],2),r['a']);r['near']=(u['id'],0)
    def openings(s):
        ops=[]
        for nm,x,y,r in s.DR:
            m=re.search(r'(\d{3,4})x\d{4}mm',nm);
            if not m or x>5660:continue
            w=int(m[1])/20-1;c_,s_=math.cos(r),math.sin(r)
            ops.append(LineString([(x-w*c_,y-w*s_),(x+w*c_,y+w*s_)]).buffer(34,cap_style=2))
        s.doors=unary_union(ops).difference(s.ind) if ops else Polygon()
# ---------- rysowanie
_tex={}
def tex(name,k):
    if (name,k) in _tex:return _tex[name,k]
    random.seed(7);rng=np.random.default_rng(7)
    if name=='wood':
        h,w=int(14*4*k*K),int(400*k*K);h=max(h,8);a=np.zeros((h,w,3));bw=h/4
        for i in range(4):
            c=np.array([.858,.755,.606])*(1+[.0,.015,-.012,.008][i]);a[int(i*bw):int((i+1)*bw)]=c;a[int(i*bw):int(i*bw)+max(1,int(k*.6))]=c*.86
    elif name=='lastryko':
        g=int(190*k);im=np.full((g,g,3),(.868,.862,.845),np.float32)
        for i in range(int(520)):
            c0=rng.random(2)*g;r=(.9+rng.random()**2*3.1)*k;n=rng.integers(4,7);an=np.sort(rng.random(n)*2*np.pi)
            pt=np.stack([c0[0]+r*np.cos(an)*(.6+.5*rng.random(n)),c0[1]+r*np.sin(an)*(.6+.5*rng.random(n))],-1)
            col=float(rng.choice([.60,.68,.74,.94,.52]))
            for dx in(-g,0,g):
                for dy in(-g,0,g):
                    q=(pt+[dx,dy]);
                    if q.max()<0 or q.min()>g:continue
                    cv2.fillPoly(im,[(q*16).astype(np.int32)],(col,col*.99,col*.965),lineType=cv2.LINE_AA,shift=4)
        a=im.astype(float)
    else: # zieleń
        g=int(600*k*K*1.2);n=cv2.resize(rng.random((9,9)),(g,g),interpolation=cv2.INTER_CUBIC);n=(n-n.min())/(n.max()-n.min())
        a=np.stack([.60+.15*n,.73+.09*n,.47+.14*n],-1);a=np.concatenate([a,a[:,::-1]],1);a=np.concatenate([a,a[::-1]],0)
    h,w=a.shape[:2];st=C.ImageSurface.format_stride_for_width(C.FORMAT_RGB24,w);b=np.zeros((h,st),np.uint8);q=(np.clip(a,0,1)*255).astype(np.uint8)
    b[:,0:w*4:4]=q[...,2];b[:,1:w*4:4]=q[...,1];b[:,2:w*4:4]=q[...,0]
    buf=bytearray(b.tobytes());sf=C.ImageSurface(C.FORMAT_RGB24,w,h,buf,st);pt=C.SurfacePattern(sf);pt.set_extend(C.EXTEND_REPEAT);_tex[name,k]=(pt,sf,buf);return _tex[name,k]
class Cv:
    def __init__(s,x,y,w,h,k):
        s.k=k;s.x,s.y=x,y;s.s=C.ImageSurface(C.FORMAT_RGB24,int(round(w*k)),int(round(h*k)));s.c=C.Context(s.s);s.c.set_source_rgb(*PAPER);s.c.paint()
    def t(s,p):return (((p[0]-OX)*K-s.x)*s.k,((OY-p[1])*K-s.y)*s.k)
    def path(s,g):
        for q in polys(g):
            for r in [q.exterior,*q.interiors]:
                for i,p in enumerate(r.coords):(s.c.move_to if i==0 else s.c.line_to)(*s.t(p))
                s.c.close_path()
    def fill(s,g,src):
        s.path(g);s.c.set_fill_rule(C.FILL_RULE_EVEN_ODD)
        if isinstance(src,str):s.c.set_source(tex(src,s.k)[0])
        else:s.c.set_source_rgba(*src)
        s.c.fill()
    def line(s,p,col,w):
        if len(p)<2:return
        for i,q in enumerate(p):(s.c.move_to if i==0 else s.c.line_to)(*s.t(q))
        s.c.set_source_rgb(*col);s.c.set_line_width(w*s.k);s.c.stroke()
    def text(s,x,y,t,sz,col):
        s.c.set_font_size(sz*s.k)
        runs=[];
        for ch in t:
            f='N75E' if ord(ch)>255 else 'N75'
            if runs and runs[-1][0]==f:runs[-1][1]+=ch
            else:runs.append([f,ch])
        tot=0
        for r in runs:s.c.select_font_face(r[0]);r.append(s.c.text_extents(r[1])[4]);tot+=r[2]
        px,py=s.t((x,y));px-=tot/2
        for f,ch,w in runs:
            s.c.select_font_face(f);s.c.move_to(px,py);s.c.text_path(ch);s.c.set_source_rgba(*PAPER,.85);s.c.set_line_width(3*s.k*sz/11);s.c.set_line_join(C.LINE_JOIN_ROUND);s.c.stroke()
            s.c.move_to(px,py);s.c.set_source_rgb(*col);s.c.show_text(ch);px+=w
        return tot/s.k
FURN={'I-FURN','I-FURN-HDLN','P-SANR-FIXT','Q-CASE','Q-SPCQ','I-WALL','E-ELEC-EQPM'}
def bushes(cv,g):
    rnd=random.Random(int(g.area)%9973)
    for q in polys(g):
        b=q.bounds;n=max(1,int(q.area/26000));k=0;tr=0
        while k<n and tr<n*30:
            tr+=1;x,y,r=rnd.uniform(b[0],b[2]),rnd.uniform(b[1],b[3]),rnd.uniform(26,52)
            if not q.contains(Point(x,y).buffer(r)):continue
            k+=1
            for dx,dy,rr,col in((5,-6,1.04,(.36,.47,.28,.35)),(0,0,1,(.47,.64,.40,1)),(-.12*r,.14*r,.72,(.55,.71,.47,1)),(-.25*r,.28*r,.3,(.66,.80,.57,1))):
                cv.fill(Point(x+dx,y+dy).buffer(r*rr),col)
def axis_ok(p):return len(p)==2 and (abs(p[0][0]-p[1][0])<.6 or abs(p[0][1]-p[1][1])<.6)
def draw(F,cv,furn=False,unit=None):
    base=F.ind.union(F.doors)
    glass=[]
    if F.fl==1:cv.fill(box(4634,-6472,5650,-5128),'green')
    cv.fill(close(unary_union([F.ind,F.walls]),25),(*ROOM,1))
    for r in F.rooms:
        n=r['n']
        if 'BIOL' in n:
            cv.fill(close(r['p'],2),'green');bushes(cv,r['p'])
        elif n in OUT:cv.fill(r['p'].buffer(26,join_style=2).intersection(box(2524,-7981,5650,-4151)).difference(F.ind.buffer(8)).difference(F.walls) if r['n']=='LOGGIA' else r['p'].buffer(3,join_style=2),'wood')
        elif r['com']:cv.fill(r['p'].buffer(4,join_style=2).difference(F.walls),'lastryko')
        else:cv.fill(r['p'],(*ROOM,1))
    if F.fl>1:
        w=unary_union([r['p'].buffer(4) for r in F.rooms if r['out'] and not r['own']]+[Polygon()])
        cv.fill(w.difference(unary_union([r['p'].buffer(5) for r in F.rooms if r['out'] and r['own']]+[Polygon()])),(*PAPER,.62))
    if F.fl==1:
        cv.fill(Point(5245.6,-6234).buffer(189),'wood')
        cv.fill(box(4340,-6901,5589,-6611),(.70,.83,.86,1));cv.line([(4340,-6901),(5589,-6901),(5589,-6611),(4340,-6611),(4340,-6901)],GL,.8)
        z=Point(4478,-6323).buffer(103);cv.fill(z,(.70,.83,.86,1));cv.line(list(z.exterior.coords),GL,.8)
    if F.fl in(2,3,4,5):   # ścianki z oznaczenia „przykładowa aranżacja”
        sam=F.hw.intersection(F.ind.buffer(-4))
        ids=[u for u in('M2.10','M2.11','M3.09','M3.10','M4.09','M4.10','M5.06','M5.07')]
        z=unary_union([r['p'] for r in F.rooms if r['u'] in ids]+[Polygon()]).buffer(12)
        cv.fill(sam.intersection(z),(.60,.56,.51,1))
        seg=[]
        for t,nm,l,k,p in F.G:
            if t in('A-WALL','A-WALL-FNSH','I-WALL') and not nm and k=='L' and len(p)==2 and math.dist(*p)>5:
                q=LineString(p)
                if z.contains(q) and q.intersection(F.walls.buffer(3)).length<.5*q.length:seg.append(p)
        cv.c.set_dash([4*cv.k,2.5*cv.k])
        for p in seg:cv.line(p,(.42,.38,.33),.8)
        cv.c.set_dash([])
    # przejścia drzwiowe do części wspólnych
    cv.fill(F.walls,(*INK,1))
    lw=.75
    for t,nm,l,k,p in F.G:
        if k!='L':continue
        if nm and 'NAROŻNE' in nm and 'Tag' not in nm:cv.line(p,GL,.6)
        elif t=='S-STRS' and (len(p)==2 or F.fl>5):cv.line(p,LINE,.7)
        elif t.startswith('A-GLAZ') and t!='A-GLAZ-IDEN':
            if (F.fl==7 and t!='A-GLAZ' and -8000<p[0][1]<-4100) or (len(p)==2 and axis_ok(p) and p[0][0]<5660):cv.line(p,GL,.6)
        elif (t=='A-DOOR' or (t=='A-DOOR-FRAM' and nm and 'Drzwi' in nm)) and p[0][0]<5660:cv.line(p,(.42,.38,.33),.75)
        elif t in('A-FLOR-HRAL',) and p[0][0]<5660 and -8030<p[0][1]<-4100:cv.line(p,LINE,.5)
        elif furn and t in FURN and 2500<p[0][0]<5656 and 'Otwory' not in (nm or ''):
            q=Point(p[0])
            if t=='I-WALL' and not (nm and 'DLG_2D' in nm):continue
            cv.line(p,LINE,.45)
    return cv
NAZ={'SALON + ANEKS KUCHENNY':'Salon z aneksem','KOMUNIKACJA':'Hol','WC':'Toaleta'}
def label(F,cv,r,fur):
    from shapely.strtree import STRtree
    nm={('M1.08',2):'Pokój',('M1.08',4):'Łazienka',('M6.02',7):'Pralnia'}.get((r['u'],r['nr'])) or NAZ.get(r['n'],r['n'].capitalize());a=('%.2f'%r['w']).replace('.',',')+' m²'
    small=r['a']<4.2;sz=8.6 if small else 10.5
    cw=max(len(nm)*.53*sz,len(a)*.5*sz*.92)/K/2+4;ch=(sz*2.35)/K
    p=r['p'].buffer(-3);b=p.bounds;best=None
    for i in range(29):
        for j in range(29):
            x=b[0]+(b[2]-b[0])*(i+.5)/29;y=b[1]+(b[3]-b[1])*(j+.5)/29;z=box(x-cw,y-ch*.55,x+cw,y+ch*.55)
            o=z.difference(p).area/z.area
            if o>.35:continue
            h=sum(fur[q].intersection(z).length for q in F.ftree.query(z))
            sc=o*2500+h*1.3-min(60,r['p'].boundary.distance(Point(x,y)))*.8
            if best is None or sc<best[0]:best=(sc,x,y)
    if not best:c=r['p'].representative_point();best=(0,c.x,c.y)
    _,x,y=best;cv.text(x,y+2/K,nm,sz,INK);cv.text(x,y-(sz*1.02)/K+1/K,a,sz*.9,(.47,.43,.38));return x,y
def px(p):return [int(round((p[0]-OX)*K)),int(round((OY-p[1])*K))]
def save(sf,path,q):
    a=np.frombuffer(sf.get_data(),np.uint8).reshape(sf.get_height(),sf.get_stride()//4,4)[:,:sf.get_width(),:3];cv2.imwrite(path,a,[cv2.IMWRITE_WEBP_QUALITY,q]);return a

from shapely.ops import polylabel
from shapely.strtree import STRtree
def ushape(F,uid):
    rs=[r for r in F.rooms if r['u']==uid];g=unary_union([r['p'] for r in rs])
    for d in(9,16,24,34):
        z=close(g,d).buffer(3,join_style=2)
        if z.geom_type=='Polygon':break
    if z.geom_type!='Polygon':z=max(polys(z),key=lambda q:q.area)
    z=Polygon(z.exterior).simplify(7);return z,rs
def pick(z):
    p=z if z.geom_type=='Polygon' else max(polys(z),key=lambda q:q.area);return polylabel(p,5)
def terr(F,uid):return [r for r in F.rooms if r['out'] and r['own'] and r['near'][0]==uid]
