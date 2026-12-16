#!/usr/bin/env python3
"""Widok Hollowmere z lotu ptaka (obiekty, mury, domy, NPC, trasy) -> docs/mapa_z_gory.png.
Wypisuje też, co stoi lub chodzi w ścianach (0 = czysto). Uruchamiaj po KAŻDEJ zmianie układu mapy:
    python3 tools/mapa_z_gory.py
Wymaga pythonowego playwright z WebKit. Sam stawia i zamyka serwer."""
import base64,json,os,functools,threading,http.server
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT))
threading.Thread(target=srv.serve_forever,daemon=True).start()
JS=r'''async()=>{
 const v=window.vaeldor,w=v.world,R=v.renderer,T=16;
 const c=document.createElement('canvas');c.width=v.world.w*16*2;c.height=v.world.h*16*2;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.scale(2,2);
 g.drawImage(w.ground,0,0);
 const MK=await import('/src/world/market.js');     // kramy dnia targowego rysowane jak obiekty
 const stalls=await Promise.all(MK.STALLS.map(async([x,y,n])=>{const im=new Image();im.src=`/assets/sprites/${n}.png`;await im.decode();return{x,y,def:{name:n,frames:[im],w:im.width,h:im.height,foot:{x:im.width>>1,y:im.height}}}}));
 for(const o of [...w.objects,...stalls].sort((a,b)=>a.y-b.y)){const d=o.def;if(/^pal_/.test(d.name))continue;g.drawImage(d.frames[0],o.x-d.foot.x,o.y-d.foot.y,d.w,d.h);}
 const box=(x,y,wd,h,col,fill)=>{g.strokeStyle=col;g.lineWidth=1.5;g.strokeRect(x,y,wd,h);if(fill){g.fillStyle=fill;g.fillRect(x,y,wd,h)}};
 for(const k of R.corners) box(k.x0*T,k.z0*T,(k.x1-k.x0)*T,(k.z1-k.z0)*T,'#ff2020','rgba(255,40,40,.25)');
 for(const s of v.gates.solids){const r=s.baseRect();box(r.x,r.y,r.w,r.h,'#404040','rgba(90,90,90,.75)')}
 const dot=(x,y,col,l)=>{g.fillStyle=col;g.beginPath();g.arc(x,y-4,4,0,7);g.fill();g.fillStyle='#fff';g.font='8px sans-serif';if(l)g.fillText(l,x+5,y-2)};
 const nj=await (await fetch('/data/npcs.json')).json(), cj=await (await fetch('/data/crowd.json')).json();
 g.lineWidth=1;g.strokeStyle='rgba(255,230,80,.8)';for(const r of cj.routes){g.beginPath();r.pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()}
 const pts=[];
 for(const [k,n] of Object.entries(nj)) for(const r of (n.routine||[])){if((r.map||'hollowmere')!=='hollowmere')continue;const l=[r.at,...((r.cycle||{}).stops||[]).map(s=>s.at)].filter(Array.isArray);for(const p of l){pts.push([k,p[0],p[1]]);dot(p[0],p[1],'#20a0ff',k)}}
 for(const a of v.gates.watch||[]) {pts.push(['warta',a.x,a.y]);dot(a.x,a.y,'#a020f0','warta')}
 for(const t of v.gates.torches) dot(t.x,t.y,'#ff9000');
 // kolizje: punkty w bryłach
 const bad=[];
 const inside=(x,y)=>{for(const k of R.corners)if(x>k.x0*T-4&&x<k.x1*T+4&&y>k.z0*T&&y<k.z1*T+2)return 'dom '+Math.round(k.x0*T)+','+Math.round(k.z1*T);for(const s of v.gates.solids){const r=s.baseRect();if(x>r.x&&x<r.x+r.w&&y>r.y&&y<r.y+r.h)return 'mur'}
   for(const o of w.objects){const b=o.baseRect&&o.baseRect();if(b&&x>b.x&&x<b.x+b.w&&y-2>b.y&&y-2<b.y+b.h&&!/^(fence|pal_)/.test(o.def.name))return o.def.name+' '+o.x+','+o.y}return null};
 for(const [k,x,y] of pts){const h=inside(x,y-1);if(h)bad.push(['npc',k,x,y,h])}
 const seg=(label,a,b)=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/6);const hit=new Set();for(let i=0;i<=n;i++){const h=inside(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n);if(h)hit.add(h)}if(hit.size)bad.push([label,a,b,[...hit]])};
 for(const r of cj.routes)for(let i=1;i<r.pts.length;i++)seg('tłum '+r.id,r.pts[i-1],r.pts[i]);
 for(const [k,n] of Object.entries(nj)) for(const r of (n.routine||[])){if((r.map||'hollowmere')!=='hollowmere'||!r.cycle)continue;const s=r.cycle.stops;let prev=s[0].at;for(const st of [...s.slice(1),s[0]]){for(const p of [...(st.via||[]),st.at]){seg('trasa '+k,prev,p);prev=p}}break}
 const tl=[];for(let i=1;i<tl.length;i++)seg('latarnik',[tl[i-1].x,tl[i-1].y+12],[tl[i].x,tl[i].y+12]);
 // obiekty nachodzące na bryłę 3D domu lub muru
 for(const o of w.objects){if(o.def.kind==='building'||/^(pal_|fence)/.test(o.def.name))continue;const h=inside(o.x,o.y-1);if(h&&!h.startsWith(o.def.name))bad.push(['obiekt',o.def.name,o.x,o.y,h])}
 return {img:c.toDataURL(),bad,corn:R.corners};
}'''
with sync_playwright() as pw:
    b=pw.webkit.launch(); p=b.new_page(viewport={'width':800,'height':500})
    p.on('pageerror',lambda e:print('ERR',e.message))
    p.goto(f'http://127.0.0.1:{srv.server_port}/?mapa=hollowmere&nowa=1&jakosc=niska&czas=12'); p.wait_for_function("window.vaeldor && window.vaeldor.world && window.vaeldor.world.ground && window.vaeldor.gates.watch", timeout=60000); p.wait_for_timeout(3000)
    r=p.evaluate(JS); open(f'{ROOT}/docs/mapa_z_gory.png','wb').write(base64.b64decode(r['img'].split(',')[1]))
    seen=set()
    for x in r['bad']:
        t=json.dumps(x,ensure_ascii=False)
        if t not in seen: seen.add(t); print(t)
    print('w ścianach:',len(seen)); b.close()
srv.shutdown()
