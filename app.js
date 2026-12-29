'use strict';{
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),fmt=(n,d=0)=>n.toLocaleString('en-US',{maximumFractionDigits:d});
const W=Object.fromEntries(WEAPONS.map(w=>[w.id,w])),E=Object.fromEntries(ENCH.map(e=>[e.id,e]));
const RAR=['Common','Uncommon','Rare','Epic','Legendary'],UPMAX={Common:3,Uncommon:5,Rare:7,Epic:9,Legendary:11};
// Seconds per swing: estimated, and timed from video (time / hits)
const SWING={'Straight Sword':.66,Greatsword:.95,Rapier:.36},TIMED={'Straight Sword':5.09/7,Greatsword:6.05/6,Rapier:1.29/3};
// Attack speed shortens the swing itself; the small pause between swings that the video shows stays the same
const gapOf=(c,speed,tested)=>SWING[c]/(1+speed)+(tested?TIMED[c]-SWING[c]:0);
let S={w:'',up:0,en:'',mode:0,star:0,pot:0,x2:0,rk:'en',cls:'',sort:'lv',tab:0};
let tier=1,galY=0;
try{const o=JSON.parse(localStorage.getItem('aincrad-weapons')||'{}');for(const k in S)if(typeof o[k]===typeof S[k])S[k]=o[k];if(S.en&&!E[S.en])S.en=''}catch{}
const pct=p=>{const x=p*100;return(x>=10?x.toFixed(0):x>=1?x.toFixed(1):x>=.01?x.toFixed(2):x>0?x.toFixed(4):'0')+'%'};
// Damage: +5% of base per upgrade, then the enchantment.
function calc(w,up,en,mode=S.mode,star=S.star,pot=S.pot,tested=true){
 const e=E[en]?.e||{},b=Math.floor(w.atk*(1+.05*Math.min(up,UPMAX[w.r]))*100+.5)/100,hit=Math.floor(b*(1+(e.damage||0))*100+.5)/100*(1+pot/100),gap=gapOf(w.c,e.speed||0,tested);
 const sk=SKILLS.filter(s=>s.c===w.c&&s.m<=mode).map(s=>({...s,d:hit*s.x*(1+star/6)*(1+(e.skill||0)),at:0,uses:0}));
 let t=0,sw=0;const T=600;
 while(t<T){const s=sk.filter(s=>s.at<=t+1e-9&&s.d/s.dur>hit/gap).sort((a,b)=>b.d/b.dur-a.d/a.dur)[0];if(s){s.uses++;s.at=t+s.cd;t+=s.dur}else{sw++;t+=gap}}
 const parts=[['Swings',mode?sw*hit/t:hit/gap],...sk.map(s=>[s.n,s.uses*s.d/t,s.d])];
 if(e.burn)parts.push(['Burn',hit*e.burn]);if(e.poison)parts.push(['Poison',hit*e.poison]);
 return{hit,gap,parts,dps:parts.reduce((a,p)=>a+p[1],0),steal:e.steal||0}}
// Chance that one drop of this weapon carries this enchantment
const TIERS={Common:[1,0,0],Uncommon:[1,0,0],Rare:[.7,.3,0],Epic:[.7,.2,.1],Legendary:[.7,.2,.1]},tierP=(w,t)=>.1*TIERS[w.r][t-1];
const enP=(w,en)=>en?tierP(w,E[en].t)/ENCH.filter(x=>x.t===E[en].t).length:1;
// Highest enchantment tier each rarity can roll
const cap=w=>TIERS[w.r].filter(x=>x).length,limit=(w,t)=>t>cap(w)?`${w.r} weapons go up to tier ${cap(w)} enchantments.`:'';
// Kills needed, following the streak rule: every kill without a drop takes 1 off the "1 in N".
// Bosses keep one streak per item; other monsters share one streak that any drop resets.
function kills(m,id,q,mult){const P=m.drop.map(d=>d[1]),i=m.drop.findIndex(d=>d[0]===id),N=Math.max(...P)+1;
 const pr=Array.from({length:N+1},(_,k)=>{const h=P.map(x=>1/Math.max(1,x-k)),s=h.reduce((a,b)=>a+b),f=Math.min(mult,1/s);return[h[i]*f,m.boss?h[i]*f:s*f]});
 if(q){let A=1/pr[N][1],B=1-pr[N][0]*q/pr[N][1];const as=[],bs=[];as[N]=A;bs[N]=B;
  for(let k=N-1;k>=0;k--){const[p,t]=pr[k],j=Math.min(N,k+mult);as[k]=1+(1-t)*as[j];bs[k]=t-p*q+(1-t)*bs[j]}pr.avg=as[0]/(1-bs[0])}
 let st=new Float64Array(N+1),got=0,n=0,r={first:pr[0][0]*q,avg:pr.avg};st[0]=1;if(!q)return r;
 while(got<.9&&n<400000){const was=1-got,nx=new Float64Array(N+1);n++;for(let k=0;k<=N;k++){const v=st[k];if(!v)continue;const[p,t]=pr[k];got+=v*p*q;nx[0]+=v*(t-p*q);nx[Math.min(N,k+mult)]+=v*(1-t)}st=nx;if(n>8*N&&got<.9){n=Math.ceil(n+Math.log(.1/(1-got))/Math.log((1-got)/was));got=.9}}
 r.most=got>=.9?n:0;return r}
