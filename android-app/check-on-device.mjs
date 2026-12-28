// Drives the installed app through the WebView's debugger and checks that it
// plays. Run by the build after `adb forward tcp:9222 localabstract:...`.
const wait = ms => new Promise(r => setTimeout(r, ms));
let target;
for (let i = 0; i < 30 && !target; i++) {
  target = (await fetch('http://127.0.0.1:9222/json').then(r => r.json()).catch(() => [])).find(t => t.type === 'page');
  if (!target) await wait(2000);
}
if (!target) throw new Error('the app has no web page to inspect');
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((ok, no) => { socket.onopen = ok; socket.onerror = no; });
const pending = new Map(), errors = [];
let id = 0;
socket.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
  pending.get(m.id)?.(m.result);
};
// an app that has crashed or hung never answers, so give up and say so
const call = (method, params = {}) => new Promise(r => {
  const late = setTimeout(() => { console.log('::error::FAILED: the app stopped answering'); process.exit(1); }, 30000);
  pending.set(++id, result => { clearTimeout(late); r(result); });
  socket.send(JSON.stringify({ id, method, params }));
});
socket.onclose = () => { console.log('::error::FAILED: the app closed the connection'); process.exit(1); };
const run = async expression => (await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }))?.result?.value; // nothing while the page is changing
const check = (ok, what) => { console.log(`::${ok ? 'notice' : 'error'}::${ok ? 'ok' : 'FAILED'}: ${what}`); if (!ok) process.exitCode = 1; };

await call('Runtime.enable');
for (let i = 0; i < 60 && !(await run('!!window.gridwalkers')); i++) await wait(1000);
check(await run('!!window.gridwalkers'), `game loads in the app (${await run('`${location.href} ${document.readyState} ${document.querySelector("h1")?.textContent || ""}`')})`);
check(await run('!document.getElementById("bGPS").hidden'), 'GPS button is offered');
check(await run('!!window.Capacitor?.Plugins?.ScreenOrientation'), 'screen rotation is available');
await run("gridwalkers.startFight({kind:'mob',k:'hexwall',x:22,y:20})");
// a slow emulator takes a while to rotate, and the battle waits until it has
const until = async expression => { for (let i = 0; i < 60; i++) { if (await run(expression)) return true; await wait(500); } return false; };
check(await until('innerWidth > innerHeight'), 'battle turns the screen sideways');
console.log(`::notice::battle drawn ${await run("gridwalkers.deep ? 'in 3D' : 'flat'")}`);
check(await until('gridwalkers.B.t > 1'), 'battle is running');
check(errors.length === 0, `no script errors ${errors.join('; ')}`);
socket.onclose = null;
socket.close();
