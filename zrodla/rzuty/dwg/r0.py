import sys,pickle;from lib import *
import cairocffi as C
for n in range(100,109):
    E,B,L=load(n)
    G=[(t,nm,l,k,p) for t,nm,l,k,p in walk(E,B)]
    pat=[]
    for e in E:
        if e['type']=='HATCH':pat+= [(e['layer'],e.get('patternName'),h) for h in hatch(e)]
    R=[]
    for e in E:
        if e['layer']=='A-AREA-BNDY':
            x=xstr(e);g=geom(e)[0]
            d={x[i]:x[i+1] for i in range(0,len(x)-1,2)}
            R.append((d,g,e.get('flag')))
    T=[(e.get('text','').split(';')[-1],e['insertionPoint']['x'],e['insertionPoint']['y']) for e in E if e['type']=='MTEXT' and e['layer']=='A-AREA-IDEN']
    DR=[(e['name'],e['insertionPoint']['x'],e['insertionPoint']['y'],e['rotation']) for e in E if e['type']=='INSERT' and ('Drzwi_' in e['name'] or 'Drzwiczki' in e['name'])]
    pickle.dump((G,pat,R,T,DR),open(f'{n}.pkl','wb'))
    import collections
    print(n,len(G),collections.Counter((a,b) for a,b,_ in pat).most_common(14))
    # extents grid
    w=[p for t,nm,l,k,p in G if t=='A-WALL' for p in p]
    print(' ',min(a for a,b in w),max(a for a,b in w),min(b for a,b in w),max(b for a,b in w))