const memo={};const K=(m,id,q,x)=>memo[[m.id,id,q,x]]??=kills(m,id,q,x);

const EF={damage:'damage',skill:'skill damage',speed:'attack speed',move:'move speed',burn:'of a hit as burn each second, for 3 s',poison:'of a hit as poison each second, for 6 s',freeze:'freeze (1.5 s)',steal:'lifesteal'};
const ef=e=>Object.entries(e.e).map(([k,v])=>`${k==='burn'||k==='poison'?'':v>0?'+':'−'}${Math.round(Math.abs(v)*100)}% ${EF[k]}`).join(', ');
const full=()=>{const w=W[S.w],u=Math.min(S.up,UPMAX[w.r]);return`${S.en?E[S.en].n+' ':''}${w.n}${u?' +'+u:''}`};
const chips=(id,a,v)=>{$('#'+id).innerHTML=a.map(([k,t])=>`<button data-k="${k}" aria-pressed="${String(k)===String(v)}">${t}</button>`).join('')};
const save=()=>{try{localStorage.setItem('aincrad-weapons',JSON.stringify(S))}catch{}};
const pic=w=>`art/${w.id}.webp`;
function gallery(){const by={lv:(a,b)=>a.lv-b.lv,atk:(a,b)=>b.atk-a.atk,r:(a,b)=>RAR.indexOf(b.r)-RAR.indexOf(a.r)}[S.sort]||((a,b)=>a.lv-b.lv);
 const L=WEAPONS.filter(w=>!S.cls||w.c===S.cls).sort((a,b)=>by(a,b)||a.lv-b.lv||a.n.localeCompare(b.n));
 const card=w=>`<a class="card" href="#${w.id}" style="--c:var(--${w.r})"><span class="pic"><img src="${pic(w)}" width="640" height="640" alt="" loading="lazy"></span><span class="t"><b>${esc(w.n)}</b><span class="rar">${w.r}</span><span class="n"><span>LV <strong>${w.lv}</strong></span><span>Damage <strong>${w.atk}</strong></span></span></span></a>`;
 $('#cards').innerHTML=[[1,'Floor 1'],[2,'Floor 2']].map(([f,t])=>`<h2>${t}</h2><div class="grid">${L.filter(w=>w.f===f).map(card).join('')}</div>`).join('');
 chips('cls',[['','All'],['Straight Sword','Swords'],['Greatsword','Greatswords'],['Rapier','Rapiers']],S.cls);$('#sort').value=S.sort}
