
import sys;sys.path.insert(0,'/home/claude/dwg')
from gen import *
import os
D=sys.argv[1];os.makedirs(D+'/lokale',exist_ok=True);meta={}
for fl in range(1,8):
    F=Floor(fl)
    save(draw(F,Cv(0,0,W,H,1)).s,f'{D}/pietro-{fl}.webp',90)
    fur=[LineString(p) for t,nm,l,k,p in F.G if (t in FURN or t in('A-DOOR','A-DOOR-FRAM')) and k=='L' and len(p)>1 and 2500<p[0][0]<5656]
    F.ftree=STRtree(fur)
    for u in UN:
        if fl not in u['levels']:continue
        z,rs=ushape(F,u['id']);tr=terr(F,u['id'])
        b=unary_union([z]).bounds;m=30
        # kadr: mieszkanie + jego loggie (tarasy przycinamy)
        lb=unary_union([z]+[r['p'] for r in tr if r['n']=='LOGGIA' or r['a']<16]).bounds
        x0,y0=px((lb[0],lb[3]));x1,y1=px((lb[2],lb[1]));m=100 if any(r['a']>16 for r in tr) else 30
        x0=max(0,x0-m);y0=max(0,y0-m);x1=min(W,x1+m);y1=min(H,y1+m);cr=[x0,y0,x1-x0,y1-y0]
        cv=draw(F,Cv(*cr,3),True)
        # przygaszenie sąsiadów
        fr=box((x0-5)/K+OX,OY-(y1+5)/K,(x1+5)/K+OX,OY-(y0-5)/K)
        mine=unary_union([z.buffer(24,join_style=2)]+[r['p'].buffer(6,join_style=2) for r in tr])
        cv.fill(fr.difference(mine),(*PAPER,.72))
        lab={}
        for r in sorted(rs,key=lambda r:-r['a']):
            if r['nr'] in lab:continue
            lab[r['nr']]=1;label(F,cv,r,fur)
        vis=fr.buffer(-20)
        for r in tr:
            q=r['p'].intersection(vis)
            if q.area<9000:continue
            c=pick(q.buffer(-6));nm={'LOGGIA':'Loggia','TARAS':'Taras'}.get(r['n'],'Taras zielony');cv.text(c.x,c.y,nm,10,INK);cv.text(c.x,c.y-10.5/K,('%.2f'%{61.9:61.89,39.92:39.91}.get(round(r['a'],2),round(r['a'],2))).replace('.',',')+' m²',9,(.33,.27,.2))
        a=save(cv.s,f"{D}/lokale/{u['id']}-{fl}.webp",90)
        cv2.imwrite(f"{D}/lokale/{u['id']}-{fl}-sm.webp",cv2.resize(a,(int(round(a.shape[1]/5)),int(round(a.shape[0]/5))),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,88])
        sal=max([r for r in rs],key=lambda r:r['a']);c=pick(sal['p'])
        e=meta.setdefault(u['id'],{'shape':{},'label':{},'crop':{}})
        e['shape'][str(fl)]=[px(p) for p in list(z.exterior.coords)[:-1]];e['label'][str(fl)]=px((c.x,c.y));e['crop'][str(fl)]=cr
        e.setdefault('terr',[]).extend([[r['n'],round(r['a'],2)] for r in tr])
    print(fl,flush=True)
json.dump(meta,open(D+'/meta.json','w'))
