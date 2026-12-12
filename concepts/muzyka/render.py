from lib import *
rng=np.random.default_rng(7)
def bank(k,keep=None):
    out=[]
    for p in sorted(glob.glob('wav/%s/*.wav'%k)):
        if keep and not any(p.endswith(x) for x in keep): continue
        d=load(p); out.append((float(midi(f0(d))),d))
    return out
B={k:bank(k) for k in ['harp','psaltery','recorder','cello']}
B['bell']=bank('bells',['chimes_D1.wav'])
DR={os.path.basename(p)[:-4]:load(p) for p in glob.glob('wav/drum/*.wav')}
class Mix:
    def __init__(s,secs): s.d=np.zeros((int(SR*secs),2),np.float32); s.w=np.zeros_like(s.d)
    def put(s,x,t,vol,pan=0,wet=.3):
        i=int(t*SR); x=x[:max(0,len(s.d)-i)]*vol
        st=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1).astype(np.float32)
        s.d[i:i+len(x)]+=st; s.w[i:i+len(x)]+=st*wet
    def note(s,inst,m,t,dur,vol,pan=0,wet=.35,att=.01,rel=.4):
        base,d=min(B[inst],key=lambda b:abs(b[0]-m))
        r=2**((m-base)/12); n=int(min((dur+rel)*SR,(len(d)-1)/r))
        x=np.interp(np.arange(n)*r,np.arange(len(d)),d).astype(np.float32)
        e=np.ones(n,np.float32); a=min(n,int(att*SR)); q=min(n,int(rel*SR))
        e[:a]*=np.linspace(0,1,a); e[n-q:]*=np.linspace(1,0,q)
        s.put(x*e,t,vol,pan,wet)
    def drum(s,name,t,vol,pan=0): s.put(DR[name],t,vol,pan,.2)
    def save(s,path):
        n=SR*3; ir=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR*2.6)[:,None]
        k=np.exp(-np.arange(24)/5); k/=k.sum()
        out=s.d.copy()
        for c in (0,1):
            h=np.convolve(ir[:,c],k,'same'); h/=np.sqrt((h**2).sum())
            L=1<<int(np.ceil(np.log2(len(s.w)+n)))
            out[:,c]+=np.fft.irfft(np.fft.rfft(s.w[:,c],L)*np.fft.rfft(h,L),L)[:len(out)]*.55
        f=int(SR*2); out[-f:]*=np.linspace(1,0,f)[:,None]
        out*=0.89/np.abs(out).max()
        w=wave.open(path,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype(np.int16).tobytes())
        print(path,round(len(out)/SR),'s rms',round(float(20*np.log10(np.sqrt((out**2).mean()))),1))
# ---- odglosy swiata (ciche, syntetyczne, jak w grze)
def wind(m,a,b,vol):
    n=int((b-a)*SR); x=np.fft.rfft(rng.standard_normal(n)); f=np.fft.rfftfreq(n,1/SR)
    x*=1/(1+(f/320)**2); x[f<60]=0; y=np.fft.irfft(x,n); y/=np.abs(y).max()
    y*=(0.6+0.4*np.sin(np.arange(n)/SR*0.7))*np.minimum(1,np.minimum(np.arange(n),n-np.arange(n))/(SR*2))
    m.put(y.astype(np.float32),a,vol,0,.1)
def bird(m,t,pan):
    f0_=rng.uniform(2600,3800)
    for i in range(int(rng.integers(2,5))):
        n=int(.07*SR); u=np.arange(n)/n; fr=f0_*(1+0.25*np.sin(u*np.pi)+0.1*i)
        m.put((np.sin(2*np.pi*np.cumsum(fr)/SR)*np.sin(u*np.pi)**2).astype(np.float32),t+i*.11,.03,pan,.6)
def cricket(m,a,b,pan):
    t=a
    while t<b:
        for i in range(3):
            n=int(.025*SR); m.put((np.sin(2*np.pi*4300*np.arange(n)/SR)*np.hanning(n)).astype(np.float32),t+i*.04,.012,pan,.4)
        t+=rng.uniform(.6,1.1)
CH={'D':[50,57,62,66],'G':[43,55,59,62],'A':[45,57,62,64],'C':[48,55,60,64],'Dm':[50,57,62,65],'F':[41,53,57,60],'Am':[45,57,60,64]}
# ---- A: Piesn Hollowmere
TH=[[(69,1),(74,1.5),(76,.5)],[(78,2),(76,1)],[(74,1),(71,1),(67,1)],[(69,3)],
    [(69,1),(74,1.5),(76,.5)],[(78,1),(79,1),(81,1)],[(79,1),(76,1),(72,1)],[(74,3)]]
HA=['D','D','G','A','D','D','C','D']
m=Mix(78)
def harpbar(t,ch,beat,vol):
    c=CH[ch]
    for i,p in enumerate([c[0],c[1],c[2],c[3],c[2],c[1]]):
        m.note('harp',p,t+i*beat/2+rng.uniform(0,.012),2.2,vol*(1.25 if i==0 else 1),.25,rel=.8)
