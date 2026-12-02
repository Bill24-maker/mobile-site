import test from 'node:test';import assert from 'node:assert/strict';import {createGame,move,attack,tick,skill,selectNext,answerQuiz} from '../src/logic.mjs';
const make=()=>createGame(['guardian','crystal','hygiene']);
test('three distinct heroes and three enemies',()=>{const g=make();assert.equal(g.allies.length,3);assert.equal(g.enemies.length,3);assert.throws(()=>createGame(['guardian','guardian','hygiene']));assert.throws(()=>createGame(['guardian','crystal','unknown']));});
test('movement clamps to arena and rejects NaN',()=>{const g=make();move(g,100,-100);assert.deepEqual(g.allies[0].target,{x:9,z:-6});move(g,NaN,0);assert.equal(g.allies[0].target.x,9);tick(g,.1);assert.ok(g.allies[0].x>-6);});
test('attack selects a live enemy',()=>{const g=make();attack(g,'e0');assert.equal(g.allies[0].target.id,'e0');});
test('support heals and observes cooldown',()=>{const g=make();g.active=2;g.allies[0].hp=50;assert.equal(skill(g),true);assert.equal(g.allies[0].hp,80);assert.equal(skill(g),false);});
test('switch skips defeated heroes',()=>{const g=make();g.allies[1].hp=0;selectNext(g);assert.equal(g.active,2);});
test('victory opens quiz and correct answer wins',()=>{const g=make();for(const e of g.enemies)e.hp=0;tick(g,.1);assert.equal(g.phase,'quiz');assert.equal(answerQuiz(g,'b'),true);assert.equal(g.phase,'won');});
test('defeat prevents further movement',()=>{const g=make();for(const a of g.allies)a.hp=0;tick(g,.1);assert.equal(g.phase,'lost');move(g,0,0);assert.equal(g.allies[0].target,null);});
