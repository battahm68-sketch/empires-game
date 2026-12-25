// Deterministic formation choreography helpers shared by the battle viewer and tests.
export const BATTLE_PHASES = Object.freeze(['approach','engage','clash','resolve']);
export function phaseMotion(phase){
  if(phase==='approach') return 'walk';
  if(phase==='engage'||phase==='clash') return 'combat';
  return 'idle';
}
export function phaseCenter(side,phase,progress=1){
  const start=side*7;
  const end=side*(phase==='approach'?5.6:phase==='engage'?3.9:phase==='clash'?2.6:2.6);
  return start+(end-start)*Math.max(0,Math.min(1,progress));
}
export function soldierStagger(index,side){
  return (((index*7 + (side>0?3:0))%9)/9)*0.42;
}
// Rank-aware contact keeps rear ranks behind the front while allowing a readable clash.
export function engagementMotion(time,index,rank=0,side=-1,phase='engage'){
  const safeRank=Math.max(0,Math.min(8,Number(rank)||0));
  const phaseScale=phase==='clash'?1:phase==='engage'?.48:0;
  const pulse=.5+.5*Math.sin(time*4.4+index*.91+(side>0?Math.PI:0));
  const lunge=phaseScale*(.08+ pulse*.22)/(1+safeRank*.16);
  const lateral=phase==='clash'?Math.sin(time*2.1+index*.67)*.035:0;
  return {localX:lunge,localZ:lateral,rotationY:side<0?0:Math.PI,lunge};
}
export function combatSway(time,index,side){
  const p=time*5.2+index*.73+(side>0?Math.PI:0);
  return {z:Math.sin(p)*.11,x:Math.cos(p*.7)*.045,rotationY:side<0?0:Math.PI};
}

// Stage 104: separate the front contact line from supporting and reserve ranks.
export function rankContactState(rank=0,phase='engage'){
  const r=Math.max(0,Math.min(8,Number(rank)||0));
  if(phase==='approach') return {state:'advancing',motionScale:0,holdDistance:0};
  if(r===0) return {state:'frontline',motionScale:1,holdDistance:0};
  if(r===1) return {state:'support',motionScale:.32,holdDistance:.42};
  return {state:'reserve',motionScale:0,holdDistance:.82+Math.min(4,r-2)*.12};
}
export function rankAwareContactMotion(time,index,rank=0,side=-1,phase='engage'){
  const state=rankContactState(rank,phase);
  const raw=engagementMotion(time,index,rank,side,phase);
  const brace=state.state==='reserve'?Math.sin(time*2.8+index*.6)*.012:0;
  return {...raw,localX:raw.localX*state.motionScale,localZ:raw.localZ*(state.state==='frontline'?1:.35)+brace,contactState:state.state,holdDistance:state.holdDistance};
}


// Stage 105: successive ranks close the frontline gap after casualties.
// Only a continuous chain of fallen ranks ahead can promote a soldier.
export function frontlineReplacementState(rank=0,fallenRanks=[]){
  const r=Math.max(0,Math.min(8,Number(rank)||0));
  const fallen=new Set((Array.isArray(fallenRanks)?fallenRanks:[]).map(x=>Math.max(0,Math.min(8,Number(x)||0))));
  let vacancies=0;
  for(let i=0;i<r;i++){if(fallen.has(i)) vacancies++; else break;}
  const effectiveRank=Math.max(0,r-vacancies);
  return {originalRank:r,effectiveRank,vacancies,state:effectiveRank===0?'replacement-frontline':effectiveRank===1?'replacement-support':'reserve',advance:vacancies>0,advanceDistance:vacancies*.46};
}
export function replacementRankMotion(time,index,rank=0,fallenRanks=[],side=-1,phase='clash'){
  const succession=frontlineReplacementState(rank,fallenRanks);
  const motion=rankAwareContactMotion(time,index,succession.effectiveRank,side,phase);
  const settle=succession.advanceDistance*(.82+.18*Math.sin(time*2.2+index*.37));
  return {...motion,...succession,localZ:motion.localZ,localX:motion.localX,advanceDistance:settle,contactState:succession.state};
}