beat=60/84; bar=3*beat; t=.4
for ch in ['D','C']: harpbar(t,ch,beat,.2); t+=bar
for rep in range(2):
    for i,(mel,ch) in enumerate(zip(TH,HA)):
        harpbar(t,ch,beat,.19)
        if rep==1: m.note('cello',CH[ch][0],t,bar,.17,-.3,att=.35,rel=.7)
        u=t
        for p,l in mel:
            m.note('recorder',p,u+rng.uniform(0,.015),l*beat*.95,.2,-.1,att=.04,rel=.18); u+=l*beat
        t+=bar
for p in CH['D']: m.note('harp',p+12,t+(p%7)*.03,4,.18,.2,rel=1.5)
day_end=t+3
wind(m,day_end-2,day_end+8,.05)
for _ in range(9): bird(m,day_end+rng.uniform(0,6),rng.uniform(-.8,.8))
beat=60/60; bar=3*beat; t=day_end+6.5
cricket(m,t-2,77,.6); wind(m,t-1,77,.035)
for i,(mel,ch) in enumerate(zip(TH[:4]+TH[6:],['Dm','Dm','G','Am','C','Dm'])):
    m.note('harp',CH[ch][0],t,3,.2,.3,rel=1.2); m.note('harp',CH[ch][2],t+beat*1.5,2.5,.11,.3,rel=1.2)
    m.note('cello',CH[ch][0]-12 if CH[ch][0]>47 else CH[ch][0],t,bar,.09,-.4,att=.8,rel=1)
    u=t
    for p,l in mel:
        p={78:77,66:65}.get(p,p)-12
        m.note('cello',p,u,l*beat,.26,0,att=.12,rel=.35,wet=.5); u+=l*beat
    t+=bar
m.d=m.d[:int((t+4)*SR)]; m.w=m.w[:len(m.d)]
m.save('A.wav')
# ---- B: Godziny miasta
m=Mix(84)
# swit
wind(m,0,24,.05)
for _ in range(14): bird(m,rng.uniform(.3,19),rng.uniform(-.8,.8))
for t in (1.0,4.2): m.note('bell',62,t,6,.2,.35,wet=.8,rel=2)
m.note('cello',50,5,16,.09,-.3,att=3,rel=3); m.note('cello',57,8,13,.07,-.1,att=3,rel=3)
for start,ph in [(7,[(74,0),(78,.35),(81,.7),(83,1.4),(81,2.1)]),(12.5,[(81,0),(78,.5),(76,1.0),(78,1.7),(74,2.4)]),(18,[(74,0),(76,.4),(81,.9),(86,1.7)])]:
    for p,dt in ph: m.note('psaltery',p,start+dt,2.5,.17,.2,wet=.55,rel=1)
# poludnie przy kuzni, 6/8
e=.21; t=24.0; chords=['D','D','C','D','G','D','C','D','D','D','C','D','G','D','A','D','D','D']
def anvil(t):
    n=int(.5*SR); x=np.arange(n)/SR
    y=sum(a*np.sin(2*np.pi*f*x)*np.exp(-x*d) for f,a,d in [(1180,1,11),(2730,.6,16),(4410,.35,24)])
    m.put(y.astype(np.float32),t,.035,-.6,.5)
for i,ch in enumerate(chords):
    c=CH[ch]
    m.drum('HDrumL_Hit_v2_rr1_Sum',t,.3,-.2); m.drum('HDrumS_HitMuted_v2_rr%d_Sum'%(i%2+1),t+2*e,.14,.1)
    m.drum('HDrumL_HitMuted_v2_rr1_Sum',t+3*e,.22,-.2); m.drum('HDrumS_HitMuted_v2_rr1_Sum',t+5*e,.13,.1)
    if i>=2:
        for j,p in enumerate([c[0],c[2],c[1],c[3],c[2],c[1]]): m.note('harp',p+(12 if j else 0),t+j*e,1.2,.14,.25,rel=.5)
    if i%2==0 and i>=1: anvil(t); anvil(t+3*e)
    if i%4==3 or (i%4==0 and i>=8):
        for j,p in enumerate([c[2]+12,c[3]+12,c[2]+19]): m.note('psaltery',p,t+j*2*e,1,.13,-.1,rel=.4)
    t+=6*e
dusk=t+1.5
wind(m,dusk-3,83,.04); cricket(m,dusk+4,82,.55)
for t_ in (dusk,dusk+3.6): m.note('bell',57,t_,7,.18,.35,wet=.8,rel=2.5)
u=dusk+4
for p,l in [(62,2),(69,3),(67,1.5),(65,1.5),(64,3),(60,2),(62,5)]:
    m.note('cello',p,u,l,.24,-.1,att=.25,rel=.8,wet=.55); u+=l
for k,p in enumerate([50,57,53,60,48,55,50,57]): m.note('harp',p,dusk+4+k*2.3,3,.15,.3,wet=.55,rel=1.5)
m.d=m.d[:int(min(84,u+4)*SR)]; m.w=m.w[:len(m.d)]
m.save('B.wav')
