export const heroes = [
 {id:'guardian',name:'冷鏈守衛',role:'坦克',hp:160,damage:12,color:'#4385cd'},
 {id:'emulsion',name:'乳化騎士',role:'坦克',hp:145,damage:15,color:'#32a798'},
 {id:'crystal',name:'冰晶斬擊者',role:'輸出',hp:95,damage:28,color:'#bd7bdf'},
 {id:'mix',name:'均質槍手',role:'輸出',hp:100,damage:25,color:'#eaa14d'},
 {id:'hygiene',name:'衛生技師',role:'支援',hp:110,damage:16,color:'#8cb957'},
 {id:'texture',name:'質地工程師',role:'支援',hp:115,damage:18,color:'#d36f9e'}
];
/** @typedef {{id:string,name:string,role:string,team:string,hp:number,maxHp:number,damage:number,color:string,x:number,z:number,target:({id:string}|{x:number,z:number}|null),cooldown:number}} Unit */
/** @typedef {{allies:Unit[],enemies:Unit[],active:number,phase:string,answer:string|null}} Game */
/** @param {string[]} ids @returns {Game} */
export function createGame(ids) {
 if (!Array.isArray(ids) || ids.length!==3 || new Set(ids).size!==3 || ids.some(id=>!heroes.some(h=>h.id===id))) throw new Error('Select three distinct valid heroes.');
 const allies=ids.map((id,i)=>{const h=heroes.find(x=>x.id===id);return {...h,team:'ally',maxHp:h.hp,x:-6,z:(i-1)*3,target:null,cooldown:0};});
 const enemies=['粗大冰晶','油脂聚集','冷鏈異常'].map((name,i)=>({id:`e${i}`,name,role:'異常',team:'enemy',hp:105,maxHp:105,damage:13,color:'#cb4949',x:6,z:(i-1)*3,target:null,cooldown:0}));
 return {allies,enemies,active:0,phase:'battle',answer:null};
}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function selectNext(g){for(let i=1;i<=3;i++){const j=(g.active+i)%3;if(g.allies[j].hp>0){g.active=j;break;}}}
export function move(g,x,z){if(g.phase!=='battle'||!Number.isFinite(x)||!Number.isFinite(z))return;const a=g.allies[g.active];a.target={x:Math.max(-9,Math.min(9,x)),z:Math.max(-6,Math.min(6,z))};}
export function attack(g,id){if(g.phase!=='battle')return;const e=g.enemies.find(x=>x.id===id&&x.hp>0);if(e)g.allies[g.active].target={id:e.id};}
export function skill(g){if(g.phase!=='battle')return false;const a=g.allies[g.active];if(a.hp<=0||a.cooldown>0)return false;a.cooldown=5;if(a.role==='支援'){for(const p of g.allies)if(p.hp>0)p.hp=Math.min(p.maxHp,p.hp+30);}else{for(const e of g.enemies)if(e.hp>0&&distance(a,e)<=3.5)e.hp=Math.max(0,e.hp-a.damage*1.5);}return true;}
function approach(a,b,dt){const d=distance(a,b);if(d>0){const s=Math.min(d,3*dt);a.x+=(b.x-a.x)*s/d;a.z+=(b.z-a.z)*s/d;}}
function closest(a,others){return others.filter(o=>o.hp>0).sort((x,y)=>distance(a,x)-distance(a,y))[0];}
export function tick(g,dt){if(g.phase!=='battle'||!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,.1);for(const a of [...g.allies,...g.enemies]){a.cooldown=Math.max(0,a.cooldown-dt);if(a.hp<=0)continue;const other=a.team==='ally'?g.enemies:g.allies;const manual=a===g.allies[g.active];let t=manual?(a.target?.id?other.find(e=>e.id===a.target.id&&e.hp>0):a.target):closest(a,other);if(!t){if(manual)a.target=null;continue;}if(distance(a,t)> (t.id?1.7:.12))approach(a,t,dt);else if(t.id&&t.hp>0)t.hp=Math.max(0,t.hp-a.damage*dt);else if(manual)a.target=null;}if(g.allies.every(a=>a.hp<=0))g.phase='lost';else if(g.enemies.every(e=>e.hp<=0))g.phase='quiz';else if(g.allies[g.active].hp<=0)selectNext(g);}
export function answerQuiz(g,answer){if(g.phase!=='quiz'||!['a','b','c'].includes(answer))return false;g.answer=answer;g.phase=answer==='b'?'won':'review';return answer==='b';}