function draw(){save();const w=W[S.w],mx=UPMAX[w.r],up=Math.min(S.up,mx);
 const r=calc(w,up,S.en),est=calc(w,up,S.en,S.mode,S.star,S.pot,false),base=calc(w,0,'',S.mode,S.star,0),e=E[S.en];
 $('#nm').textContent=full();$('#meta').textContent=`${w.r} ${w.c.toLowerCase()}, LV ${w.lv}${w.f===2?', Floor 2':''}`;$('#dps').textContent=fmt(r.dps,1);$('#est').textContent=fmt(est.dps,1);
 const g=Math.round((r.dps/base.dps-1)*100);
 $('#facts').innerHTML=`<span><b>${fmt(r.hit,1)}</b> per hit</span><span><b>${fmt(1/r.gap,2)}</b> swings a second (estimated ${fmt(1/est.gap,2)})</span>${g?`<span><b>+${fmt(g)}%</b> over the plain weapon</span>`:''}${r.steal?`<span><b>${fmt(r.dps*r.steal,1)}</b> HP healed a second</span>`:''}`;
 if($('#big').dataset.w!==w.id){$('#big').src=pic(w);$('#big').dataset.w=w.id}$('#big').style.filter=`drop-shadow(0 0 ${e?20:14}px ${e?e.c:'#ffffff90'})`;
 $('#up').max=mx;$('#up').value=up;$('#upv').textContent=`+${up} of +${mx}`;$('#star').value=S.star;$('#starv').textContent=`${S.star} of 6`;$('#skset').hidden=!S.mode;
 chips('tier',[[1,'Tier 1'],[2,'Tier 2'],[3,'Tier 3']],tier);
 $('#en').innerHTML=`<button data-e="" aria-pressed="${!S.en}">None</button>`+ENCH.filter(x=>x.t===tier).map(x=>`<button data-e="${x.id}" aria-pressed="${x.id===S.en}"><i style="--c:${x.c}"></i>${x.n}</button>`).join('');
 const no=limit(w,tier);$('#ten').textContent=no;$('#ten').hidden=!no;
 $('#fx').textContent=e?`${e.n}: ${ef(e)}`:'';$('#fx').hidden=!e;
 $('#mores').textContent=[S.mode?`${S.mode} skill${S.mode>1?'s':''}`:'',S.pot?`+${S.pot}% potion`:''].filter(Boolean).join(', ')||'None';
 chips('mode',[[0,'None'],[1,'First'],[2,'First two'],[3,'All three']],S.mode);chips('pot',[[0,'None'],[10,'+10%'],[20,'+20%'],[30,'+30%']],S.pot);chips('x2',[[0,'Normal drops'],[1,'Drop x2 active']],S.x2);chips('rk',[['en','Enchantments'],['w','Weapons']],S.rk);
 chips('tab',[[0,'How to get it'],[1,'Breakdown'],[2,'Compare']],S.tab);for(const i of[0,1,2])$('#t'+i).hidden=S.tab!==i;
 if(S.tab===0)odds(w);else if(S.tab===2)rank();else{const pm=Math.max(...r.parts.map(p=>p[1]));$('#parts').innerHTML='<div>'+r.parts.map(p=>`<div class="bar"><span>${esc(p[0])}${p[2]?`<small>${fmt(p[2],1)} each use</small>`:''}</span><i><b style="width:${p[1]/pm*100}%"></b></i><span class="v">${fmt(p[1],1)}</span></div>`).join('')+'</div>'+(S.mode?'<p class="mut" style="margin-top:10px">Skills are used whenever they’re ready and beat plain swings. A skill at 0 isn’t worth pausing your swings for.</p>':'')}}
function odds(w){const e=E[S.en],q=enP(w,S.en),mult=S.x2?2:1;let o='';
 const rows=[['The weapon, any version',1],['With any enchantment',.1],['With any tier 2',tierP(w,2),'Max tier 1']];
 if(cap(w)>2)rows.push(['With any tier 3',tierP(w,3)]);
 if(e)rows.push([`${e.n} ${w.n}`,q,`Max tier ${cap(w)}`,1]);
 const src={};for(const id of w.from||[]){const m=MOBS.find(m=>m.id===id),n=m.drop.find(d=>d[0]===w.id)[1];
  const h=rows.map(([t,p,no,on],i)=>{const k=p&&K(m,w.id,p,mult);return`<tr${on?' class="on"':''}><th scope="row">${esc(t)}</th>${p?`<td>1 in ${i?fmt(1/p)+' drops':fmt(n)+' kills'}</td><td><b>${fmt(k.avg)}</b></td><td>${k.most?fmt(k.most):'400,000+'}</td>`:`<td colspan="3">${no}</td>`}</tr>`}).join('');
  (src[h]??=[]).push(m.n+(m.boss?` (${m.boss.toLowerCase()})`:''))}
 o+=Object.entries(src).map(([h,n])=>`<div class="kt"><h3>${esc(n.join(' or '))}</h3><table><thead><tr><th scope="col">What you get</th><th scope="col">Starting odds</th><th scope="col">Average kills</th><th scope="col">90% sure by</th></tr></thead><tbody>${h}</tbody></table></div>`).join('');
 const oth=[...(w.shop||[]).map(s=>`${s[0]} sells it for ${fmt(s[1])} Col.`),...(w.quest||[]).map(x=>`Reward from ${x}.`)];if(!w.from&&!oth.length)oth.push('You start the game with this one.');
 if(oth.length)o+=`<div${w.from?' class="src"':''}>${oth.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`;
 if(w.from)o+='<p class="mut">Kill counts include the streak: each kill without a drop improves the next one’s odds.</p>';
 $('#x2').hidden=!w.from;$('#odds').innerHTML=`<div style="display:grid;gap:14px">${o}</div>`}
