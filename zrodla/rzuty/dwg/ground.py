import sys;sys.path.insert(0,'/home/claude/dwg')
import gen;from gen import *
D=sys.argv[1]
def shift(fl,dx):
    n=101+fl;G,pat,R,T,DR=pickle.load(open(f'{n}.pkl','rb'));f=lambda p:[(x-dx,y) for x,y in p]
    pickle.dump(([(t,nm,l,k,f(p)) for t,nm,l,k,p in G],[(a,b,f(h)) for a,b,h in pat],[(d,f(g),z) for d,g,z in R],[(t,x-dx,y) for t,x,y in T],[(nm,x-dx,y,r) for nm,x,y,r in DR]),open('tmp.pkl','wb'))
_o=open
meta={}
for fl,dx in((0,0),(-1,1177)):
    shift(fl,dx)
    import builtins
    gen.open=lambda p,*a,_n=f'/home/claude/dwg/{101+fl}.pkl':_o('/home/claude/dwg/tmp.pkl' if p==_n else p,*a)
    F=Floor(fl)
    F.rooms=[r for r in F.rooms if r['p'].centroid.x<5700]
    for r in F.rooms:r['com']=r['n'] in('HOL','KLATKA SCHODOWA') or r['n'].startswith('PRZEDS')
    F.ind=unary_union([r['p'] for r in F.rooms]);
    # skrzynki zamykajace – sciany zewnetrzne z kreskowania
    F.walls=F.walls.intersection(box(2440,-8080,5740,-4060))
    cv=Cv(0,0,W,H,1);draw(F,cv)
    park={}
    for t,nm,l,k,p in F.G:
        if k=='L' and nm and t in('C-PRKG','C-PRKG-HDLN'):cv.line(p,LINE,.6)
        if k=='L' and nm and t in('S-STRS',):cv.line(p,LINE,.6)
        if fl==0 and nm and k=='L' and t in('I-FURN','A-DETL-MBND') and 'Skrzynka' not in nm:cv.line(p,LINE,.5)
    E,B,L=load(101+fl);boxes=[]
    for e in E:
        if e['type']=='INSERT' and e['layer'] in('C-PRKG','C-PRKG-HDLN'):
            q=[a for t,nm,l,k,p in walk([e],B) if k=='L' for a in p]
            xs=[a[0]-dx for a in q];ys=[a[1] for a in q]
            if xs and max(xs)<5760:boxes.append((e['name'][:30],min(xs),min(ys),max(xs),max(ys)))
    tags=[(e['text'].split(';')[-1].strip('}'),e['insertionPoint']['x']-dx,e['insertionPoint']['y']) for e in E if e['type']=='MTEXT' and e['layer']=='C-PRKG-IDEN']
    meta[fl]={'boxes':[(n,*px((a,d)),*px((c,b))) for n,a,b,c,d in boxes],'tags':[(t,*px((x,y))) for t,x,y in tags],'rooms':[(r['n'],r['k'],round(r['a'],2),px((r['p'].centroid.x,r['p'].centroid.y))) for r in F.rooms],
      'U':{r['k']:[px(p) for p in list(Polygon(close(r['p'],10).buffer(4,join_style=2).exterior).simplify(8).exterior.coords)[:-1]] for r in F.rooms if r['k'].startswith('U.')}}
    save(cv.s,f'{D}/pietro-{fl}.webp',90);cv.s.write_to_png(f'/home/claude/out/f{fl}.png')
json.dump(meta,_o(D+'/ground.json','w'),ensure_ascii=False)
for k,v in meta.items():print(k,v['boxes'],v['tags'],v['U'])
