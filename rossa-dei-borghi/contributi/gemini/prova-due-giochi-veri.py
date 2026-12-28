import asyncio,sys
sys.path.insert(0,'/home/claude/g')
import fix
import json,subprocess,http.server,socketserver,threading,functools,os,time
from playwright.async_api import async_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
class S(socketserver.ThreadingTCPServer):
    allow_reuse_address=True;daemon_threads=True;request_queue_size=128
def server():
    h=S(('127.0.0.1',8123),functools.partial(H,directory='/home/claude/g/site'));threading.Thread(target=h.serve_forever,daemon=True).start()
U='http://localhost:8123/index.html?peerHost=127.0.0.1&peerPort=9001&peerPath=/&peerSecure=0'
async def main(passi):
    server();ps=subprocess.Popen(['node','-e',"require('peer').PeerServer({port:9001,path:'/',host:'127.0.0.1'});console.log('ok');setInterval(()=>{},1e3)"],cwd='/home/claude/g/peerserver',stdout=subprocess.PIPE);ps.stdout.readline()
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch(args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--autoplay-policy=no-user-gesture-required'])
            N=int(os.environ.get('N','2'));pg={};CD={}
            t0=time.time()
            async def apri(n):
                cx=await b.new_context(viewport={'width':800,'height':450},permissions=['microphone','camera']);q=await cx.new_page();pg[n]=q;cd=await cx.new_cdp_session(q);await cd.send('Debugger.enable');CD[n]=cd;cd.on('Debugger.paused',lambda e,n=n:print(n,'FERMO IN',[(f['functionName'],f['url'].split('/')[-1][:18],f['location']['lineNumber']+1,f['location'].get('columnNumber')) for f in e['callFrames'][:8]],flush=True))
                async def rt(r):
                    a=r.request.url.split('/');await r.fulfill(body=fix.tile(int(a[-3]),int(a[-2]),int(a[-1][:-4])),content_type='image/png',headers={'access-control-allow-origin':'*'})
                await q.route('**/terrarium/**',rt)
                q.on('pageerror',lambda e:print(n,'ERR',str(e)[:300],flush=True));q.on('console',lambda m:m.type=='error' and 'ERR_FAILED' not in m.text and print(n,'CON',m.text[:300],flush=True))
                await q.add_init_script("localStorage.setItem('rossa.q2',JSON.stringify('leggera'));localStorage.setItem('rossa.avvio','0')")
                await q.goto(U,wait_until='domcontentloaded');await q.wait_for_function('window.READY===1',timeout=100000)
                await q.evaluate("(async()=>{__t.G.hold=1;await __t.gira();window.L=__t.LB;const d=()=>{const t=performance.now();let l=t;setInterval(()=>{const n=performance.now(),dt=Math.min(.12,(n-l)/1000);l=n;const k=Math.ceil(dt/.045);for(let i=0;i<k;i++){try{L.step(dt/k)}catch(e){console.error('STEP '+e.stack.slice(0,250))}}try{L.camera(dt,0)}catch(e){}try{L.mg?.passo(dt)}catch(e){console.error('MG '+e.stack.slice(0,250))}},110)};d();window.at=s=>new Promise(r=>setTimeout(r,s*1000));window.foto=()=>{L.camera(.05,0);__t.draw()};window.om=(f)=>L.omini.filter(n=>!n.via&&n!==L.io&&(!f||f(n)));window.D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)})()")
            for i in range(N): await apri('ABCD'[i])
            print('pronti',round(time.time()-t0),flush=True)
            for chi,nome,js in passi:
                q=pg[chi]
                try: r=await asyncio.wait_for(q.evaluate(js),40)
                except Exception as e:
                    r='!! '+repr(e)[:300]
                    if 'Timeout' in r:
                        await CD[chi].send('Debugger.pause');await asyncio.sleep(3);print('bloccato');return
                print(chi,nome,r if isinstance(r,str) else json.dumps(r),flush=True)
                if nome[0]!='_':
                    try: await q.screenshot(path=f'due_{nome}.jpg',type='jpeg',quality=75,timeout=20000)
                    except Exception as e:
                        print(chi,'BLOCCO dopo',nome,flush=True);await CD[chi].send('Debugger.pause');await asyncio.sleep(4);print('fine');return
                if nome=='_crea':
                    cod=r
                    for k in 'BCD'[:N-1]: print(k,'entra',await pg[k].evaluate("async c=>{await L.apriMulti();try{await __mg.rete.entraStanza(c,'Amico"+k+"',1)}catch(e){return 'NO '+e.message}__mg.chiudi();return [__mg.rete.mioNum,__mg.rete.capoNum]}",cod),flush=True)
    finally: ps.kill()
if __name__=='__main__': asyncio.run(main(json.load(open(sys.argv[1]))))