function rank(){const w=W[S.w],sup=Math.min(S.up,UPMAX[w.r]);let L;
 if(S.rk==='en'){L=[['',null],...ENCH.map(e=>[e.id,e])].map(([id,e])=>{const q=enP(w,id);return{k:id,n:e?e.n:'No enchantment',s:e?`Tier ${e.t}`:'Plain',v:calc(w,sup,id).dps,o:id?(q?`1 in ${fmt(1/q)}`:`Max tier ${cap(w)}`):'',on:id===S.en}});$('#rkn').textContent=`Every enchantment on ${w.n} +${sup}. Uses tested DPS. The last column is the chance per dropped weapon.`}
 else{L=WEAPONS.map(x=>({k:x.id,n:x.n,s:`${x.r}, LV ${x.lv}${x.f===2?', Floor 2':''}`,v:calc(x,S.up,S.en).dps,o:`+${Math.min(S.up,UPMAX[x.r])}`,on:x.id===S.w}));$('#rkn').textContent=`Every weapon with ${S.en?E[S.en].n:'no enchantment'} at +${S.up}, or its own maximum if lower. Uses tested DPS.`}
 L.sort((a,b)=>b.v-a.v);const mx=L[0].v;
 $('#rank').innerHTML=L.map(r=>`<button class="bar rank" data-r="${r.k}" aria-pressed="${r.on}"><span>${esc(r.n)}<small>${r.s}</small></span><i><b style="width:${r.v/mx*100}%"></b></i><span class="v">${fmt(r.v,1)}</span><span class="o">${r.o}</span></button>`).join('')}
const on=(id,f)=>$('#'+id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;f(b.dataset);
 const d=b.dataset,k=Object.keys(d)[0];$('#'+id).querySelector(`[data-${k}="${d[k]}"]`)?.focus({preventScroll:true})});
function route(){const id=decodeURIComponent(location.hash.slice(1)),one=!!W[id],was=!$('#gal').hidden;
 if(one&&was)galY=scrollY;$('#gal').hidden=one;$('#one').hidden=!one;
 if(one){S.w=id;tier=S.en?E[S.en].t:1;draw();scrollTo(0,0)}else{gallery();if(!was)scrollTo(0,galY)}
 document.title=one?W[id].n+' DPS':'Weapon DPS checker'}
on('cls',d=>{S.cls=d.k;save();gallery()});$('#sort').onchange=e=>{S.sort=e.target.value;save();gallery()};
on('tier',d=>{tier=+d.k;draw()});on('tab',d=>{S.tab=+d.k;draw()});
on('en',d=>{S.en=d.e;draw()});on('mode',d=>{S.mode=+d.k;draw()});on('pot',d=>{S.pot=+d.k;draw()});on('x2',d=>{S.x2=+d.k;draw()});on('rk',d=>{S.rk=d.k;draw()});
on('rank',d=>{if(S.rk==='en'){S.en=d.r;tier=S.en?E[S.en].t:tier;draw()}else location.hash=d.r});
$('#up').oninput=e=>{S.up=+e.target.value;draw()};$('#star').oninput=e=>{S.star=+e.target.value;draw()};
addEventListener('hashchange',route);route();
// Load the newest version of the site when there is one, at most once per version
const mine=document.currentScript.src.split('v=')[1];let last=0;
async function refresh(){if(Date.now()-last<6e4)return;last=Date.now();
 try{const v=(await(await fetch(location.pathname,{cache:'reload'})).text()).match(/app\.js\?v=(\w+)/)?.[1];
  if(v&&v!==mine&&sessionStorage.getItem('v')!==v){sessionStorage.setItem('v',v);location.reload()}}catch{}}
refresh();addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
}
