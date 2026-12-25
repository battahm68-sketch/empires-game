
// Stage 73: foreign political influence, diplomatic pressure and economic sanctions.
function foreignState(world){world.foreignOperations ||= [];world.foreignSanctions ||= [];return {operations:world.foreignOperations,sanctions:world.foreignSanctions};}
function foreignPair(world,fromId,toId){if(!fromId||!toId||fromId===toId)throw new Error('يجب اختيار مملكتين مختلفتين');const from=findKingdom(world,fromId),to=findKingdom(world,toId);if(!from||!to)throw new Error('المملكة غير موجودة');return {from,to};}
export function getForeignPolicyStatus(world){const state=foreignState(world);return clone({operations:state.operations,sanctions:state.sanctions.map(x=>({...x,remainingDays:x.remainingDays??0})),kingdoms:world.kingdoms.map(k=>({id:k.id,name:k.name,treasury:k.treasury,stability:k.stability,legitimacy:k.legitimacy,relations:k.relations||{}}))});}
export function applyDiplomaticPressure(world,fromId,toId,leverage=1,demand='negotiate'){
 const {from,to}=foreignPair(world,fromId,toId);if(!Number.isInteger(leverage)||leverage<1||leverage>3)throw new Error('مستوى الضغط يجب أن يكون من 1 إلى 3');
 if(!['negotiate','withdraw','concession'].includes(demand))throw new Error('نوع المطالبة غير صحيح');
 const war=(world.wars||[]).some(w=>w.status==='active'&&((w.attackerId===fromId&&w.defenderId===toId)||(w.attackerId===toId&&w.defenderId===fromId)));if(war)throw new Error('لا يمكن تنفيذ ضغط دبلوماسي أثناء الحرب');
 const cost=80+leverage*60;if(from.treasury<cost)throw new Error('الخزانة لا تكفي لتغطية تكلفة الضغط الدبلوماسي');
 from.treasury-=cost;const relation=Number(from.relations?.[toId]||0);const score=leverage*18+(from.legitimacy-to.legitimacy)/5+relation/10;const accepted=score>=35;
 from.relations ||= {};to.relations ||= {};from.relations[toId]=Math.max(-100,Math.min(100,relation+(accepted?5:-10)));to.relations[fromId]=Math.max(-100,Math.min(100,Number(to.relations[fromId]||0)+(accepted?3:-8)));
 if(accepted){to.stability=Math.max(0,to.stability-1);to.foreignConcessions ||= [];to.foreignConcessions.push({fromId,demand,year:world.year});}
 else from.stability=Math.max(0,from.stability-1);
 const state=foreignState(world),record={id:`fp-${world.tick}-${state.operations.length+1}`,type:'diplomatic-pressure',fromId,toId,leverage,demand,cost,accepted,score,year:world.year,status:'resolved'};state.operations.unshift(record);
 addEvent(world,accepted?`نجح الضغط الدبلوماسي الذي مارسته ${from.name} على ${to.name} وقُبلت المطالبة.`:`فشل الضغط الدبلوماسي الذي مارسته ${from.name} على ${to.name} وتدهورت العلاقات.`,'foreign-policy');return clone(record);
}
export function covertlySupportForeignParty(world,fromId,toId,partyId,budget,secrecy=60){
 const {from,to}=foreignPair(world,fromId,toId);if(!Number.isInteger(budget)||budget<100||budget>600)throw new Error('ميزانية التدخل يجب أن تكون بين 100 و600 ذهب');if(!Number.isInteger(secrecy)||secrecy<1||secrecy>100)throw new Error('السرية يجب أن تكون من 1 إلى 100');
 if(from.treasury<budget)throw new Error('الخزانة لا تكفي لتمويل العملية');const politics=to.politics;if(!politics?.parties?.length)throw new Error('لا توجد أحزاب سياسية في المملكة المستهدفة');const party=politics.parties.find(p=>p.id===partyId);if(!party)throw new Error('الحزب المستهدف غير موجود');
 from.treasury-=budget;const detected=secrecy<30||(to.counterintelligence||0)>=90;const points=Math.max(1,Math.floor(budget/100));const previousSupport=party.support;if(!detected)party.support=Math.min(95,previousSupport+points);else{from.relations ||= {};to.relations ||= {};from.relations[toId]=Math.max(-100,(from.relations[toId]||0)-18);to.relations[fromId]=Math.max(-100,(to.relations[fromId]||0)-15);to.stability=Math.max(0,to.stability-2);}
 const state=foreignState(world),record={id:`fp-${world.tick}-${state.operations.length+1}`,type:'covert-party-funding',fromId,toId,partyId,partyName:party.name,budget,secrecy,detected,supportGained:detected?0:party.support-previousSupport,year:world.year,status:detected?'exposed':'undetected'};state.operations.unshift(record);
 addEvent(world,detected?`كُشف تدخل ${from.name} السري في السياسة الداخلية لـ ${to.name} وتوترت العلاقات.`:`وصل دعم سري من ${from.name} إلى حزب ${party.name} في ${to.name}.`,'foreign-interference');return clone(record);
}
export function imposeEconomicSanctions(world,fromId,toId,severity='light',duration=5){
 const {from,to}=foreignPair(world,fromId,toId);const levels={light:{cost:100,daily:12,stability:1},medium:{cost:180,daily:25,stability:2},severe:{cost:300,daily:45,stability:3}};const level=levels[severity];if(!level)throw new Error('درجة العقوبات غير صحيحة');if(!Number.isInteger(duration)||duration<1||duration>10)throw new Error('مدة العقوبات يجب أن تكون من 1 إلى 10 أيام');if(from.treasury<level.cost)throw new Error('الخزانة لا تكفي لفرض العقوبات');
 const alliance=(world.diplomacy||[]).some(d=>d.status==='active'&&d.type==='alliance'&&((d.from===fromId&&d.to===toId)||(d.from===toId&&d.to===fromId)));if(alliance)throw new Error('يجب إنهاء التحالف قبل فرض عقوبات اقتصادية');const state=foreignState(world);if(state.sanctions.some(x=>x.fromId===fromId&&x.toId===toId&&x.status==='active'))throw new Error('توجد عقوبات نشطة بالفعل بين المملكتين');
 from.treasury-=level.cost;const sanction={id:`san-${world.tick}-${state.sanctions.length+1}`,fromId,toId,severity,dailyTargetLoss:level.daily,dailySenderCost:Math.ceil(level.daily/4),stabilityImpact:level.stability,remainingDays:duration,initialDays:duration,status:'active',year:world.year};state.sanctions.unshift(sanction);addEvent(world,`فرضت ${from.name} عقوبات اقتصادية ${severity==='light'?'محدودة':severity==='medium'?'متوسطة':'شديدة'} على ${to.name} لمدة ${duration} أيام.`,'economic-sanctions');return clone(sanction);
}
export function liftEconomicSanctions(world,sanctionId){const state=foreignState(world);const sanction=state.sanctions.find(x=>x.id===sanctionId);if(!sanction||sanction.status!=='active')throw new Error('لا توجد عقوبات نشطة بهذا المعرف');sanction.status='lifted';sanction.remainingDays=0;const from=findKingdom(world,sanction.fromId),to=findKingdom(world,sanction.toId);from.relations ||= {};to.relations ||= {};from.relations[to.id]=Math.min(100,(from.relations[to.id]||0)+4);to.relations[from.id]=Math.min(100,(to.relations[from.id]||0)+4);addEvent(world,`رفعت ${from.name} العقوبات الاقتصادية عن ${to.name}.`,'economic-sanctions');return clone(sanction);}
export function advanceForeignPolicy(world,days=1){if(!Number.isInteger(days)||days<1||days>30)throw new Error('عدد الأيام يجب أن يكون من 1 إلى 30');const state=foreignState(world),reports=[];for(const s of state.sanctions.filter(x=>x.status==='active')){const from=findKingdom(world,s.fromId),to=findKingdom(world,s.toId);if(!from||!to){s.status='cancelled';continue;}let applied=0;for(let d=0;d<days&&s.remainingDays>0;d++){const loss=Math.min(to.treasury,s.dailyTargetLoss);to.treasury-=loss;from.treasury=Math.max(0,from.treasury-s.dailySenderCost);if((s.initialDays-s.remainingDays)%2===0)to.stability=Math.max(0,to.stability-s.stabilityImpact);s.remainingDays--;applied+=loss;}if(s.remainingDays===0){s.status='expired';addEvent(world,`انتهت العقوبات الاقتصادية التي فرضتها ${from.name} على ${to.name}.`,'economic-sanctions');}reports.push({sanctionId:s.id,targetLoss:applied,remainingDays:s.remainingDays,status:s.status});}return clone({reports,sanctions:state.sanctions});}

export const clone = value => structuredClone(value);

export function createInitialWorld() {
  return {
    tick: 0,
    year: 1200,
    fieldArmies: [],
    spyMissions: [],
    intelligenceReports: [],
    caravans: [],
    kingdoms: [
      { id:'north', name:'مملكة الشمال', ruler:'الملك ألدريك', treasury:1200, food:900, wood:700, stone:500, iron:300, taxRate:10, stability:82, legitimacy:76, population:4200, buildings:{farm:2,market:1,barracks:1}, relations:{south:15,east:5}, army:500, mapPosition:{x:80,y:100} },
      { id:'south', name:'مملكة الجنوب', ruler:'الملكة ليانا', treasury:1050, food:1100, wood:450, stone:650, iron:260, taxRate:8, stability:88, legitimacy:84, population:3900, buildings:{farm:3,market:1,barracks:1}, relations:{north:15,east:20}, army:420, mapPosition:{x:360,y:360} },
      { id:'east', name:'إمارة الشرق', ruler:'الأمير كايل', treasury:900, food:650, wood:800, stone:400, iron:380, taxRate:12, stability:68, legitimacy:62, population:3100, buildings:{farm:1,market:2,barracks:1}, relations:{north:5,south:20}, army:360, mapPosition:{x:620,y:130} }
    ],
    families: [
      {id:'house-north',kingdomId:'north',name:'آل ألدريك',members:[{id:'n1',name:'ألدريك',role:'الحاكم',age:48,alive:true,heir:false},{id:'n2',name:'إليان',role:'الأميرة',age:21,alive:true,heir:false,parentId:'n1'},{id:'n3',name:'رودريك',role:'الأمير',age:17,alive:true,heir:true,parentId:'n1'}]},
      {id:'house-south',kingdomId:'south',name:'آل ليانا',members:[{id:'s1',name:'ليانا',role:'الحاكمة',age:39,alive:true,heir:false},{id:'s2',name:'مارا',role:'الأميرة',age:16,alive:true,heir:true,parentId:'s1'}]},
      {id:'house-east',kingdomId:'east',name:'آل كايل',members:[{id:'e1',name:'كايل',role:'الحاكم',age:44,alive:true,heir:false},{id:'e2',name:'دارين',role:'الأمير',age:19,alive:true,heir:true,parentId:'e1'}]}
    ],
    wars: [],
    diplomacy: [
      {id:'d1',from:'north',to:'south',type:'trade',status:'active',turnsLeft:5},
      {id:'d2',from:'south',to:'east',type:'non_aggression',status:'active',turnsLeft:4}
    ],
    events: [{id:'ev0',year:1200,text:'بدأ عصر الممالك الثلاث.',kind:'world'}],
    aiLog: [],
    rebellions: [],
    councils: {north:{},south:{},east:{}}
  };
}

const findKingdom = (w,id) => w.kingdoms.find(k=>k.id===id);
const addEvent = (w,text,kind='politics') => w.events.unshift({id:`ev${w.tick}-${w.events.length}`,year:w.year,text,kind});

export function economySummary(k) {
  const farm = k.buildings.farm || 0, market = k.buildings.market || 0;
  const food = farm*18 - Math.ceil(k.population/500);
  const gold = Math.floor(k.population*k.taxRate/1000) + market*12;
  return {food,gold,wood:(k.buildings.lumber||0)*10,stone:(k.buildings.quarry||0)*8};
}

export function buildStructure(world, kingdomId, type) {
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  const costs={farm:{wood:90,stone:20},market:{wood:110,stone:60},barracks:{wood:130,stone:100,iron:25},lumber:{wood:70,stone:15},quarry:{wood:60,stone:35},mine:{wood:120,stone:90},workshop:{wood:100,stone:70,iron:10}};
  const c=costs[type]; if(!c) throw new Error('نوع المبنى غير معروف');
  for(const [r,n] of Object.entries(c)) if(k[r]<n) throw new Error(`موارد غير كافية: ${r}`);
  for(const [r,n] of Object.entries(c)) k[r]-=n;
  k.buildings[type]=(k.buildings[type]||0)+1;
  addEvent(world,`تم إنشاء ${type} في ${k.name}.`,'economy');
  return clone(k);
}

export function setTaxRate(world,kingdomId,rate) {
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  if(!Number.isInteger(rate)||rate<0||rate>30) throw new Error('الضريبة يجب أن تكون بين 0 و30%');
  k.taxRate=rate;
  k.stability=Math.max(0,Math.min(100,k.stability-(rate>20?4:rate>14?2:0)+(rate<8?1:0)));
  addEvent(world,`غيّرت ${k.name} معدل الضرائب إلى ${rate}%.`,'economy');
  return clone(k);
}

export function proposeDiplomacy(world,from,to,type) {
  if(!findKingdom(world,from)||!findKingdom(world,to)||from===to) throw new Error('اختيار الممالك غير صالح');
  if(!['trade','alliance','non_aggression'].includes(type)) throw new Error('نوع الاتفاق غير صالح');
  const existing=world.diplomacy.find(d=>d.status==='active'&&((d.from===from&&d.to===to)||(d.from===to&&d.to===from))&&d.type===type);
  if(existing) return clone(existing);
  const treaty={id:`d${Date.now()}-${world.diplomacy.length}`,from,to,type,status:'active',turnsLeft:6};
  world.diplomacy.push(treaty);
  const a=findKingdom(world,from),b=findKingdom(world,to);
  a.relations[to]=Math.min(100,(a.relations[to]||0)+8); b.relations[from]=Math.min(100,(b.relations[from]||0)+8);
  addEvent(world,`بدأ اتفاق ${type} بين ${a.name} و${b.name}.`,'diplomacy');
  return clone(treaty);
}

export function addFamilyMember(world,kingdomId,{name,role='فرد من العائلة',age=18}) {
  const family=world.families.find(f=>f.kingdomId===kingdomId); if(!family) throw new Error('العائلة غير موجودة');
  if(typeof name!=='string'||!name.trim()||name.length>40) throw new Error('اسم الشخصية مطلوب (حتى 40 حرفًا)');
  if(!Number.isInteger(age)||age<0||age>100) throw new Error('العمر غير صالح');
  const member={id:`${kingdomId}-${Date.now()}`,name:name.trim(),role,age,alive:true,heir:false};
  family.members.push(member); addEvent(world,`انضم ${name.trim()} إلى ${family.name}.`,'dynasty'); return clone(member);
}


export function setHeir(world, kingdomId, memberId) {
  const family=world.families.find(f=>f.kingdomId===kingdomId); if(!family) throw new Error('العائلة غير موجودة');
  const member=family.members.find(m=>m.id===memberId&&m.alive&&!m.captured); if(!member) throw new Error('الوريث غير موجود أو غير حي أو محتجز');
  if(member.age<16) throw new Error('لا يمكن تعيين وريث أصغر من 16 سنة');
  for(const m of family.members) m.heir=false;
  member.heir=true;
  addEvent(world,`تم تعيين ${member.name} وريثًا لعرش ${findKingdom(world,kingdomId).name}.`,'dynasty');
  return clone(member);
}

export function marryFamilyMembers(world, kingdomId, memberId, otherKingdomId, otherMemberId) {
  if(kingdomId===otherKingdomId) throw new Error('يجب أن يكون الزواج بين عائلتين مختلفتين');
  const aFamily=world.families.find(f=>f.kingdomId===kingdomId), bFamily=world.families.find(f=>f.kingdomId===otherKingdomId);
  if(!aFamily||!bFamily) throw new Error('إحدى العائلتين غير موجودة');
  const a=aFamily.members.find(m=>m.id===memberId&&m.alive&&!m.captured), b=bFamily.members.find(m=>m.id===otherMemberId&&m.alive&&!m.captured);
  if(!a||!b) throw new Error('الشخصية غير موجودة أو غير حية');
  if(a.age<18||b.age<18) throw new Error('يشترط أن يكون الطرفان 18 سنة أو أكثر');
  if(a.spouseId||b.spouseId) throw new Error('إحدى الشخصيتين مرتبطة بزواج بالفعل');
  a.spouseId=b.id; a.spouseName=b.name; b.spouseId=a.id; b.spouseName=a.name;
  const ka=findKingdom(world,kingdomId), kb=findKingdom(world,otherKingdomId);
  ka.relations[otherKingdomId]=Math.min(100,(ka.relations[otherKingdomId]||0)+12);
  kb.relations[kingdomId]=Math.min(100,(kb.relations[kingdomId]||0)+12);
  addEvent(world,`زواج ${a.name} من ${b.name} عزز الروابط بين ${ka.name} و${kb.name}.`,'dynasty');
  return {first:clone(a),second:clone(b)};
}

export function transferThroneToHeir(world, kingdomId) {
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  const family=world.families.find(f=>f.kingdomId===kingdomId);
  const heir=family?.members.find(m=>m.heir&&m.alive&&m.age>=16);
  if(!heir) throw new Error('لا يوجد وريث حي مؤهل؛ عيّن وريثًا أولًا');
  const previous=k.ruler;
  for(const m of family.members) if(m.role==='الحاكم'||m.role==='الحاكمة') m.role='فرد من العائلة';
  heir.role='الحاكم'; heir.heir=false;
  k.ruler=heir.name; k.legitimacy=Math.max(0,Math.min(100,k.legitimacy+5));
  addEvent(world,`انتقل العرش في ${k.name} من ${previous} إلى ${heir.name} وفق تسلسل الوراثة.`,'dynasty');
  return clone(k);
}


export function startRebellion(world, kingdomId, force = null) {
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  world.rebellions ||= [];
  const active=world.rebellions.find(r=>r.kingdomId===kingdomId&&r.status==='active');
  if(active) throw new Error('يوجد تمرد نشط بالفعل في هذه المملكة');
  if(k.stability>35) throw new Error('الاستقرار مرتفع؛ لا توجد أسباب كافية لاندلاع تمرد');
  const rebels=Number.isInteger(force)&&force>0?force:Math.max(40,Math.floor(k.population*0.025));
  const rebellion={id:`reb-${world.tick}-${kingdomId}`,kingdomId,force:rebels,status:'active',startedYear:world.year};
  world.rebellions.push(rebellion);
  k.stability=Math.max(0,k.stability-8);
  addEvent(world,`اندلع تمرد في ${k.name} بقوة تقديرية ${rebels} متمردًا.`,'rebellion');
  return clone(rebellion);
}

export function suppressRebellion(world, kingdomId) {
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  const r=(world.rebellions||[]).find(x=>x.kingdomId===kingdomId&&x.status==='active');
  if(!r) throw new Error('لا يوجد تمرد نشط في هذه المملكة');
  const cost=120;
  if(k.treasury<cost) throw new Error('الخزانة لا تكفي لتمويل حملة إخماد التمرد');
  if(k.army<r.force) throw new Error(`قوة الجيش غير كافية؛ المطلوب ${r.force} جنديًا`);
  k.treasury-=cost; k.army-=Math.ceil(r.force*0.08);
  r.status='suppressed'; r.resolvedYear=world.year;
  k.stability=Math.min(100,k.stability+18); k.legitimacy=Math.min(100,k.legitimacy+3);
  addEvent(world,`أُخمد التمرد في ${k.name} بعد حملة عسكرية.`,'rebellion');
  return clone(r);
}

export function negotiateRebellion(world, kingdomId) {
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  const r=(world.rebellions||[]).find(x=>x.kingdomId===kingdomId&&x.status==='active');
  if(!r) throw new Error('لا يوجد تمرد نشط في هذه المملكة');
  const cost=200;
  if(k.treasury<cost) throw new Error('الخزانة لا تكفي لتقديم تنازلات للمتمردين');
  k.treasury-=cost; r.status='negotiated'; r.resolvedYear=world.year;
  k.stability=Math.min(100,k.stability+12); k.legitimacy=Math.max(0,k.legitimacy-2);
  addEvent(world,`انتهى التمرد في ${k.name} بتسوية سياسية وتنازلات من التاج.`,'rebellion');
  return clone(r);
}



// مجلس المملكة: تعيين وعزل أصحاب المناصب مع أثر سنوي محدود وواضح.
export const COUNCIL_OFFICES = {
  vizier: {label:'الوزير', effect:'زيادة دخل الخزانة'},
  marshal: {label:'قائد الجيوش', effect:'تحسين الجاهزية العسكرية'},
  steward: {label:'أمين الخزانة', effect:'تقليل الهدر المالي'},
  spymaster: {label:'رئيس الجواسيس', effect:'رفع فرص كشف المؤامرات'}
};

export function appointCouncilMember(world, kingdomId, memberId, office) {
  const kingdom=findKingdom(world,kingdomId); if(!kingdom) throw new Error('المملكة غير موجودة');
  const family=world.families.find(f=>f.kingdomId===kingdomId);
  const member=family?.members.find(m=>m.id===memberId&&m.alive&&!m.captured);
  if(!member) throw new Error('عضو المجلس غير موجود أو غير حي أو محتجز');
  if(member.age<18) throw new Error('يجب أن يكون عضو المجلس بالغًا');
  if(member.role==='الحاكم'||member.role==='الحاكمة') throw new Error('لا يمكن تعيين الحاكم في منصب مجلس منفصل');
  if(!Object.hasOwn(COUNCIL_OFFICES,office)) throw new Error('منصب المجلس غير معروف');
  world.councils ||= {};
  const council=world.councils[kingdomId] ||= {};
  if(council[office] && council[office]!==memberId) throw new Error('المنصب مشغول؛ اعزل صاحبه أولًا');
  for(const [heldOffice,heldId] of Object.entries(council)) if(heldId===memberId&&heldOffice!==office) throw new Error('لا يجوز للشخص شغل أكثر من منصب واحد');
  council[office]=memberId;
  member.loyalty=Math.min(100,(member.loyalty??60)+3);
  addEvent(world,`عيّن ${kingdom.name} ${member.name} في منصب ${COUNCIL_OFFICES[office].label}.`,'council');
  return {office,label:COUNCIL_OFFICES[office].label,member:clone(member)};
}

export function dismissCouncilMember(world, kingdomId, office) {
  const kingdom=findKingdom(world,kingdomId); if(!kingdom) throw new Error('المملكة غير موجودة');
  if(!Object.hasOwn(COUNCIL_OFFICES,office)) throw new Error('منصب المجلس غير معروف');
  const council=world.councils?.[kingdomId];
  const memberId=council?.[office]; if(!memberId) throw new Error('المنصب شاغر بالفعل');
  delete council[office];
  const member=world.families.find(f=>f.kingdomId===kingdomId)?.members.find(m=>m.id===memberId);
  addEvent(world,`أقالت ${kingdom.name} ${member?.name||'أحد المسؤولين'} من منصب ${COUNCIL_OFFICES[office].label}.`,'council');
  return {office,memberId};
}

export function getCouncil(world, kingdomId) {
  const kingdom=findKingdom(world,kingdomId); if(!kingdom) throw new Error('المملكة غير موجودة');
  const family=world.families.find(f=>f.kingdomId===kingdomId);
  return Object.entries(world.councils?.[kingdomId]||{}).map(([office,memberId])=>({office,label:COUNCIL_OFFICES[office].label,member:clone(family?.members.find(m=>m.id===memberId)||null)}));
}


// ذكاء عسكري دفاعي: يقيّم التهديدات القادمة ويختار التحصين أو الهجوم المضاد.
function militaryAIState(world){world.militaryAI ||= {plans:[],lastEvaluatedTick:null};world.militaryAI.plans ||= [];return world.militaryAI;}
export function getAIMilitaryStatus(world){
 const state=militaryAIState(world);
 return clone({plans:state.plans.slice(0,40),lastEvaluatedTick:state.lastEvaluatedTick,kingdoms:world.kingdoms.map(k=>({id:k.id,name:k.name,army:k.army||0,armyUnits:armyUnitsFor(k),readiness:k.armyReadiness??50,fortification:k.fortification??50,posture:k.militaryPosture||'balanced'}))});
}
function evaluateAIMilitaryThreats(world){
 const state=militaryAIState(world);if(state.lastEvaluatedTick===world.tick)return [];
 const created=[];
 for(const kingdom of world.kingdoms){
  const threats=(world.fieldArmies||[]).filter(a=>a.targetId===kingdom.id&&a.originId!==kingdom.id&&['marching','arrived','besieging','breached'].includes(a.status));
  if(!threats.length)continue;
  const threat=threats.sort((a,b)=>(b.strength||strengthUnits(b.units||{}))-(a.strength||strengthUnits(a.units||{})))[0];
  const enemyStrength=Math.max(1,threat.strength||strengthUnits(threat.units||{infantry:threat.soldiers||0}));
  const reserve=armyUnitsFor(kingdom),ownStrength=Math.max(0,strengthUnits(reserve));
  const readiness=Math.max(0,Math.min(100,kingdom.armyReadiness??50));
  const defensiveStrength=ownStrength*(.72+readiness/250)+(kingdom.fortification??50)*1.15;
  const ratio=defensiveStrength/enemyStrength;
  const intelligence=Math.max(0,Math.min(100,kingdom.intelligenceReadiness??50));
  const alreadyAnswered=state.plans.some(p=>p.kingdomId===kingdom.id&&p.threatArmyId===threat.id&&p.status==='active');
  if(alreadyAnswered)continue;
  let plan;
  const attacker=findKingdom(world,threat.originId);
  if(ratio>=1.35&&ownStrength>=40&&kingdom.food>=20){
   const available=countUnits(reserve),sendCount=Math.min(80,Math.max(20,Math.floor(available*.18)));
   if(sendCount>=20&&attacker){
    const units={};let left=sendCount;
    for(const type of ['cavalry','archers','infantry']){const take=Math.min(reserve[type]||0,Math.floor(sendCount*(reserve[type]||0)/Math.max(1,available)));units[type]=take;left-=take;}
    for(const type of ['infantry','archers','cavalry'])if(left>0){const take=Math.min(left,(reserve[type]||0)-(units[type]||0));units[type]=(units[type]||0)+take;left-=take;}
    if(left===0&&countUnits(units)>0){
     try{const counter=dispatchFieldArmy(world,kingdom.id,attacker.id,units);const liveCounter=world.fieldArmies.find(a=>a.id===counter.id);liveCounter.mission='ai-countermarch';liveCounter.respondsToArmyId=threat.id;
      plan={id:`mai-${world.tick}-${kingdom.id}-${threat.id}`,kingdomId:kingdom.id,kingdomName:kingdom.name,threatArmyId:threat.id,enemyKingdomId:attacker.id,response:'countermarch',responseLabel:'هجوم مضاد',counterArmyId:counter.id,committed:counter.soldiers,enemyStrength,defensiveStrength,ratio,year:world.year,status:'active'};
     }catch{plan=null;}
    }
   }
  }
  if(!plan&&ratio<1.35&&ratio>=.55&&intelligence>=65&&countUnits(reserve)>=25&&['marching','arrived'].includes(threat.status)){
   threat.ambushPrepared={kingdomId:kingdom.id,kingdomName:kingdom.name,preparedTick:world.tick,intelligence,threatStrength:enemyStrength,status:'waiting-for-terrain'};
   kingdom.militaryPosture='ambush';
   plan={id:`mai-${world.tick}-${kingdom.id}-${threat.id}`,kingdomId:kingdom.id,kingdomName:kingdom.name,threatArmyId:threat.id,enemyKingdomId:attacker?.id||threat.originId,response:'ambush',responseLabel:'إعداد كمين واستدراج العدو',intelligence,enemyStrength,defensiveStrength,ratio,year:world.year,status:'active'};
  }
  if(!plan&&ratio<1.35){
   const cost=kingdom.treasury>=60?60:0;if(cost)kingdom.treasury-=cost;
   const readinessGain=cost?10:4,fortificationGain=cost?4:1;
   kingdom.armyReadiness=Math.min(100,readiness+readinessGain);kingdom.fortification=Math.min(100,(kingdom.fortification??50)+fortificationGain);kingdom.militaryPosture='defensive';
   plan={id:`mai-${world.tick}-${kingdom.id}-${threat.id}`,kingdomId:kingdom.id,kingdomName:kingdom.name,threatArmyId:threat.id,enemyKingdomId:attacker?.id||threat.originId,response:cost?'fortify':'emergency-readiness',responseLabel:cost?'تحصين الدفاعات':'رفع الجاهزية الطارئ',cost,readinessGain,fortificationGain,enemyStrength,defensiveStrength,ratio,year:world.year,status:'active'};
  }
  if(plan){state.plans.unshift(plan);created.push(plan);addEvent(world,plan.response==='countermarch'?`قررت ${kingdom.name} شن هجوم مضاد على ${attacker?.name||threat.originId} ردًا على تقدم الجيش المعادي.`:`رفعت ${kingdom.name} جاهزيتها وحصّنت دفاعاتها لمواجهة تهديد عسكري قادم.`,'ai-military');}
 }
 state.plans=state.plans.slice(0,100);state.lastEvaluatedTick=world.tick;
 return created;
}

export function runAiTurn(world) {
  world.tick++; world.year++; world.rebellions ||= [];
  const decisions=[];
  for(const k of world.kingdoms) {
    const income=economySummary(k); k.treasury+=income.gold; k.food=Math.max(0,k.food+income.food);
    const council=world.councils?.[k.id]||{};
    if(council.vizier) k.treasury+=Math.max(1,Math.floor(income.gold*0.08));
    if(council.steward) k.treasury+=5;
    if(council.marshal) k.armyReadiness=Math.min(100,(k.armyReadiness??50)+2);
    if(council.spymaster) k.intelligenceReadiness=Math.min(100,(k.intelligenceReadiness??50)+3);
    if(k.food===0) { k.stability=Math.max(0,k.stability-5); k.population=Math.max(0,k.population-25); decisions.push(`${k.name}: أزمة غذاء وخسارة سكان.`); }
    else if(k.food>150) { k.stability=Math.min(100,k.stability+1); }
    if(k.treasury>500&&k.buildings.farm<3&&k.wood>=90&&k.stone>=20) { buildStructure(world,k.id,'farm'); decisions.push(`${k.name}: الذكاء الاصطناعي استثمر في مزرعة.`); }
    if(k.taxRate>20&&k.stability<45) { k.taxRate=18; decisions.push(`${k.name}: خفّض الحاكم الضرائب لتهدئة الشعب.`); }
    if(k.stability<=25&&!world.rebellions.some(r=>r.kingdomId===k.id&&r.status==='active')) { const r=startRebellion(world,k.id); decisions.push(`${k.name}: اندلع تمرد بسبب تراجع الاستقرار (${r.force} متمردًا).`); }
  }
  const militaryDecisions=evaluateAIMilitaryThreats(world);
  decisions.push(...militaryDecisions.map(p=>`${p.kingdomName}: ${p.responseLabel} لمواجهة التهديد العسكري.`));
  for(const d of world.diplomacy) if(d.status==='active'&&--d.turnsLeft<=0) { d.status='expired'; addEvent(world,`انتهى اتفاق ${d.type}.`,'diplomacy'); }
  world.aiLog.unshift({tick:world.tick,year:world.year,decisions});
  addEvent(world,`مرّ عام جديد. ${decisions.length?decisions.join(' '):'استقرت شؤون الممالك.'}`,'world');
  return clone(world);
}


// انقلاب على الحكم: نموذج حتمي قابل للاختبار، وليس محاكاة عسكرية كاملة.
export function attemptCoup(world, kingdomId, leaderMemberId, support = 60) {
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  const family=world.families.find(f=>f.kingdomId===kingdomId);
  const leader=family?.members.find(m=>m.id===leaderMemberId&&m.alive);
  if(!leader) throw new Error('قائد الانقلاب غير موجود أو غير حي');
  if(leader.age<18) throw new Error('قائد الانقلاب يجب أن يكون بالغًا');
  if(leader.role==='الحاكم'||leader.role==='الحاكمة') throw new Error('الحاكم الحالي لا يمكنه الانقلاب على نفسه');
  if(!Number.isInteger(support)||support<1||support>100) throw new Error('الدعم يجب أن يكون بين 1 و100');
  world.coups ||= [];
  if(world.coups.some(c=>c.kingdomId===kingdomId&&c.status==='active')) throw new Error('توجد محاولة انقلاب قيد التنفيذ');
  const score=support+Math.floor((100-k.stability)*0.35)+Math.floor((100-k.legitimacy)*0.25);
  const success=score>=90;
  const coup={id:`coup-${world.tick}-${kingdomId}-${leaderMemberId}`,kingdomId,leaderId:leader.id,leaderName:leader.name,support,score,status:success?'successful':'failed',year:world.year};
  world.coups.push(coup);
  if(success){
    const former=family.members.find(m=>m.role==='الحاكم'||m.role==='الحاكمة');
    if(former){former.role='معزول عن الحكم';former.heir=false;}
    leader.role='الحاكم';leader.heir=false;
    for(const m of family.members) if(m.id!==leader.id) m.heir=false;
    k.ruler=leader.name;k.legitimacy=Math.max(0,k.legitimacy-15);k.stability=Math.max(0,k.stability-10);
    addEvent(world,`نجح انقلاب ${leader.name} واستولى على عرش ${k.name}.`,'coup');
  } else {
    k.stability=Math.max(0,k.stability-12);k.legitimacy=Math.max(0,k.legitimacy-5);
    addEvent(world,`فشلت محاولة انقلاب ${leader.name} في ${k.name} وتراجعت شرعية الحكم.`,'coup');
  }
  return clone(coup);
}


// المؤامرات والولاء: نظام سياسي قابل للاختبار مع أدلة وعواقب واضحة.
export function startIntrigue(world, kingdomId, conspiratorId, targetId, support = 50, secrecy = 50) {
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  const family=world.families.find(f=>f.kingdomId===kingdomId);
  const actor=family?.members.find(m=>m.id===conspiratorId&&m.alive);
  const target=family?.members.find(m=>m.id===targetId&&m.alive);
  if(!actor||!target||actor.id===target.id) throw new Error('أطراف المؤامرة غير صالحين');
  if(actor.age<18) throw new Error('المتآمر يجب أن يكون بالغًا');
  if(!Number.isInteger(support)||support<1||support>100||!Number.isInteger(secrecy)||secrecy<1||secrecy>100) throw new Error('الدعم والسرية يجب أن يكونا بين 1 و100');
  world.intrigues ||= [];
  if(world.intrigues.some(x=>x.kingdomId===kingdomId&&x.conspiratorId===actor.id&&x.status==='active')) throw new Error('لدى هذه الشخصية مؤامرة نشطة بالفعل');
  const plot={id:`plot-${world.tick}-${kingdomId}-${actor.id}-${world.intrigues.length}`,kingdomId,conspiratorId:actor.id,conspiratorName:actor.name,targetId:target.id,targetName:target.name,support,secrecy,status:'active',createdYear:world.year};
  world.intrigues.push(plot);
  actor.loyalty=Math.max(0,(actor.loyalty??60)-8);
  addEvent(world,`ظهرت مؤشرات على مؤامرة داخل ${k.name} تستهدف ${target.name}.`,'intrigue');
  return clone(plot);
}

export function investigateIntrigue(world, kingdomId, plotId, diligence = 60) {
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  const plot=(world.intrigues||[]).find(x=>x.id===plotId&&x.kingdomId===kingdomId&&x.status==='active');
  if(!plot) throw new Error('المؤامرة النشطة غير موجودة');
  if(!Number.isInteger(diligence)||diligence<1||diligence>100) throw new Error('قوة التحقيق يجب أن تكون بين 1 و100');
  const detection=diligence+Math.floor((100-plot.secrecy)*0.35);
  const discovered=detection>=65;
  plot.status=discovered?'exposed':'unresolved'; plot.investigation=diligence; plot.resolvedYear=world.year;
  if(discovered){
    const actor=world.families.find(f=>f.kingdomId===kingdomId)?.members.find(m=>m.id===plot.conspiratorId);
    if(actor){actor.loyalty=Math.max(0,(actor.loyalty??52)-25);actor.role='متهم بالتآمر';}
    k.stability=Math.max(0,k.stability-3);k.legitimacy=Math.min(100,k.legitimacy+2);
    addEvent(world,`كشف التحقيق مؤامرة ${plot.conspiratorName} ضد ${plot.targetName} في ${k.name}.`,'intrigue');
  } else {
    k.treasury=Math.max(0,k.treasury-30);
    addEvent(world,`لم يتمكن المحققون من إثبات المؤامرة في ${k.name}.`,'intrigue');
  }
  return clone(plot);
}

export function pledgeLoyalty(world, kingdomId, memberId, amount = 40) {
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  const member=world.families.find(f=>f.kingdomId===kingdomId)?.members.find(m=>m.id===memberId&&m.alive);
  if(!member) throw new Error('الشخصية غير موجودة أو غير حية');
  if(!Number.isInteger(amount)||amount<1||amount>100) throw new Error('قيمة الولاء غير صالحة');
  const cost=Math.ceil(amount*2);
  if(k.treasury<cost) throw new Error('الخزانة لا تكفي لتقديم المكافأة');
  k.treasury-=cost;member.loyalty=Math.min(100,(member.loyalty??60)+amount);
  addEvent(world,`عزز التاج ولاء ${member.name} بمكافأة رسمية.`,'intrigue');
  return {member:clone(member),cost};
}


// تسجيل وفاة شخصية مع انتقال تلقائي للعرش عند وفاة الحاكم.
export function recordCharacterDeath(world, kingdomId, memberId) {
  const kingdom=findKingdom(world,kingdomId); if(!kingdom) throw new Error('المملكة غير موجودة');
  const family=world.families.find(f=>f.kingdomId===kingdomId);
  const member=family?.members.find(m=>m.id===memberId);
  if(!member) throw new Error('الشخصية غير موجودة');
  if(!member.alive) throw new Error('تم تسجيل وفاة هذه الشخصية سابقًا');
  const wasRuler=member.role==='الحاكم'||member.role==='الحاكمة'||kingdom.ruler===member.name;
  member.alive=false; member.heir=false; member.deathYear=world.year;
  const council=world.councils?.[kingdomId]||{};
  for(const [office,assignedId] of Object.entries(council)) if(assignedId===memberId) delete council[office];
  let succession=null;
  if(wasRuler) {
    const designated=family.members.find(m=>m.heir&&m.alive&&m.age>=16);
    const fallback=family.members.filter(m=>m.alive&&m.age>=16&&m.id!==member.id).sort((a,b)=>b.age-a.age)[0];
    const successor=designated||fallback;
    if(successor) {
      for(const m of family.members) if(m.id!==successor.id&&(m.role==='الحاكم'||m.role==='الحاكمة')) m.role='فرد من العائلة';
      successor.role='الحاكم'; successor.heir=false; kingdom.ruler=successor.name;
      kingdom.legitimacy=Math.max(0,kingdom.legitimacy-5);
      kingdom.stability=Math.max(0,kingdom.stability-3);
      succession={status:'transferred',successorId:successor.id,successorName:successor.name,method:designated?'designated_heir':'seniority'};
      addEvent(world,`توفي ${member.name} وانتقل عرش ${kingdom.name} إلى ${successor.name}.`,'succession');
    } else {
      kingdom.ruler='مجلس وصاية مؤقت'; kingdom.legitimacy=Math.max(0,kingdom.legitimacy-15); kingdom.stability=Math.max(0,kingdom.stability-10);
      succession={status:'regency',successorId:null,successorName:null};
      addEvent(world,`توفي ${member.name} في ${kingdom.name} دون وريث مؤهل؛ تشكّل مجلس وصاية مؤقت.`,'succession');
    }
  } else addEvent(world,`توفي ${member.name} من ${family.name}.`,'dynasty');
  return {member:clone(member),wasRuler,succession};
}

// شجرة نسب مبسطة تربط الوالدين والأبناء والأزواج المسجلين.
export function getFamilyTree(world, kingdomId) {
  const family=world.families.find(f=>f.kingdomId===kingdomId); if(!family) throw new Error('العائلة غير موجودة');
  const members=family.members.map(m=>({id:m.id,name:m.name,role:m.role,age:m.age,alive:m.alive,heir:!!m.heir,parentId:m.parentId||null,spouseId:m.spouseId||null,spouseName:m.spouseName||null,children:family.members.filter(c=>c.parentId===m.id).map(c=>c.id)}));
  return {familyId:family.id,familyName:family.name,kingdomId,members};
}

// قيادة الجيش: تعيين قائد أعلى وأوامر تدريب/دفاع قابلة للتتبع.
export function appointGeneral(world, kingdomId, memberId) {
  const kingdom=findKingdom(world,kingdomId); if(!kingdom) throw new Error('المملكة غير موجودة');
  world.generals ||= {};
  for(const [kid,gid] of Object.entries(world.generals)) if(gid===memberId&&kid!==kingdomId) throw new Error('القائد معين بالفعل في مملكة أخرى');
  const family=world.families.find(f=>f.kingdomId===kingdomId);
  const member=family?.members.find(m=>m.id===memberId&&m.alive&&!m.captured);
  if(!member) throw new Error('القائد غير موجود أو غير حي أو محتجز');
  if(member.age<18) throw new Error('يجب أن يكون القائد بالغًا');
  if(member.role==='الحاكم'||member.role==='الحاكمة') throw new Error('لا يمكن تعيين الحاكم قائدًا أعلى');
  world.generals[kingdomId]=memberId;
  member.role='القائد الأعلى';
  member.loyalty=Math.min(100,(member.loyalty??60)+5);
  kingdom.armyReadiness ??= 50;
  kingdom.militaryStance ??= 'balanced';
  addEvent(world,`عُيّن ${member.name} قائدًا أعلى لجيوش ${kingdom.name}.`,'military');
  return {kingdomId,general:clone(member),armyReadiness:kingdom.armyReadiness};
}

export function issueMilitaryOrder(world, kingdomId, orderType) {
  const kingdom=findKingdom(world,kingdomId); if(!kingdom) throw new Error('المملكة غير موجودة');
  const allowed=['train','defend'];
  if(!allowed.includes(orderType)) throw new Error('الأمر العسكري غير معروف');
  world.generals ||= {};
  const generalId=world.generals[kingdomId];
  if(!generalId) throw new Error('عيّن قائدًا أعلى قبل إصدار الأوامر العسكرية');
  const general=world.families.find(f=>f.kingdomId===kingdomId)?.members.find(m=>m.id===generalId&&m.alive);
  if(!general) throw new Error('القائد الأعلى غير متاح');
  kingdom.armyReadiness ??= 50;
  if(orderType==='train') {
    if(kingdom.treasury<100||kingdom.food<80) throw new Error('الموارد غير كافية للتدريب؛ المطلوب 100 ذهب و80 طعامًا');
    kingdom.treasury-=100; kingdom.food-=80;
    const gain=general.loyalty>=80?15:10;
    kingdom.armyReadiness=Math.min(100,kingdom.armyReadiness+gain);
  } else {
    kingdom.militaryStance='defensive';
    kingdom.armyReadiness=Math.min(100,kingdom.armyReadiness+3);
  }
  world.militaryOrders ||= [];
  const order={id:`mil-${world.tick}-${kingdomId}-${world.militaryOrders.length+1}`,kingdomId,type:orderType,generalId,generalName:general.name,year:world.year,status:'completed',readinessAfter:kingdom.armyReadiness};
  world.militaryOrders.unshift(order);
  addEvent(world,orderType==='train'?`أكمل ${general.name} دورة تدريب لجيش ${kingdom.name}.`:`اتخذ جيش ${kingdom.name} وضعية دفاعية بأمر ${general.name}.`,'military');
  return clone(order);
}

export function getMilitaryStatus(world, kingdomId) {
  const kingdom=findKingdom(world,kingdomId); if(!kingdom) throw new Error('المملكة غير موجودة');
  const generalId=world.generals?.[kingdomId]||null;
  const general=world.families.find(f=>f.kingdomId===kingdomId)?.members.find(m=>m.id===generalId)||null;
  return {kingdomId,army:kingdom.army,readiness:kingdom.armyReadiness??50,stance:kingdom.militaryStance||'balanced',general:general?clone(general):null,orders:clone((world.militaryOrders||[]).filter(o=>o.kingdomId===kingdomId).slice(0,20))};
}


// تشكيلات الجيش والتجنيد: أعداد قابلة للتتبع وتكاليف موارد واضحة.
export const UNIT_RULES = {
  infantry: {label:'مشاة', gold:2, food:1, iron:0, population:1, strength:1},
  archers: {label:'رماة', gold:3, food:1, iron:1, population:1, strength:1.25},
  cavalry: {label:'فرسان', gold:7, food:3, iron:2, population:1, strength:2.2}
};

export function recruitUnits(world, kingdomId, unitType, count) {
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  const rule=UNIT_RULES[unitType];
  if(!rule) throw new Error('نوع الوحدة غير معروف');
  if(!Number.isInteger(count)||count<1||count>500) throw new Error('عدد المجندين يجب أن يكون بين 1 و500');
  if((k.buildings?.barracks||0)<1) throw new Error('يجب بناء ثكنة قبل التجنيد');
  const gold=rule.gold*count, food=rule.food*count, iron=rule.iron*count;
  if(k.treasury<gold||k.food<food||k.iron<iron||k.population<count+100)
    throw new Error('الموارد أو السكان غير كافيين للتجنيد');
  k.treasury-=gold; k.food-=food; k.iron-=iron; k.population-=count;
  k.armyUnits ||= {infantry:Math.max(0,k.army||0),archers:0,cavalry:0};
  k.armyUnits[unitType]=(k.armyUnits[unitType]||0)+count;
  k.army=(k.army||0)+count;
  world.recruitmentLog ||= [];
  const record={id:`rec-${world.tick}-${kingdomId}-${world.recruitmentLog.length+1}`,kingdomId,unitType,label:rule.label,count,gold,food,iron,year:world.year,status:'completed'};
  world.recruitmentLog.unshift(record);
  addEvent(world,`جنّدت ${k.name} عدد ${count} من وحدات ${rule.label}.`,'military');
  return clone(record);
}

export function setArmyFormation(world, kingdomId, formation) {
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  const allowed=['balanced','shield_wall','ranged_line','cavalry_flank'];
  if(!allowed.includes(formation)) throw new Error('التشكيل العسكري غير معروف');
  k.armyUnits ||= {infantry:Math.max(0,k.army||0),archers:0,cavalry:0};
  if(formation==='shield_wall'&&k.armyUnits.infantry<50) throw new Error('تشكيل جدار الدروع يحتاج إلى 50 مشاة على الأقل');
  if(formation==='ranged_line'&&k.armyUnits.archers<30) throw new Error('خط الرماة يحتاج إلى 30 رامياً على الأقل');
  if(formation==='cavalry_flank'&&k.armyUnits.cavalry<25) throw new Error('جناح الفرسان يحتاج إلى 25 فارساً على الأقل');
  k.armyFormation=formation;
  addEvent(world,`غيّر جيش ${k.name} تشكيله العسكري إلى ${formation}.`,'military');
  return {kingdomId,formation,units:clone(k.armyUnits)};
}

export function getArmyComposition(world, kingdomId) {
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  const units=k.armyUnits||{infantry:Math.max(0,k.army||0),archers:0,cavalry:0};
  const strength=Math.floor((units.infantry||0)*1+(units.archers||0)*1.25+(units.cavalry||0)*2.2);
  return {kingdomId,total:(units.infantry||0)+(units.archers||0)+(units.cavalry||0),units:clone(units),formation:k.armyFormation||'balanced',readiness:k.armyReadiness??50,combatStrength:strength,recruitment:clone((world.recruitmentLog||[]).filter(x=>x.kingdomId===kingdomId).slice(0,20))};
}


// تحريك الجيوش على خريطة استراتيجية مجردة مع إمدادات ومسافة وزمن وصول.
const positionFor = (kingdom) => kingdom.mapPosition || ({north:{x:80,y:100},south:{x:360,y:360},east:{x:620,y:130}}[kingdom.id] || {x:0,y:0});
const armyUnitsFor = (kingdom) => kingdom.armyUnits || {infantry:Math.max(0,kingdom.army||0),archers:0,cavalry:0};
const countUnits = (units) => (units.infantry||0)+(units.archers||0)+(units.cavalry||0);
const strengthUnits = (units) => Math.floor((units.infantry||0)+(units.archers||0)*1.25+(units.cavalry||0)*2.2);

const VISUAL_ARCHETYPES = {
  infantry: ['guard_stage50.glb','veteran_stage50.glb'],
  archers: ['scout_stage50.glb'],
  cavalry: ['noble_stage50.glb']
};
const VISUAL_UNIT_LABELS = {infantry:'مشاة',archers:'رماة',cavalry:'فرسان'};
export function makeVisualRoster(units, formation='balanced') {
  const total=countUnits(units);
  const sampleSize=Math.min(16,total);
  const types=['infantry','archers','cavalry'];
  const counts=types.map(type=>({type,count:units[type]||0})).filter(x=>x.count>0);
  if(!counts.length) counts.push({type:'infantry',count:sampleSize});
  const sum=counts.reduce((n,x)=>n+x.count,0);
  const slots=counts.map(x=>({...x,exact:sampleSize*x.count/sum,assigned:Math.floor(sampleSize*x.count/sum)}));
  let left=sampleSize-slots.reduce((n,x)=>n+x.assigned,0);
  slots.sort((a,b)=>(b.exact-b.assigned)-(a.exact-a.assigned));
  for(let i=0;i<left;i++) slots[i%slots.length].assigned++;
  const lineup=[];
  for(const slot of slots) for(let i=0;i<slot.assigned;i++) {
    const models=VISUAL_ARCHETYPES[slot.type];
    const model=slot.type==='infantry'?models[(i%5===4)?1:0]:models[0];
    lineup.push({unitType:slot.type,unitLabel:VISUAL_UNIT_LABELS[slot.type],model,animationIndex:slot.type==='archers'?2:slot.type==='cavalry'?1:0});
  }
  const layouts={balanced:4,shield_wall:8,ranged_line:6,cavalry_flank:4};
  const columns=layouts[formation]||4;
  const typed={infantry:lineup.filter(x=>x.unitType==='infantry'),archers:lineup.filter(x=>x.unitType==='archers'),cavalry:lineup.filter(x=>x.unitType==='cavalry')};
  const slotByTypeIndex=(type,i)=>{
    const list=typed[type],n=list.length,cols=Math.max(1,Math.min(columns,n||1));
    const row=Math.floor(i/cols),column=i%cols;
    if(formation==='shield_wall') {
      if(type==='infantry') return {rank:0,lane:column,slotX:(column-(Math.min(columns,n)-1)/2)*0.92,slotZ:row*0.92};
      if(type==='archers') return {rank:2,lane:column,slotX:(column-(Math.min(columns,n)-1)/2)*0.92,slotZ:2.0+row*.98};
      const side=i%2===0?-1:1;return {rank:1,lane:side,slotX:side*(3.2+row*.85),slotZ:.9+row*.9};
    }
    if(formation==='ranged_line') {
      if(type==='archers') return {rank:0,lane:column,slotX:(column-(Math.min(columns,n)-1)/2)*.95,slotZ:row*.9};
      if(type==='infantry') return {rank:1,lane:column,slotX:(column-(Math.min(columns,n)-1)/2)*.95,slotZ:1.15+row*.95};
      const side=i%2===0?-1:1;return {rank:2,lane:side,slotX:side*(3.1+row*.8),slotZ:2.1+row*.9};
    }
    if(formation==='cavalry_flank') {
      if(type==='cavalry') {const side=i%2===0?-1:1;return {rank:0,lane:side,slotX:side*(2.8+Math.floor(i/2)*.9),slotZ:row*.95};}
      if(type==='infantry') return {rank:1,lane:column,slotX:(column-(Math.min(columns,n)-1)/2)*.95,slotZ:1.05+row*.95};
      return {rank:2,lane:column,slotX:(column-(Math.min(columns,n)-1)/2)*.95,slotZ:2.15+row*.95};
    }
    return {rank:row,lane:column,slotX:(column-(cols-1)/2)*1.02,slotZ:row*1.02};
  };
  const typeIndexes={infantry:0,archers:0,cavalry:0};
  const roster=lineup.map((soldier,index)=>{
    const typeIndex=typeIndexes[soldier.unitType]++;
    const slot=slotByTypeIndex(soldier.unitType,typeIndex);
    const spacing=soldier.unitType==='cavalry'?1.18:1.02;
    return {...soldier,index,row:Math.max(0,Math.round(slot.slotZ/.95)),column:index%columns,formation,...slot,stepOffset:(index%4)*.13,animationIndex:soldier.unitType==='archers'?1:soldier.unitType==='cavalry'?2:0,cohesionSpacing:spacing};
  });
  // Resolve overlaps caused by mixed unit categories while retaining each unit's rank/depth.
  const placed=[];
  for(const soldier of roster){
    const minDistance=soldier.unitType==='cavalry'?1.02:.88;
    const baseX=soldier.slotX,baseZ=soldier.slotZ;
    const offsets=[0,...Array.from({length:24},(_,i)=>(i%2===0?1:-1)*(Math.floor(i/2)+1)*.32)];
    let chosen=null;
    for(const offset of offsets){
      const x=baseX+offset;
      if(placed.every(other=>Math.hypot(x-other.slotX,baseZ-other.slotZ)>=Math.max(minDistance,other.minDistance)-1e-6)){chosen={x,z:baseZ};break;}
    }
    if(!chosen){
      for(let ring=1;ring<=8&&!chosen;ring++) for(const sign of [-1,1]){
        const x=baseX+sign*ring*.42,z=baseZ+ring*.24;
        if(placed.every(other=>Math.hypot(x-other.slotX,z-other.slotZ)>=Math.max(minDistance,other.minDistance)-1e-6)){chosen={x,z};break;}
      }
    }
    chosen ||= {x:baseX,z:baseZ};
    const resolved={...soldier,slotX:chosen.x,slotZ:chosen.z,cohesionResolved:true};
    placed.push({...resolved,minDistance});
  }
  return placed;
}
export function getArmyVisualRoster(world, armyId) {
  const army=(world.fieldArmies||[]).find(x=>x.id===armyId);
  if(!army) throw new Error('الجيش الميداني غير موجود');
  const roster=army.visualRoster||makeVisualRoster(army.units||{infantry:army.soldiers||0},army.formation);
  const origin=findKingdom(world,army.originId), target=findKingdom(world,army.targetId);
  const from=positionFor(origin), to=positionFor(target);
  const progress=Math.max(0,Math.min(1,army.progress??(army.status==='arrived'?1:0)));
  return {armyId:army.id,originId:army.originId,targetId:army.targetId,status:army.status,soldiers:army.soldiers,units:clone(army.units||{}),formation:army.formation||'balanced',roster:clone(roster),models:[...new Set(roster.map(x=>x.model))],route:{from:clone(from),to:clone(to),current:{x:from.x+(to.x-from.x)*progress,y:from.y+(to.y-from.y)*progress},progress,status:army.status,remainingDays:army.daysRemaining??0,totalDays:army.travelDays??0,distanceKm:army.distanceKm??0}};
}

export function dispatchFieldArmy(world, kingdomId, targetKingdomId, units) {
  const origin=findKingdom(world,kingdomId), target=findKingdom(world,targetKingdomId);
  if(!origin||!target) throw new Error('المملكة أو الوجهة غير موجودة');
  if(kingdomId===targetKingdomId) throw new Error('لا يمكن إرسال الجيش إلى مملكته نفسها');
  if(!units||typeof units!=='object') throw new Error('حدد أعداد الوحدات المطلوبة');
  const requested={infantry:units.infantry??0,archers:units.archers??0,cavalry:units.cavalry??0};
  for(const [type,n] of Object.entries(requested)) if(!Number.isInteger(n)||n<0) throw new Error('أعداد الوحدات يجب أن تكون أعدادًا صحيحة غير سالبة');
  const soldiers=countUnits(requested); if(soldiers<1) throw new Error('يجب إرسال جندي واحد على الأقل');
  const available=armyUnitsFor(origin);
  for(const type of Object.keys(requested)) if(requested[type]> (available[type]||0)) throw new Error(`عدد ${type} المطلوب أكبر من المتاح`);
  const a=positionFor(origin), b=positionFor(target);
  const distanceKm=Math.round(Math.hypot(b.x-a.x,b.y-a.y));
  const travelDays=Math.max(1,Math.ceil(distanceKm/80));
  const dailyFood=Math.max(1,Math.ceil(soldiers/100));
  const supplyFood=dailyFood*travelDays;
  if(origin.food<supplyFood) throw new Error(`الطعام غير كافٍ للمسيرة؛ المطلوب ${supplyFood}`);
  origin.food-=supplyFood;
  for(const type of Object.keys(requested)) available[type]=(available[type]||0)-requested[type];
  origin.armyUnits=clone(available); origin.army=Math.max(0,(origin.army||0)-soldiers);
  world.fieldArmies ||= [];
  const formation=origin.armyFormation||'balanced';
  const army={id:`field-${world.tick}-${kingdomId}-${world.fieldArmies.length+1}`,kingdomId,originId:kingdomId,targetId:targetKingdomId,units:requested,soldiers,strength:strengthUnits(requested),distanceKm,travelDays,daysRemaining:travelDays,elapsedDays:0,progress:0,position:clone(a),supplyFood,dailyFood,status:'marching',createdYear:world.year,formation,visualRoster:makeVisualRoster(requested,formation)};
  world.fieldArmies.push(army);
  addEvent(world,`تحرك جيش ${origin.name} نحو ${target.name} لمسافة ${distanceKm} كم؛ الوصول المتوقع خلال ${travelDays} أيام.`,'military');
  return clone(army);
}

// Stage 114: allied kingdoms evaluate and dispatch real reinforcement contingents.
export function requestAllianceReinforcements(world, requestingArmyId, allyKingdomId, units) {
  world.fieldArmies ||= []; world.allianceSupportLog ||= [];
  const army=world.fieldArmies.find(a=>a.id===requestingArmyId);
  if(!army || !['marching','arrived'].includes(army.status)) throw new Error('الجيش الطالب غير متاح لطلب التعزيزات');
  const ally=findKingdom(world,allyKingdomId), requester=findKingdom(world,army.originId);
  if(!ally || !requester || ally.id===requester.id) throw new Error('المملكة الحليفة غير صالحة');
  const treaty=(world.diplomacy||[]).find(d=>d.status==='active'&&d.type==='alliance'&&((d.from===requester.id&&d.to===ally.id)||(d.from===ally.id&&d.to===requester.id)));
  if(!treaty) throw new Error('لا يوجد تحالف عسكري نشط بين المملكتين');
  if(!units || typeof units!=='object') throw new Error('حدد أعداد التعزيزات المطلوبة');
  const requested={infantry:units.infantry??0,archers:units.archers??0,cavalry:units.cavalry??0};
  for(const n of Object.values(requested)) if(!Number.isInteger(n)||n<0) throw new Error('أعداد التعزيزات غير صحيحة');
  const total=countUnits(requested); if(total<1) throw new Error('يجب طلب جندي واحد على الأقل');
  const available=armyUnitsFor(ally); for(const [type,n] of Object.entries(requested)) if(n>(available[type]||0)) throw new Error(`قوات ${type} غير كافية لدى الحليف`);
  const relation=Number(requester.relations?.[ally.id]??ally.relations?.[requester.id]??0);
  const willingness=Math.max(0,Math.min(100,50+Math.round(relation*.45)+(ally.stability-70)*.25));
  const accepted=willingness>=35 && total<=Math.floor(countUnits(available)*.65);
  const record={id:`ally-aid-${world.tick}-${world.allianceSupportLog.length+1}`,requestingArmyId,requesterId:requester.id,allyKingdomId:ally.id,units:requested,total,willingness,accepted,status:accepted?'approved':'refused',year:world.year};
  if(!accepted){world.allianceSupportLog.unshift(record);addEvent(world,`رفضت ${ally.name} طلب التعزيزات من ${requester.name} بسبب انخفاض الاستعداد أو محدودية القوات.`,'alliance-support');return clone(record);}
  const a=positionFor(ally),b=positionFor(findKingdom(world,army.targetId));
  const distanceKm=Math.round(Math.hypot(b.x-a.x,b.y-a.y)),travelDays=Math.max(1,Math.ceil(distanceKm/80));
  const dailyFood=Math.max(1,Math.ceil(total/100)),supplyFood=dailyFood*travelDays;
  if(ally.food<supplyFood){record.accepted=false;record.status='refused';record.reason='نقص الإمدادات الغذائية';world.allianceSupportLog.unshift(record);return clone(record);}
  ally.food-=supplyFood;for(const [type,n] of Object.entries(requested))available[type]-=n;ally.armyUnits=clone(available);ally.army=Math.max(0,(ally.army||0)-total);
  const support={id:`field-${world.tick}-${ally.id}-${world.fieldArmies.length+1}`,kingdomId:ally.id,originId:ally.id,targetId:army.targetId,units:requested,soldiers:total,strength:strengthUnits(requested),distanceKm,travelDays,daysRemaining:travelDays,elapsedDays:0,progress:0,position:clone(a),supplyFood,dailyFood,status:'marching',createdYear:world.year,formation:ally.armyFormation||'balanced',isAllianceSupport:true,supportForArmyId:army.id,allianceSupportId:record.id,visualRoster:makeVisualRoster(requested,ally.armyFormation||'balanced')};
  world.fieldArmies.push(support);record.supportArmyId=support.id;record.status='dispatched';record.travelDays=travelDays;world.allianceSupportLog.unshift(record);
  addEvent(world,`وافقت ${ally.name} على دعم ${requester.name} وأرسلت ${total} جنديًا نحو جبهة ${findKingdom(world,army.targetId).name}.`,'alliance-support');return clone(record);
}
export function getAllianceSupportStatus(world){return clone({requests:world.allianceSupportLog||[],contingents:(world.fieldArmies||[]).filter(a=>a.isAllianceSupport)});}

export function advanceMarches(world, days=1) {
  if(!Number.isInteger(days)||days<1||days>30) throw new Error('عدد أيام التقدم يجب أن يكون بين 1 و30');
  world.fieldArmies ||= [];
  const updates=[];
  for(const army of world.fieldArmies) {
    if(army.status!=='marching'&&army.status!=='relief_marching') continue;
    const elapsed=Math.min(days,army.daysRemaining);
    army.daysRemaining-=elapsed;
    army.elapsedDays=(army.elapsedDays||0)+elapsed;
    army.progress=Math.max(0,Math.min(1,army.elapsedDays/Math.max(1,army.travelDays||1)));
    const from=positionFor(findKingdom(world,army.originId)),to=positionFor(findKingdom(world,army.targetId));
    army.position={x:from.x+(to.x-from.x)*army.progress,y:from.y+(to.y-from.y)*army.progress};
    const consumed=Math.min(army.supplyFood,army.dailyFood*elapsed);
    army.supplyFood-=consumed;
    if(army.supplyFood<army.dailyFood*army.daysRemaining) {
      army.strength=Math.max(1,Math.floor(army.strength*0.97));
    }
    if(army.daysRemaining===0) {
      army.status=army.isAllianceSupport?'support-arrived':'arrived';
      army.progress=1; army.position=clone(to);
      if(army.isAllianceSupport){const parent=world.fieldArmies.find(x=>x.id===army.supportForArmyId);if(parent){parent.alliedReinforcements||=[];parent.alliedReinforcements.push({kingdomId:army.kingdomId,armyId:army.id,units:clone(army.units),soldiers:army.soldiers,status:'joined'});army.joinedBattleArmyId=parent.id;}addEvent(world,`وصلت تعزيزات ${findKingdom(world,army.originId)?.name||army.originId} وانضمت إلى الجيش الحليف.`,'alliance-support');}
      else addEvent(world,`وصل جيش ${findKingdom(world,army.originId)?.name||army.originId} إلى حدود ${findKingdom(world,army.targetId)?.name||army.targetId}.`,'military');
    }
    updates.push(clone(army));
  }
  world.tick+=1;
  return {advancedDays:days,updates,fieldArmies:clone(world.fieldArmies)};
}

const BATTLE_PLANS = {
  balanced: {label:'متوازن', infantry:1, archers:1, cavalry:1, risk:1},
  aggressive_charge: {label:'هجوم كاسح', infantry:1.02, archers:0.92, cavalry:1.24, risk:1.25},
  hold_line: {label:'ثبات الصفوف', infantry:1.2, archers:1.02, cavalry:0.86, risk:0.88},
  skirmish: {label:'مناوشة', infantry:0.9, archers:1.22, cavalry:1.04, risk:0.82}
};
function tacticalPower(units, readiness, formation='balanced', plan='balanced') {
  const tactic=BATTLE_PLANS[plan]||BATTLE_PLANS.balanced;
  const formationBonus={balanced:1,shield_wall:1.06,ranged_line:1.05,cavalry_flank:1.07}[formation]||1;
  const raw=(units.infantry||0)*tactic.infantry+(units.archers||0)*1.25*tactic.archers+(units.cavalry||0)*2.2*tactic.cavalry;
  return Math.floor(raw*formationBonus*Math.max(0,Math.min(100,readiness??50))/100);
}
// Stage 107: field commands issued by the appointed general shape the battle.
const FIELD_COMMANDS = {
  rally: {label:'إعادة تجميع الصفوف', morale:12, power:1, risk:0.9, loss:0.92},
  hold: {label:'الثبات في المواقع', morale:6, power:1.04, risk:0.78, loss:0.82},
  assault: {label:'هجوم منظم', morale:3, power:1.12, risk:1.22, loss:1.12}
};
export function getFieldCommandOptions(){return Object.entries(FIELD_COMMANDS).map(([id,c])=>({id,label:c.label,description:id==='rally'?'يرفع المعنويات ويعيد تنظيم الصفوف':id==='hold'?'يقوي الثبات ويحد من الخسائر':'يرفع قوة الهجوم مع مخاطر أعلى'}));}
export function issueFieldArmyCommand(world, armyId, commandType) {
  const army=(world.fieldArmies||[]).find(a=>a.id===armyId);
  if(!army) throw new Error('الجيش الميداني غير موجود');
  if(!['marching','arrived'].includes(army.status)) throw new Error('لا يمكن تغيير أوامر جيش غير متاح ميدانيًا');
  const command=FIELD_COMMANDS[commandType]; if(!command) throw new Error('الأمر الميداني غير معروف');
  const kingdom=findKingdom(world,army.originId); if(!kingdom) throw new Error('المملكة الأصلية غير موجودة');
  const generalId=world.generals?.[kingdom.id];
  if(!generalId) throw new Error('يجب تعيين قائد أعلى قبل إصدار أمر ميداني');
  const general=world.families.find(f=>f.kingdomId===kingdom.id)?.members.find(m=>m.id===generalId&&m.alive&&!m.captured);
  if(!general) throw new Error('القائد الأعلى غير متاح');
  army.fieldCommand={type:commandType,label:command.label,generalId,generalName:general.name,issuedYear:world.year||0,issuedTick:world.tick||0};
  addEvent(world,`أصدر ${general.name} أمر «${command.label}» للجيش ${army.id}.`,'military');
  return clone(army.fieldCommand);
}
// Stage 106: morale affects tactical power and can leave a force shaken or broken.
export function calculateBattleMorale(readiness=50, formation='balanced', losses=0, total=0, ambush=false) {
  const formationBonus={shield_wall:7,ranged_line:2,cavalry_flank:3,balanced:0}[formation]||0;
  const ready=Math.max(0,Math.min(100,Number(readiness)||0));
  const lossRatio=Math.max(0,Math.min(1,(Number(losses)||0)/Math.max(1,Number(total)||0)));
  const initial=Math.max(0,Math.min(100,50+ready*.35+formationBonus));
  const score=Math.max(0,Math.min(100,Math.round(initial-lossRatio*62-(ambush?10:0))));
  const state=score>=65?'steady':score>=38?'shaken':'broken';
  return {initial,score,state,powerFactor:Number((.82+initial/360).toFixed(3)),lossRatio:Number(lossRatio.toFixed(3))};
}

function distributeCasualties(units, totalLoss) {
  const result={infantry:0,archers:0,cavalry:0};
  const total=countUnits(units); if(!total||!totalLoss)return result;
  let left=Math.min(total,totalLoss);
  for(const type of ['infantry','archers','cavalry']) {
    const loss=Math.min(units[type]||0,Math.floor(totalLoss*(units[type]||0)/total));
    result[type]=loss; left-=loss;
  }
  for(const type of ['infantry','archers','cavalry']) if(left>0) {
    const extra=Math.min(left,(units[type]||0)-result[type]); result[type]+=extra; left-=extra;
  }
  for(const type of Object.keys(result)) units[type]=Math.max(0,(units[type]||0)-result[type]);
  return result;
}
export function getBattlePlanOptions(){return clone(Object.entries(BATTLE_PLANS).map(([id,x])=>({id,label:x.label,description:id==='aggressive_charge'?'يعزز الفرسان ويزيد المخاطر':id==='hold_line'?'يقوي المشاة ويقلل الخسائر':id==='skirmish'?'يعزز الرماة ويقلل الاشتباك المباشر':'توازن بين أنواع الوحدات'})));}

const BATTLE_TERRAINS = {
  plains:{label:'سهول',infantry:1,archers:1,cavalry:1.12,visibility:1},
  forest:{label:'غابات',infantry:1.08,archers:0.94,cavalry:0.78,visibility:0.72},
  hills:{label:'تلال',infantry:1.08,archers:1.18,cavalry:0.86,visibility:0.9},
  mountains:{label:'جبال',infantry:1.12,archers:1.1,cavalry:0.62,visibility:0.76},
  river:{label:'ضفة نهر',infantry:0.9,archers:1.05,cavalry:0.72,visibility:0.92}
};
const BATTLE_WEATHER = {
  clear:{label:'صحو',infantry:1,archers:1,cavalry:1,visibility:1},
  rain:{label:'مطر',infantry:0.96,archers:0.78,cavalry:0.86,visibility:0.82},
  fog:{label:'ضباب',infantry:0.98,archers:0.72,cavalry:0.94,visibility:0.55},
  snow:{label:'ثلوج',infantry:0.9,archers:0.86,cavalry:0.78,visibility:0.7}
};
export function getBattleEnvironmentOptions(){
 return {terrains:Object.entries(BATTLE_TERRAINS).map(([id,x])=>({id,label:x.label})),weather:Object.entries(BATTLE_WEATHER).map(([id,x])=>({id,label:x.label}))};
}
function environmentPower(units, terrain, weather) {
 const t=BATTLE_TERRAINS[terrain], w=BATTLE_WEATHER[weather];
 const visibility=weather==='fog'?0.88:1;
 return Math.floor(((units.infantry||0)*t.infantry*w.infantry+(units.archers||0)*1.25*t.archers*w.archers+(units.cavalry||0)*2.2*t.cavalry*w.cavalry)*visibility);
}

function ensureCampaignState(world){
  world.campaignHistory ||= [];
  for(const k of world.kingdoms){k.warExhaustion=Math.max(0,Math.min(100,Number(k.warExhaustion)||0));k.militaryPrestige=Math.max(0,Number(k.militaryPrestige)||0);k.borderPressure ||= {};}
  return world.campaignHistory;
}

function recordCampaignBattle(world,army,{winner,attackerLosses,defenderLosses,loot}){
  const history=ensureCampaignState(world),attacker=findKingdom(world,army.originId),defender=findKingdom(world,army.targetId);
  const won=winner===attacker.id,loser=won?defender:attacker;
  const loserLosses=won?defenderLosses:attackerLosses, winnerLosses=won?attackerLosses:defenderLosses;
  const economicCost=Math.min(loser.treasury,Math.floor(loserLosses*.18));
  const supplyCost=Math.min(loser.food,Math.ceil(loserLosses*.06));
  loser.treasury-=economicCost;loser.food-=supplyCost;
  loser.warExhaustion=Math.min(100,loser.warExhaustion+Math.max(2,Math.ceil(loserLosses/35)));
  attacker.borderPressure[defender.id]=Math.min(100,(attacker.borderPressure[defender.id]||0)+(won?8:2));
  if(won){attacker.militaryPrestige+=3;defender.stability=Math.max(0,defender.stability-2);}
  const impact={armyId:army.id,year:world.year,tick:world.tick,attackerId:attacker.id,defenderId:defender.id,winnerId:winner,loserId:loser.id,result:won?'victory':'defeat',attackerLosses,defenderLosses,economicCost,supplyCost,loot:clone(loot),prestigeGain:won?3:0,borderPressure:attacker.borderPressure[defender.id],mapPosition:clone(defender.mapPosition||{x:0,y:0}),pursuit:null};
  history.unshift(impact);if(history.length>100)history.length=100;
  army.campaignImpact=clone(impact);return impact;
}

export function getCampaignStatus(world){
  const history=ensureCampaignState(world);
  return clone({history:history.slice(0,30),kingdoms:world.kingdoms.map(k=>({id:k.id,name:k.name,treasury:k.treasury,food:k.food,warExhaustion:k.warExhaustion,militaryPrestige:k.militaryPrestige,borderPressure:k.borderPressure}))});
}

export function resolveFieldBattle(world, armyId, battlePlan='balanced', environment={}) {
  world.fieldArmies ||= [];
  const army=world.fieldArmies.find(a=>a.id===armyId);
  if(!army) throw new Error('الجيش الميداني غير موجود');
  if(army.status!=='arrived') throw new Error('لا يمكن بدء المعركة قبل وصول الجيش');
  if(!BATTLE_PLANS[battlePlan]) throw new Error('خطة المعركة غير معروفة');
  const terrain=environment.terrain||'plains', weather=environment.weather||'clear';
  if(!BATTLE_TERRAINS[terrain]) throw new Error('نوع التضاريس غير معروف');
  if(!BATTLE_WEATHER[weather]) throw new Error('حالة الطقس غير معروفة');
  const attacker=findKingdom(world,army.originId), defender=findKingdom(world,army.targetId);
  if(!attacker||!defender) throw new Error('بيانات طرفي المعركة غير مكتملة');
  const attackerUnits=clone(army.units||{infantry:army.soldiers,archers:0,cavalry:0});
  for(const aid of army.alliedReinforcements||[]){const contingent=world.fieldArmies.find(x=>x.id===aid.armyId&&x.status==='support-arrived');if(contingent)for(const type of Object.keys(attackerUnits))attackerUnits[type]=(attackerUnits[type]||0)+(contingent.units?.[type]||0);}
  const defenderUnits=clone(armyUnitsFor(defender));
  const command=FIELD_COMMANDS[army.fieldCommand?.type]||{morale:0,power:1,risk:1,loss:1};
  const attackerMoraleStart=calculateBattleMorale(Math.min(100,(attacker.armyReadiness??50)+command.morale),army.formation,0,countUnits(attackerUnits),false);
  const defenderMoraleStart=calculateBattleMorale(defender.armyReadiness,defender.armyFormation||'balanced',0,countUnits(defenderUnits),false);
  const attackerStrength=Math.floor(tacticalPower(attackerUnits,attacker.armyReadiness,army.formation,battlePlan)*command.power*attackerMoraleStart.powerFactor*environmentPower(attackerUnits,terrain,weather)/Math.max(1,countUnits(attackerUnits)*1.35));
  const defenderTerrainBonus=terrain==='river'||terrain==='mountains'?1.12:terrain==='forest'?1.06:1;
  const ambushChance=terrain==='forest'?0.22:terrain==='hills'?0.12:0.04;
  const plannedAmbush=!!army.ambushPrepared&&['forest','hills'].includes(terrain)&&weather!=='fog';
  const ambushTriggered=weather!=='fog'&&(plannedAmbush||(ambushChance>0.1&&attackerStrength<Math.max(1,tacticalPower(defenderUnits,defender.armyReadiness,defender.armyFormation,'balanced'))*1.25));
  const defenderStrength=Math.floor(tacticalPower(defenderUnits,defender.armyReadiness,defender.armyFormation,'balanced')*defenderMoraleStart.powerFactor*defenderTerrainBonus*environmentPower(defenderUnits,terrain,weather)/Math.max(1,countUnits(defenderUnits)*1.35)*(ambushTriggered?(plannedAmbush?1.25:1.15):1));
  const won=attackerStrength>defenderStrength;
  const attackerLossRate=Math.min(.65,(won?.16:.38)*(BATTLE_PLANS[battlePlan].risk)*command.loss);
  const defenderLossRate=won?.34:.14;
  const attackerLosses=Math.min(countUnits(attackerUnits),Math.ceil(countUnits(attackerUnits)*attackerLossRate));
  const defenderLosses=Math.min(countUnits(defenderUnits),Math.ceil(countUnits(defenderUnits)*defenderLossRate));
  const attackerMorale=calculateBattleMorale(Math.min(100,(attacker.armyReadiness??50)+command.morale),army.formation,attackerLosses,countUnits(attackerUnits),ambushTriggered);
  const defenderMorale=calculateBattleMorale(defender.armyReadiness,defender.armyFormation||'balanced',defenderLosses,countUnits(defenderUnits),false);
  const attackerLossBreakdown=distributeCasualties(attackerUnits,attackerLosses);
  const defenderLossBreakdown=distributeCasualties(defenderUnits,defenderLosses);
  // Stage 108: a broken losing force suffers an additional, bounded rout capture.
  const rout={side:null,triggered:false,fleeing:0,captured:0,escaped:0,label:'لا يوجد انهيار للصفوف'};
  if(!won&&attackerMorale.state==='broken') {
    const before=countUnits(attackerUnits), captured=Math.min(before,Math.ceil(before*.12));
    if(captured) distributeCasualties(attackerUnits,captured);
    rout.side='attacker';rout.triggered=true;rout.fleeing=before;rout.captured=captured;rout.escaped=Math.max(0,before-captured);rout.label='انهيار صفوف المهاجم وفرار الناجين';
    if(captured){defender.prisoners=(defender.prisoners||0)+captured;addPrisonerRecord(world,defender.id,attacker.id,captured,'battle_rout');}
  } else if(won&&defenderMorale.state==='broken') {
    const before=countUnits(defenderUnits), captured=Math.min(before,Math.ceil(before*.12));
    if(captured) distributeCasualties(defenderUnits,captured);
    rout.side='defender';rout.triggered=true;rout.fleeing=before;rout.captured=captured;rout.escaped=Math.max(0,before-captured);rout.label='انهيار صفوف المدافع وفرار الناجين';
  }
  defender.armyUnits=clone(defenderUnits); defender.army=countUnits(defenderUnits);
  for(const aid of army.alliedReinforcements||[]){const contingent=world.fieldArmies.find(x=>x.id===aid.armyId);if(!contingent)continue;const ally=findKingdom(world,aid.kingdomId);const survivors={};for(const type of Object.keys(attackerUnits)){const own=(army.units?.[type]||0);const combinedLeft=attackerUnits[type]||0;survivors[type]=Math.max(0,combinedLeft-Math.min(own,combinedLeft));}if(ally){const reserve=armyUnitsFor(ally);for(const [type,n] of Object.entries(survivors)){reserve[type]=(reserve[type]||0)+n;attackerUnits[type]=Math.max(0,(attackerUnits[type]||0)-n);}ally.armyUnits=clone(reserve);ally.army=countUnits(reserve);}contingent.units=survivors;contingent.soldiers=countUnits(survivors);contingent.status='returned-from-battle';aid.survivors=contingent.soldiers;aid.status='returned';}
  army.units=attackerUnits; army.soldiers=countUnits(attackerUnits); army.strength=strengthUnits(attackerUnits);
  army.status=won?'victory':(rout.triggered?'routed':'defeat'); army.retreating=!won; army.resolvedYear=world.year;
  army.rout=clone(rout);
  army.attackerLosses=attackerLosses; army.defenderLosses=defenderLosses; army.battlePlan=battlePlan; army.battleCommand=clone(army.fieldCommand||{type:'none',label:'بدون أمر ميداني'}); army.battleMorale={attacker:clone(attackerMorale),defender:clone(defenderMorale)};
  if(ambushTriggered&&!won){attacker.stability=Math.max(0,attacker.stability-3);}
  army.battleEnvironment={terrain,terrainLabel:BATTLE_TERRAINS[terrain].label,weather,weatherLabel:BATTLE_WEATHER[weather].label,ambushTriggered,plannedAmbush,ambushPlanner:plannedAmbush?army.ambushPrepared.kingdomId:null};
  if(army.ambushPrepared){army.ambushPrepared.status=plannedAmbush?'executed':'not-triggered';army.ambushPrepared.resolvedTick=world.tick;}
  const prisoners=won?Math.floor(defenderLosses*.25)+rout.captured:rout.captured;
  const loot=won?{gold:Math.floor(defender.treasury*.03),food:Math.floor(defender.food*.02)}:{gold:0,food:0};
  army.battleReport={winner:won?attacker.id:defender.id,prisoners,loot,attackerLossBreakdown,defenderLossBreakdown,morale:clone(army.battleMorale),command:clone(army.battleCommand),environment:clone(army.battleEnvironment),rout:clone(rout)};
  if(won){defender.treasury-=loot.gold;defender.food-=loot.food;attacker.treasury+=loot.gold;attacker.food+=loot.food;attacker.prisoners=(attacker.prisoners||0)+Math.floor(defenderLosses*.25)+rout.captured;if(defenderLosses) addPrisonerRecord(world,attacker.id,defender.id,Math.floor(defenderLosses*.25),'battle');if(rout.captured)addPrisonerRecord(world,attacker.id,defender.id,rout.captured,'battle_rout');defender.stability=Math.max(0,defender.stability-12);defender.legitimacy=Math.max(0,defender.legitimacy-5);}
  else {attacker.stability=Math.max(0,attacker.stability-6);}
  const campaignImpact=recordCampaignBattle(world,army,{winner:won?attacker.id:defender.id,attackerLosses,defenderLosses,loot});army.battleReport.campaignImpact=clone(campaignImpact);
  addEvent(world,`${won?'انتصر':'انسحب'} جيش ${attacker.name} في معركة ضد ${defender.name}. خسائر المهاجم ${attackerLosses} والمدافع ${defenderLosses}.${rout.triggered?' '+rout.label+'.':''}`,'battle');
  return {army:clone(army),winner:won?attacker.id:defender.id,campaignImpact:clone(campaignImpact),attackerStrength,defenderStrength,attackerLosses,defenderLosses,attackerLossBreakdown,defenderLossBreakdown,prisoners,loot,attackerStatus:army.status,defenderRemaining:countUnits(defenderUnits),battlePlan,morale:clone(army.battleMorale),command:clone(army.battleCommand),environment:clone(army.battleEnvironment),rout:clone(rout)};
}


// خيارات المطاردة بعد انهيار صفوف أحد الطرفين.
export function getFieldPursuitOptions(){
  return [
    {id:'aggressive',label:'مطاردة شرسة',description:'أسر وخسائر أكبر بين الفارين مع مخاطرة أعلى على الفرسان.'},
    {id:'cautious',label:'مطاردة حذرة',description:'أسر أقل مع تقليل تعرض القوة المطاردة للخطر.'}
  ];
}

// تنفذ المطاردة مرة واحدة وتخصم الأسرى والقتلى من القوة الفارة الفعلية.
export function resolveFieldPursuit(world, armyId, mode='aggressive'){
  const army=(world.fieldArmies||[]).find(a=>a.id===armyId);
  if(!army) throw new Error('الجيش الميداني غير موجود');
  if(!['aggressive','cautious'].includes(mode)) throw new Error('أسلوب المطاردة غير معروف');
  const report=army.battleReport, rout=report?.rout;
  if(!report||!rout?.triggered||!rout.escaped) throw new Error('لا توجد قوة فارة صالحة للمطاردة');
  if(army.pursuitReport) throw new Error('تم تنفيذ المطاردة لهذا الاشتباك بالفعل');
  const attacker=findKingdom(world,army.originId), defender=findKingdom(world,army.targetId);
  const attackerWon=report.winner===attacker?.id;
  const pursuerUnits=attackerWon?(army.units||{}):armyUnitsFor(defender);
  const fleeingUnits=rout.side==='attacker'?(army.units||{}):armyUnitsFor(defender);
  const fleeingKingdom=rout.side==='attacker'?attacker:defender;
  const pursuerKingdom=attackerWon?attacker:defender;
  const cavalry=Math.max(0,pursuerUnits.cavalry||0), pursuerTotal=Math.max(1,countUnits(pursuerUnits));
  const cavalryRatio=cavalry/pursuerTotal;
  const fleeingBefore=Math.min(rout.escaped,countUnits(fleeingUnits));
  const modeFactor=mode==='aggressive'?1:.62;
  const captured=Math.min(fleeingBefore,Math.floor(fleeingBefore*(.06+.30*cavalryRatio)*modeFactor));
  const killed=Math.min(Math.max(0,fleeingBefore-captured),Math.floor(fleeingBefore*(.02+.06*cavalryRatio)*(mode==='aggressive'?1:.65)));
  const fleeingLosses=distributeCasualties(fleeingUnits,captured+killed);
  const pursuerCavalryLosses=mode==='aggressive'?Math.min(cavalry,Math.floor(cavalry*.01)):0;
  if(pursuerCavalryLosses){pursuerUnits.cavalry=Math.max(0,cavalry-pursuerCavalryLosses);}
  if(rout.side==='attacker'){
    army.units=clone(fleeingUnits);army.soldiers=countUnits(army.units);army.strength=strengthUnits(army.units);
    defender.armyUnits=clone(pursuerUnits);defender.army=countUnits(defender.armyUnits);
  }else{
    defender.armyUnits=clone(fleeingUnits);defender.army=countUnits(defender.armyUnits);
    army.units=clone(pursuerUnits);army.soldiers=countUnits(army.units);army.strength=strengthUnits(army.units);
  }
  if(captured){pursuerKingdom.prisoners=(pursuerKingdom.prisoners||0)+captured;addPrisonerRecord(world,pursuerKingdom.id,fleeingKingdom.id,captured,'battle_pursuit');}
  const escaped=Math.max(0,fleeingBefore-captured-killed);
  const pursuit={mode,label:mode==='aggressive'?'مطاردة شرسة':'مطاردة حذرة',pursuerId:pursuerKingdom.id,fleeingId:fleeingKingdom.id,cavalry,cavalryRatio:Number(cavalryRatio.toFixed(3)),fleeingBefore,captured,killed,escaped,pursuerCavalryLosses,fleeingLossBreakdown:fleeingLosses};
  army.pursuitReport=clone(pursuit);report.pursuit=clone(pursuit);
  const history=ensureCampaignState(world),campaign=history.find(x=>x.armyId===army.id);
  const pressureGain=Math.min(12,Math.floor((captured+killed)/20));
  if(campaign){campaign.pursuit=clone(pursuit);campaign.borderPressure=Math.min(100,(campaign.borderPressure||0)+pressureGain);campaign.pursuitPressureGain=pressureGain;campaign.mapPosition=clone(findKingdom(world,army.targetId)?.mapPosition||campaign.mapPosition);}
  if(pursuerKingdom.id===army.originId){attacker.militaryPrestige=(attacker.militaryPrestige||0)+1;attacker.borderPressure[defender.id]=Math.min(100,(attacker.borderPressure[defender.id]||0)+pressureGain);}
  else {defender.militaryPrestige=(defender.militaryPrestige||0)+1;defender.borderPressure[attacker.id]=Math.min(100,(defender.borderPressure[attacker.id]||0)+pressureGain);}
  army.campaignImpact=campaign?clone(campaign):army.campaignImpact;
  addEvent(world,`طاردت ${pursuerKingdom.name} فلول ${fleeingKingdom.name}: أُسر ${captured} وقُتل ${killed} وفرّ ${escaped}.`,'battle');
  return {army:clone(army),pursuit:clone(pursuit),pursuerRemaining:countUnits(pursuerUnits),fleeingRemaining:countUnits(fleeingUnits)};
}


// نظام سجلات الأسرى: مجموعات قابلة للنقل والفدية والإطلاق والتبادل ومحاولات الهروب.
function ensurePrisoners(world){world.prisonerRecords ||= []; for(const k of world.kingdoms) k.prisoners ||= 0; return world.prisonerRecords;}
function addPrisonerRecord(world,captorId,originId,count,source){
  if(count<=0)return null; const records=ensurePrisoners(world); const rec={id:`pr-${world.tick||0}-${records.length+1}-${Date.now()}`,captorId,originId,count,status:'held',source,createdYear:world.year||0,escapeAttempts:0}; records.push(rec); return rec;
}
export function getPrisonerStatus(world,kingdomId){
  const records=ensurePrisoners(world).filter(r=>r.captorId===kingdomId&&r.status==='held').map(clone);
  return {kingdomId,held:records.reduce((n,r)=>n+r.count,0),records,availableGold:findKingdom(world,kingdomId)?.treasury||0};
}
export function transferPrisoners(world,fromId,toId,recordId,count){
  const from=findKingdom(world,fromId),to=findKingdom(world,toId); if(!from||!to||fromId===toId)throw new Error('اختيار الممالك غير صالح');
  const rec=ensurePrisoners(world).find(r=>r.id===recordId&&r.captorId===fromId&&r.status==='held'); if(!rec)throw new Error('سجل الأسرى غير موجود'); if(rec.personId)throw new Error('الشخصيات المهمة تحتاج إلى تفاوض سياسي للإفراج عنها');
  if(toId===rec.originId)throw new Error('لا يمكن نقل الأسير إلى مملكته الأصلية؛ استخدم إطلاق السراح أو الفدية');
  const treaty=world.diplomacy.some(d=>d.status==='active'&&d.type==='alliance'&&((d.from===fromId&&d.to===toId)||(d.from===toId&&d.to===fromId)));
  if(!treaty)throw new Error('نقل الأسرى يتطلب تحالفًا نشطًا بين المملكتين');
  if(!Number.isInteger(count)||count<1||count>rec.count)throw new Error('عدد الأسرى المراد نقلهم غير صالح');
  rec.count-=count; if(!rec.count)rec.status='transferred'; from.prisoners=Math.max(0,(from.prisoners||0)-count); to.prisoners=(to.prisoners||0)+count;
  const moved=addPrisonerRecord(world,toId,rec.originId,count,'transfer'); addEvent(world,`نقلت ${from.name} ${count} أسيرًا إلى ${to.name} بموجب التحالف.`,'diplomacy'); return {transferred:count,record:clone(moved),sourceRecord:clone(rec)};
}
export function ransomPrisoners(world,captorId,recordId,count,pricePerPrisoner=20){
  const captor=findKingdom(world,captorId); if(!captor)throw new Error('المملكة غير موجودة');
  const rec=ensurePrisoners(world).find(r=>r.id===recordId&&r.captorId===captorId&&r.status==='held'); if(!rec)throw new Error('سجل الأسرى غير موجود'); if(rec.personId)throw new Error('استخدم التفاوض السياسي للإفراج عن الشخصية المهمة');
  if(!Number.isInteger(count)||count<1||count>rec.count)throw new Error('عدد الأسرى غير صالح');
  const origin=findKingdom(world,rec.originId); if(!origin)throw new Error('المملكة الأصلية للأسير غير موجودة');
  if(!Number.isInteger(pricePerPrisoner)||pricePerPrisoner<10||pricePerPrisoner>1000)throw new Error('الفدية لكل أسير يجب أن تكون بين 10 و1000 ذهب');
  const total=count*pricePerPrisoner; if(origin.treasury<total)throw new Error('خزانة المملكة الأصلية لا تكفي لدفع الفدية');
  origin.treasury-=total; captor.treasury+=total; captor.prisoners=Math.max(0,(captor.prisoners||0)-count); rec.count-=count; if(!rec.count)rec.status='ransomed';
  addEvent(world,`دفعت ${origin.name} فدية ${total} ذهبًا لإطلاق ${count} من أسراها لدى ${captor.name}.`,'diplomacy'); return {released:count,ransom:total,from:origin.id,to:captor.id,remaining:rec.count};
}
export function releasePrisoners(world,captorId,recordId,count){
  const rec=ensurePrisoners(world).find(r=>r.id===recordId&&r.captorId===captorId&&r.status==='held'); if(!rec)throw new Error('سجل الأسرى غير موجود'); if(rec.personId)throw new Error('استخدم التفاوض السياسي للإفراج عن الشخصية المهمة');
  if(!Number.isInteger(count)||count<1||count>rec.count)throw new Error('عدد الأسرى غير صالح'); rec.count-=count; const captor=findKingdom(world,captorId); if(captor)captor.prisoners=Math.max(0,(captor.prisoners||0)-count); if(!rec.count)rec.status='released';
  addEvent(world,`أطلقت المملكة ${findKingdom(world,captorId)?.name||captorId} سراح ${count} أسيرًا.`,'diplomacy'); return {released:count,remaining:rec.count};
}
export function exchangePrisoners(world,kingdomId,recordId,otherRecordId,count){
  const records=ensurePrisoners(world),a=records.find(r=>r.id===recordId&&r.captorId===kingdomId&&r.status==='held'),b=records.find(r=>r.id===otherRecordId&&r.status==='held');
  if(!a||!b||a.originId!==b.captorId||b.originId!==kingdomId)throw new Error('يجب اختيار سجلي أسرى متبادلين بين المملكتين'); if(a.personId||b.personId)throw new Error('الشخصيات المهمة تحتاج إلى اتفاق سياسي خاص للإفراج عنها');
  if(!Number.isInteger(count)||count<1||count>a.count||count>b.count)throw new Error('عدد التبادل غير متاح لدى الطرفين');
  a.count-=count;b.count-=count;const ka=findKingdom(world,kingdomId),kb=findKingdom(world,b.captorId);ka.prisoners=Math.max(0,(ka.prisoners||0)-count);kb.prisoners=Math.max(0,(kb.prisoners||0)-count);if(!a.count)a.status='exchanged';if(!b.count)b.status='exchanged';
  const returnedA=addPrisonerRecord(world,a.originId,kingdomId,count,'exchange'),returnedB=addPrisonerRecord(world,b.originId,b.captorId,count,'exchange');
  addEvent(world,`تم تبادل ${count} أسيرًا بين ${findKingdom(world,kingdomId).name} و${findKingdom(world,b.captorId).name}.`,'diplomacy');return {exchanged:count,returned:[clone(returnedA),clone(returnedB)]};
}
export function attemptPrisonerEscape(world,kingdomId,recordId,days=1){
  const rec=ensurePrisoners(world).find(r=>r.id===recordId&&r.captorId===kingdomId&&r.status==='held'); if(!rec)throw new Error('سجل الأسرى غير موجود');
  if(!Number.isInteger(days)||days<1||days>30)throw new Error('عدد الأيام يجب أن يكون بين 1 و30');
  rec.escapeAttempts=(rec.escapeAttempts||0)+1; const prison=findKingdom(world,kingdomId); const facility=prison?ensurePrisonFacility(prison):null; const security=facility?.level?facility.security:Math.max(0,Math.min(90,Number(prison?.prisonSecurity)||20));
  const chance=Math.max(2,Math.min(35,18+days*.5-security*.25)); const roll=((rec.escapeAttempts*37+rec.count*13+(world.tick||0)*17)%100);
  const escaped=roll<chance; let escapedCount=0; if(escaped){escapedCount=rec.personId?1:Math.min(rec.count,Math.max(1,Math.floor(rec.count*.1)));rec.count-=escapedCount;const captor=findKingdom(world,kingdomId);if(captor)captor.prisoners=Math.max(0,(captor.prisoners||0)-escapedCount);if(rec.personId){const f=world.families.find(x=>x.kingdomId===rec.originId),m=f?.members.find(x=>x.id===rec.personId);if(m){m.captured=false;delete m.capturedBy;delete m.capturedYear;}}if(!rec.count)rec.status='escaped';}
  addEvent(world,escaped?`نجح ${escaped?'بعض الأسرى':''} في الهروب من سجون ${findKingdom(world,kingdomId).name}.`:`أُحبطت محاولة هروب الأسرى من ${findKingdom(world,kingdomId).name}.`,'military'); return {escaped,count:escapedCount,remaining:rec.count,chance,roll};
}


// بطاح 62: مرافق السجون وحراسة المحتجزين والأسر السياسي للشخصيات المهمة.
function ensurePrisonFacility(kingdom){
  kingdom.prisonFacility ||= {level:0,guards:0,security:20,capacity:0,corruption:20};
  const f=kingdom.prisonFacility; f.level ||= 0; f.guards ||= 0; f.security ??=20; f.capacity ??=0; f.corruption ??=20;
  f.capacity=Math.max(f.capacity,f.level*8); f.security=Math.max(0,Math.min(95,20+f.level*12+f.guards*2-f.corruption*.35));
  kingdom.prisonSecurity=f.security; return f;
}
export function getPrisonFacilityStatus(world,kingdomId){
  const k=findKingdom(world,kingdomId); if(!k)throw new Error('المملكة غير موجودة');
  const facility=clone(ensurePrisonFacility(k));
  const records=ensurePrisoners(world).filter(r=>r.captorId===kingdomId&&r.status==='held');
  const people=records.filter(r=>r.personId).map(r=>({recordId:r.id,count:r.count,personId:r.personId,personName:r.personName,role:r.personRole,originId:r.originId}));
  return {kingdomId,facility,held:records.reduce((n,r)=>n+r.count,0),capacity:facility.capacity,available:Math.max(0,facility.capacity-records.reduce((n,r)=>n+r.count,0)),people};
}
export function buildPrisonFacility(world,kingdomId){
  const k=findKingdom(world,kingdomId); if(!k)throw new Error('المملكة غير موجودة'); const f=ensurePrisonFacility(k);
  if(f.level>=3)throw new Error('وصل السجن إلى أعلى مستوى');
  const costs=[null,{wood:120,stone:100,gold:100},{wood:180,stone:160,gold:180},{wood:260,stone:220,gold:300}][f.level+1];
  for(const [r,n] of Object.entries(costs)){const available=r==='gold'?k.treasury:(k[r]||0);if(available<n)throw new Error(`موارد غير كافية: ${r} (المطلوب ${n})`);}
  for(const [r,n] of Object.entries(costs)){if(r==='gold')k.treasury-=n;else k[r]-=n;} f.level++; f.capacity=f.level*8; f.security=ensurePrisonFacility(k).security;
  addEvent(world,`تم تطوير سجن ${k.name} إلى المستوى ${f.level} بسعة ${f.capacity} محتجزين.`,'city'); return clone(f);
}
export function assignPrisonGuards(world,kingdomId,count){
  const k=findKingdom(world,kingdomId); if(!k)throw new Error('المملكة غير موجودة'); const f=ensurePrisonFacility(k);
  if(f.level<1)throw new Error('يجب بناء السجن أولًا');
  if(!Number.isInteger(count)||count<0||count>100)throw new Error('عدد الحراس يجب أن يكون بين 0 و100');
  const delta=count-f.guards, cost=Math.abs(delta)*8;
  if(delta>0&&k.treasury<cost)throw new Error('الخزانة لا تكفي لتعيين الحراس');
  if(delta>0)k.treasury-=cost; else k.treasury+=Math.floor(cost*.25);
  f.guards=count; ensurePrisonFacility(k); addEvent(world,`أصبح عدد حراس سجن ${k.name} ${count}.`,'military'); return clone(f);
}
export function setPrisonCorruption(world,kingdomId,corruption){
  const k=findKingdom(world,kingdomId); if(!k)throw new Error('المملكة غير موجودة'); const f=ensurePrisonFacility(k);
  if(!Number.isInteger(corruption)||corruption<0||corruption>100)throw new Error('الفساد يجب أن يكون بين 0 و100');
  f.corruption=corruption; ensurePrisonFacility(k); addEvent(world,`تم تحديث مؤشر فساد سجن ${k.name} إلى ${corruption}%.`,'politics'); return clone(f);
}
export function captureImportantPerson(world,captorId,originId,memberId){
  const captor=findKingdom(world,captorId),origin=findKingdom(world,originId); if(!captor||!origin||captorId===originId)throw new Error('اختيار الممالك غير صالح');
  const family=world.families.find(f=>f.kingdomId===originId),person=family?.members.find(m=>m.id===memberId&&m.alive);
  if(!person)throw new Error('الشخصية غير موجودة أو متوفاة'); if(person.captured)throw new Error('الشخصية محتجزة بالفعل');
  const facility=ensurePrisonFacility(captor),held=ensurePrisoners(world).filter(r=>r.captorId===captorId&&r.status==='held').reduce((n,r)=>n+r.count,0);
  if(facility.level<1||held>=facility.capacity)throw new Error('لا توجد سعة كافية؛ ابنِ سجنًا أو طوّره أولًا');
  person.captured=true; person.capturedBy=captorId; person.capturedYear=world.year;
  const record=addPrisonerRecord(world,captorId,originId,1,'political_capture'); Object.assign(record,{personId:person.id,personName:person.name,personRole:person.role});
  captor.prisoners=(captor.prisoners||0)+1; origin.stability=Math.max(0,origin.stability-8); origin.legitimacy=Math.max(0,origin.legitimacy-4);
  captor.relations[originId]=Math.max(-100,(captor.relations[originId]||0)-18); origin.relations[captorId]=Math.max(-100,(origin.relations[captorId]||0)-22);
  addEvent(world,`أُسر ${person.name} (${person.role}) من ${origin.name} واحتُجز في ${captor.name}؛ تصاعد التوتر السياسي.`,'diplomacy');
  return {record:clone(record),person:clone(person),facility:clone(facility)};
}
export function negotiateImportantRelease(world,captorId,recordId,price){
  const record=ensurePrisoners(world).find(r=>r.id===recordId&&r.captorId===captorId&&r.status==='held'&&r.personId); if(!record)throw new Error('سجل الشخصية المحتجزة غير موجود');
  const captor=findKingdom(world,captorId),origin=findKingdom(world,record.originId); if(!captor||!origin)throw new Error('المملكة غير موجودة');
  if(!Number.isInteger(price)||price<0||price>100000)throw new Error('قيمة التسوية يجب أن تكون بين صفر و100000 ذهب');
  if(origin.treasury<price)throw new Error('خزانة المملكة الأصلية لا تكفي للتسوية');
  const family=world.families.find(f=>f.kingdomId===record.originId),person=family?.members.find(m=>m.id===record.personId);
  if(!person||!person.captured)throw new Error('حالة الشخصية غير متسقة؛ لا يمكن إتمام الإفراج');
  origin.treasury-=price; captor.treasury+=price; person.captured=false; delete person.capturedBy; delete person.capturedYear;
  record.count=0;record.status='released';captor.prisoners=Math.max(0,(captor.prisoners||0)-1);
  origin.relations[captorId]=Math.min(100,(origin.relations[captorId]||0)+12);captor.relations[origin.id]=Math.min(100,(captor.relations[origin.id]||0)+8);
  addEvent(world,`أُفرج عن ${person.name} بعد تسوية سياسية بقيمة ${price} ذهب بين ${origin.name} و${captor.name}.`,'diplomacy');
  return {released:true,person:clone(person),price,originTreasury:origin.treasury,captorTreasury:captor.treasury};
}


// بطاح 63: تسوية الرهائن باتفاق دبلوماسي وشروط عدم اعتداء/تجارة.
export function negotiateHostageTreaty(world,captorId,recordId,offerGold,treatyType='non_aggression',turns=4){
  const record=ensurePrisoners(world).find(r=>r.id===recordId&&r.captorId===captorId&&r.status==='held'&&r.personId);
  if(!record)throw new Error('سجل الرهينة المحتجزة غير موجود');
  const captor=findKingdom(world,captorId),origin=findKingdom(world,record.originId);
  if(!captor||!origin)throw new Error('المملكة غير موجودة');
  if(!Number.isInteger(offerGold)||offerGold<0||offerGold>100000)throw new Error('العرض المالي يجب أن يكون بين صفر و100000 ذهب');
  if(!['non_aggression','trade','alliance'].includes(treatyType))throw new Error('نوع الاتفاق غير صالح');
  if(!Number.isInteger(turns)||turns<1||turns>20)throw new Error('مدة الاتفاق يجب أن تكون بين 1 و20 عامًا');
  if(world.diplomacy.some(d=>d.status==='active'&&d.hostageRecordId===recordId))throw new Error('هناك اتفاق نشط بالفعل لهذه الرهينة');
  const family=world.families.find(f=>f.kingdomId===record.originId),person=family?.members.find(m=>m.id===record.personId);
  if(!person?.captured||person.capturedBy!==captorId)throw new Error('بيانات احتجاز الرهينة غير متسقة');
  const roleWeight=/حاكم|حاكمة|ملك|ملكة/.test(record.personRole||'')?1.8:/أمير|أميرة|وريث/.test(record.personRole||'')?1.45:1;
  const relation=Math.max(-100,Math.min(100,origin.relations[captorId]||0));
  const minimum=Math.max(0,Math.round((120+Math.max(0,-relation)*3)*roleWeight));
  if(offerGold<minimum){
    const counterOffer=Math.min(100000,minimum);
    addEvent(world,`رفضت ${origin.name} عرض ${offerGold} ذهب لإطلاق ${person.name} وطلبت ${counterOffer} ذهب.`,'diplomacy');
    return {accepted:false,minimumOffer:minimum,counterOffer,personName:person.name,originId:origin.id,captorId};
  }
  if(origin.treasury<offerGold)throw new Error('خزانة المملكة الأصلية لا تكفي للعرض المالي');
  origin.treasury-=offerGold;captor.treasury+=offerGold;
  person.captured=false;delete person.capturedBy;delete person.capturedYear;
  record.count=0;record.status='released';record.releasedYear=world.year;captor.prisoners=Math.max(0,(captor.prisoners||0)-1);
  const treaty={id:`hostage-${world.tick}-${world.diplomacy.length+1}-${recordId}`,from:origin.id,to:captor.id,type:treatyType,status:'active',turnsLeft:turns,hostageRecordId:recordId,hostageName:person.name,compensation:offerGold,createdYear:world.year};
  world.diplomacy.push(treaty);
  const relationGain=treatyType==='alliance'?24:treatyType==='trade'?18:14;
  origin.relations[captorId]=Math.min(100,(origin.relations[captorId]||0)+relationGain);
  captor.relations[origin.id]=Math.min(100,(captor.relations[origin.id]||0)+relationGain);
  origin.stability=Math.min(100,origin.stability+5);origin.legitimacy=Math.min(100,origin.legitimacy+3);
  addEvent(world,`أُطلق سراح ${person.name} ضمن اتفاق ${treatyType} لمدة ${turns} أعوام مقابل ${offerGold} ذهب بين ${origin.name} و${captor.name}.`,'diplomacy');
  return {accepted:true,person:clone(person),treaty:clone(treaty),offerGold,minimumOffer:minimum,originTreasury:origin.treasury,captorTreasury:captor.treasury};
}

// انسحاب الجيش المهزوم وإعادة الناجين إلى المملكة الأصلية مرة واحدة فقط.
export function startFieldRetreat(world, armyId) {
  const army=(world.fieldArmies||[]).find(a=>a.id===armyId);
  if(!army) throw new Error('الجيش الميداني غير موجود');
  if(!['defeat','routed'].includes(army.status)||!army.retreating) throw new Error('لا يمكن بدء الانسحاب إلا لجيش مهزوم أو منهار الصفوف');
  const origin=findKingdom(world,army.originId), target=findKingdom(world,army.targetId);
  if(!origin||!target) throw new Error('تعذر تحديد طريق العودة');
  if(army.retreatStarted) throw new Error('بدأ انسحاب هذا الجيش بالفعل');
  const distanceKm=Math.round(Math.hypot(positionFor(origin).x-positionFor(target).x,positionFor(origin).y-positionFor(target).y));
  army.retreatStarted=true; army.retreatDays=Math.max(1,Math.ceil(distanceKm/80));
  army.retreatDaysRemaining=army.retreatDays; army.retreatElapsedDays=0;
  army.retreatProgress=0; army.retreatStatus='returning'; army.status='retreating';
  army.position=clone(positionFor(target));
  addEvent(world,`بدأ الجيش المهزوم ${army.id} الانسحاب نحو ${origin.name} ومعه ${countUnits(army.units||{})} ناجيًا.`,'military');
  return clone(army);
}

export function advanceFieldRetreats(world, days=1) {
  if(!Number.isInteger(days)||days<1||days>30) throw new Error('عدد أيام الانسحاب يجب أن يكون بين 1 و30');
  const updates=[];
  for(const army of world.fieldArmies||[]) {
    if(army.status!=='retreating'||army.retreatStatus!=='returning') continue;
    const elapsed=Math.min(days,army.retreatDaysRemaining);
    army.retreatDaysRemaining-=elapsed; army.retreatElapsedDays+=elapsed;
    army.retreatProgress=Math.min(1,army.retreatElapsedDays/Math.max(1,army.retreatDays));
    const from=positionFor(findKingdom(world,army.targetId)),to=positionFor(findKingdom(world,army.originId));
    army.position={x:from.x+(to.x-from.x)*army.retreatProgress,y:from.y+(to.y-from.y)*army.retreatProgress};
    const origin=findKingdom(world,army.originId);
    const consumed=Math.min(army.supplyFood||0,(army.dailyFood||1)*elapsed); army.supplyFood=Math.max(0,(army.supplyFood||0)-consumed);
    if(army.retreatDaysRemaining===0) {
      const survivors=clone(army.units||{infantry:0,archers:0,cavalry:0});
      const reserve=armyUnitsFor(origin); for(const type of ['infantry','archers','cavalry']) reserve[type]=(reserve[type]||0)+(survivors[type]||0);
      origin.armyUnits=clone(reserve); origin.army=countUnits(reserve);
      army.status='retreated'; army.retreatStatus='returned'; army.retreatProgress=1; army.position=clone(to); army.returnedUnits=countUnits(survivors);
      addEvent(world,`عاد الجيش المنسحب إلى ${origin.name} ومعه ${army.returnedUnits} جنديًا ناجيًا.`,'military');
    }
    updates.push(clone(army));
  }
  world.tick+=1;
  return {advancedDays:days,updates,fieldArmies:clone(world.fieldArmies)};
}

// مطاردة الجيش المنسحب: قوة الفرسان لدى المملكة المدافعة يمكنها اعتراض الناجين مرة واحدة.
export function interceptFieldRetreat(world, armyId, pursuerKingdomId) {
  const army=(world.fieldArmies||[]).find(a=>a.id===armyId);
  if(!army) throw new Error('الجيش الميداني غير موجود');
  if(army.status!=='retreating'||army.retreatStatus!=='returning') throw new Error('لا يمكن مطاردة جيش لا ينسحب حاليًا');
  if(army.retreatIntercepted) throw new Error('تمت مطاردة هذا الجيش بالفعل');
  if(pursuerKingdomId!==army.targetId) throw new Error('المملكة المحددة ليست طرف الدفاع في هذه المعركة');
  const pursuer=findKingdom(world,pursuerKingdomId); if(!pursuer) throw new Error('مملكة المطاردة غير موجودة');
  const force=armyUnitsFor(pursuer), cavalry=Math.max(0,Number(force.cavalry)||0);
  if(cavalry<10) throw new Error('تحتاج المطاردة إلى 10 فرسان على الأقل');
  const fleeing=countUnits(army.units||{}); if(!fleeing) throw new Error('لا يوجد ناجون لاعتراضهم');
  const cavalryShare=cavalry/Math.max(1,countUnits(force));
  const progress=Math.max(0,Math.min(1,Number(army.retreatProgress)||0));
  const efficiency=Math.max(.08,Math.min(.42,.10+cavalryShare*.28+(1-progress)*.12));
  const captured=Math.min(fleeing,Math.floor(fleeing*efficiency*.35));
  const killed=Math.min(fleeing-captured,Math.floor(fleeing*efficiency*.65));
  let remove=captured+killed;
  for(const type of ['cavalry','archers','infantry']) { const take=Math.min(army.units[type]||0,remove); army.units[type]-=take; remove-=take; if(!remove) break; }
  const pursuerLosses=Math.min(cavalry,Math.max(1,Math.floor(cavalry*.04)));
  force.cavalry-=pursuerLosses; pursuer.armyUnits=clone(force); pursuer.army=countUnits(force);
  pursuer.prisoners=(pursuer.prisoners||0)+captured;addPrisonerRecord(world,pursuer.id,army.originId,captured,'interception');
  army.retreatIntercepted=true; army.retreatInterception={pursuerKingdomId,captured,killed,pursuerLosses,progress};
  if(countUnits(army.units||{})===0){army.status='intercepted';army.retreatStatus='intercepted';army.retreatDaysRemaining=0;}
  addEvent(world,`اعترض فرسان ${pursuer.name} الجيش المنسحب ${army.id}: أُسر ${captured} وقُتل ${killed} وخسر المطارد ${pursuerLosses} فارسًا.`,'military');
  return {army:clone(army),pursuerKingdomId,captured,killed,pursuerLosses,remaining:countUnits(army.units||{}),pursuerPrisoners:pursuer.prisoners||0};
}

export function getFieldArmyStatus(world) {
  return clone((world.fieldArmies||[]).map(a=>({...a,originName:findKingdom(world,a.originId)?.name||a.originId,targetName:findKingdom(world,a.targetId)?.name||a.targetId})));
}

// حصار القلاع: تقدم زمني وإمدادات وتحصينات ونتيجة اختراق قابلة للاختبار.
export function startSiege(world, armyId) {
  world.fieldArmies ||= [];
  const army=world.fieldArmies.find(a=>a.id===armyId);
  if(!army) throw new Error('الجيش الميداني غير موجود');
  if(army.status!=='arrived') throw new Error('يجب أن يصل الجيش قبل بدء الحصار');
  const attacker=findKingdom(world,army.originId), defender=findKingdom(world,army.targetId);
  if(!attacker||!defender) throw new Error('بيانات طرفي الحصار غير مكتملة');
  if(world.fieldArmies.some(a=>a.targetId===army.targetId&&a.status==='besieging')) throw new Error('القلعة محاصرة بالفعل');
  if(defender.occupiedBy) throw new Error('المملكة واقعة تحت الاحتلال بالفعل');
  const wood=100, iron=50, dailyFood=Math.max(1,Math.ceil(army.soldiers/100)), initialSupply=dailyFood*5;
  if(attacker.wood<wood||attacker.iron<iron||attacker.food<initialSupply) throw new Error('معسكر الحصار يحتاج 100 خشب و50 حديدًا وإمداد طعام يكفي 5 أيام');
  attacker.wood-=wood; attacker.iron-=iron; attacker.food-=initialSupply;
  defender.fortification ??= 50;
  army.status='besieging'; army.siegeProgress=0; army.siegeDays=0; army.siegeCamp=true;
  army.siegeSupply=initialSupply;
  addEvent(world,`بدأ جيش ${attacker.name} حصار ${defender.name} وأقام معسكرًا حول تحصيناتها.`,'siege');
  return clone(army);
}

export function reinforceSiegeDefenses(world, kingdomId) {
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  const active=(world.fieldArmies||[]).find(a=>a.targetId===kingdomId&&a.status==='besieging');
  if(!active) throw new Error('لا يوجد حصار نشط على المملكة');
  if(k.treasury<80||k.food<40) throw new Error('تعزيز الدفاع يحتاج 80 ذهبًا و40 طعامًا');
  k.treasury-=80; k.food-=40; k.fortification=Math.min(100,(k.fortification??50)+12);
  active.siegeProgress=Math.max(0,(active.siegeProgress||0)-5);
  addEvent(world,`عززت ${k.name} دفاعاتها أثناء الحصار.`,'siege');
  return {kingdomId,fortification:k.fortification,siegeProgress:active.siegeProgress};
}


// منشآت دفاعية دائمة: أبراج مراقبة وخندق وبوابة مدعمة.
export const SIEGE_DEFENSE_TYPES = {
  watchtower: {label:'برج مراقبة', wood:110, stone:90, iron:10, max:3, rating:2, wallShield:0},
  moat: {label:'خندق دفاعي', wood:80, stone:140, iron:0, max:2, rating:3, wallShield:1},
  reinforced_gate: {label:'بوابة مدعمة', wood:130, stone:100, iron:55, max:2, rating:2, wallShield:2}
};
export function buildSiegeDefense(world, kingdomId, type, count=1) {
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  const spec=SIEGE_DEFENSE_TYPES[type]; if(!spec) throw new Error('نوع المنشأة الدفاعية غير معروف');
  if(!Number.isInteger(count)||count<1||count>2) throw new Error('عدد المنشآت يجب أن يكون 1 أو 2');
  const defenses=k.siegeDefenses ||= [];
  if(defenses.length+count>6) throw new Error('الحد الأقصى للمنشآت الدفاعية 6');
  if(defenses.filter(x=>x.type===type).length+count>spec.max) throw new Error(`الحد الأقصى لنوع ${spec.label} هو ${spec.max}`);
  const cost={wood:spec.wood*count,stone:spec.stone*count,iron:spec.iron*count};
  for(const [resource,amount] of Object.entries(cost)) if((k[resource]||0)<amount) throw new Error(`موارد غير كافية: المطلوب ${amount} من ${resource}`);
  for(const [resource,amount] of Object.entries(cost)) k[resource]-=amount;
  const created=[];
  for(let i=0;i<count;i++){const item={id:`def-${kingdomId}-${world.tick}-${defenses.length+i}-${type}`,type,label:spec.label,rating:spec.rating,wallShield:spec.wallShield};defenses.push(item);created.push(clone(item));}
  addEvent(world,`أنشأت ${k.name} ${count} من ${spec.label} لتعزيز دفاعاتها.`,'defense');
  return {kingdomId,created,cost,total:defenses.length,defenseRating:defenses.reduce((n,x)=>n+x.rating,0)};
}
export function getSiegeDefenseOptions(){return clone(Object.entries(SIEGE_DEFENSE_TYPES).map(([type,s])=>({type,...s})));}
export function getKingdomDefenses(world,kingdomId){const k=findKingdom(world,kingdomId);if(!k) throw new Error('المملكة غير موجودة');const defenses=k.siegeDefenses||[];return {kingdomId,fortification:k.fortification??50,defenses:clone(defenses),rating:defenses.reduce((n,x)=>n+x.rating,0),wallShield:defenses.reduce((n,x)=>n+x.wallShield,0)};}

// آليات حصار قابلة للبناء والتخصيص لجيش ميداني داخل معسكر الحصار.
export const SIEGE_ENGINE_TYPES = {
  trebuchet: {label:'منجنيق', wood:180, iron:45, buildDays:4, progress:5, wallDamage:3, max:2},
  siege_tower: {label:'برج حصار', wood:240, iron:35, buildDays:5, progress:7, wallDamage:2, max:2},
  battering_ram: {label:'كبش ضارب', wood:150, iron:70, buildDays:3, progress:4, wallDamage:5, max:2}
};
export function buildSiegeEngine(world, armyId, type, count=1) {
  const army=(world.fieldArmies||[]).find(a=>a.id===armyId);
  if(!army || army.status!=='besieging' || !army.siegeCamp) throw new Error('يجب وجود جيش داخل معسكر حصار نشط');
  const spec=SIEGE_ENGINE_TYPES[type]; if(!spec) throw new Error('نوع آلية الحصار غير معروف');
  if(!Number.isInteger(count)||count<1||count>2) throw new Error('عدد الآليات يجب أن يكون 1 أو 2');
  const currentEngines=army.siegeEngines || [];
  if(currentEngines.length+count>6) throw new Error('الحد الأقصى لآليات الحصار في الجيش الواحد 6');
  if(currentEngines.filter(e=>e.type===type).length+count>spec.max) throw new Error(`الحد الأقصى لنوع ${spec.label} هو ${spec.max}`);
  const attacker=findKingdom(world,army.originId); if(!attacker) throw new Error('المملكة المهاجمة غير موجودة');
  const wood=spec.wood*count, iron=spec.iron*count;
  if(attacker.wood<wood||attacker.iron<iron) throw new Error(`موارد غير كافية؛ المطلوب ${wood} خشب و${iron} حديد`);
  attacker.wood-=wood; attacker.iron-=iron;
  const engines=army.siegeEngines ||= [];
  const created=[];
  for(let i=0;i<count;i++) { const engine={id:`engine-${army.id}-${world.tick}-${engines.length+i}-${type}`,type,label:spec.label,status:'building',daysRemaining:spec.buildDays,progressBonus:spec.progress,wallDamage:spec.wallDamage}; engines.push(engine); created.push(clone(engine)); }
  addEvent(world,`بدأ جيش ${attacker.name} تجهيز ${count} من ${spec.label} للحصار.`,'siege');
  return {armyId,created,cost:{wood,iron},total:engines.length};
}
export function getSiegeEngineOptions() {
  return clone(Object.entries(SIEGE_ENGINE_TYPES).map(([type,s])=>({type,...s})));
}

export function advanceSieges(world, days=1) {
  if(!Number.isInteger(days)||days<1||days>30) throw new Error('عدد أيام الحصار يجب أن يكون بين 1 و30');
  const updates=[];
  for(const army of world.fieldArmies||[]) {
    if(army.status!=='besieging') continue;
    const attacker=findKingdom(world,army.originId), defender=findKingdom(world,army.targetId);
    if(!attacker||!defender) continue;
    for(let day=0;day<days&&army.status==='besieging';day++) {
      army.siegeDays=(army.siegeDays||0)+1;
      const foodNeed=Math.max(1,Math.ceil(army.soldiers/100));
      if((army.siegeSupply||0)>=foodNeed) army.siegeSupply-=foodNeed;
      else {
        const losses=Math.min(army.soldiers,Math.max(1,Math.ceil(army.soldiers*0.025)));
        army.soldiers-=losses; army.strength=Math.max(0,Math.floor(army.strength*0.97));
      }
      const fort=defender.fortification??50;
      for(const engine of (army.siegeEngines||[])) if(engine.status==='building') { engine.daysRemaining=Math.max(0,(engine.daysRemaining||0)-1); if(engine.daysRemaining===0) { engine.status='ready'; addEvent(world,`اكتمل تجهيز ${engine.label} لجيش الحصار.`,'siege'); } }
      const activeEngines=(army.siegeEngines||[]).filter(e=>e.status==='ready');
      const engineBonus=activeEngines.reduce((n,e)=>n+e.progressBonus,0);
      const defenses=defender.siegeDefenses||[];
      const defenseRating=defenses.reduce((n,x)=>n+(x.rating||0),0);
      const dailyProgress=Math.max(1,Math.floor(army.strength/Math.max(30,fort*3))+engineBonus-defenseRating);
      const rawWallDamage=activeEngines.reduce((n,e)=>n+e.wallDamage,0);
      const wallShield=defenses.reduce((n,x)=>n+(x.wallShield||0),0);
      const wallDamage=Math.max(0,rawWallDamage-wallShield);
      if(wallDamage>0) defender.fortification=Math.max(0,fort-wallDamage);
      army.siegeProgress=Math.min(100,(army.siegeProgress||0)+dailyProgress);
    }
    updates.push(clone(army));
  }
  world.tick+=1;
  return {advancedDays:days,updates};
}

export function resolveSiege(world, armyId) {
  const army=(world.fieldArmies||[]).find(a=>a.id===armyId);
  if(!army) throw new Error('جيش الحصار غير موجود');
  if(army.status!=='besieging') throw new Error('هذا الجيش لا ينفذ حصارًا حاليًا');
  if((army.siegeProgress||0)<100) throw new Error('لم يحدث اختراق بعد؛ يجب مواصلة الحصار');
  const attacker=findKingdom(world,army.originId), defender=findKingdom(world,army.targetId);
  const garrison=armyUnitsFor(defender), defenders=countUnits(garrison);
  const losses=Math.min(defenders,Math.ceil(defenders*0.3));
  let remaining=losses;
  for(const type of ['infantry','archers','cavalry']) { const n=Math.min(garrison[type]||0,remaining); garrison[type]=(garrison[type]||0)-n; remaining-=n; }
  defender.armyUnits=clone(garrison); defender.army=Math.max(0,(defender.army||defenders)-losses);
  defender.stability=Math.max(0,defender.stability-20); defender.legitimacy=Math.max(0,defender.legitimacy-10);
  defender.occupiedBy=attacker.id; defender.fortification=Math.max(0,(defender.fortification??50)-35);
  army.status='breached'; army.resolvedYear=world.year; army.defenderLosses=losses;
  addEvent(world,`اخترق جيش ${attacker.name} دفاعات ${defender.name} وفرض احتلالًا عسكريًا على المملكة.`,'siege');
  return {army:clone(army),occupier:attacker.id,occupiedKingdom:defender.id,defenderLosses:losses,fortificationRemaining:defender.fortification};
}

export function getSiegeStatus(world) {
  return clone((world.fieldArmies||[]).filter(a=>a.status==='besieging'||a.status==='breached').map(a=>({...a,attackerName:findKingdom(world,a.originId)?.name||a.originId,defenderName:findKingdom(world,a.targetId)?.name||a.targetId,fortification:findKingdom(world,a.targetId)?.fortification??50})));
}


// جيش الإغاثة وفك الحصار عبر معركة ميدانية حاسمة.
export function dispatchReliefArmy(world, kingdomId, besiegedKingdomId, units) {
 const besieged=findKingdom(world,besiegedKingdomId), origin=findKingdom(world,kingdomId);
 if(!origin||!besieged) throw new Error('المملكة أو الوجهة غير موجودة');
 const siege=(world.fieldArmies||[]).find(a=>a.targetId===besiegedKingdomId&&a.status==='besieging');
 if(!siege) throw new Error('لا يوجد حصار نشط على المملكة المحددة');
 if(kingdomId===siege.originId||kingdomId===besiegedKingdomId) throw new Error('اختر مملكة حليفة لإرسال جيش الإغاثة');
 if(!units||typeof units!=='object') throw new Error('حدد أعداد وحدات الإغاثة');
 const requested={infantry:units.infantry??0,archers:units.archers??0,cavalry:units.cavalry??0};
 for(const n of Object.values(requested)) if(!Number.isInteger(n)||n<0) throw new Error('أعداد الوحدات يجب أن تكون صحيحة وغير سالبة');
 const soldiers=countUnits(requested); if(soldiers<1) throw new Error('يجب إرسال جندي واحد على الأقل');
 const available=armyUnitsFor(origin);
 for(const type of Object.keys(requested)) if(requested[type]>(available[type]||0)) throw new Error(`عدد ${type} المطلوب أكبر من المتاح`);
 const a=positionFor(origin),b=positionFor(besieged),distanceKm=Math.round(Math.hypot(b.x-a.x,b.y-a.y));
 const travelDays=Math.max(1,Math.ceil(distanceKm/80)),dailyFood=Math.max(1,Math.ceil(soldiers/100)),supplyFood=dailyFood*travelDays;
 if(origin.food<supplyFood) throw new Error(`الطعام غير كافٍ لجيش الإغاثة؛ المطلوب ${supplyFood}`);
 origin.food-=supplyFood; for(const type of Object.keys(requested)) available[type]=(available[type]||0)-requested[type];
 origin.armyUnits=clone(available);origin.army=Math.max(0,(origin.army||0)-soldiers);world.fieldArmies ||= [];
 const relief={id:`relief-${world.tick}-${kingdomId}-${world.fieldArmies.length+1}`,kingdomId,originId:kingdomId,targetId:besiegedKingdomId,units:requested,soldiers,strength:strengthUnits(requested),distanceKm,travelDays,daysRemaining:travelDays,supplyFood,dailyFood,status:'relief_marching',mission:'relief',relievesArmyId:siege.id,createdYear:world.year};
 world.fieldArmies.push(relief);addEvent(world,`تحرك جيش إغاثة من ${origin.name} لفك حصار ${besieged.name}؛ الوصول خلال ${travelDays} أيام.`,'relief');return clone(relief);
}
export function resolveReliefBattle(world, reliefArmyId) {
 const relief=(world.fieldArmies||[]).find(a=>a.id===reliefArmyId&&a.mission==='relief');
 if(!relief) throw new Error('جيش الإغاثة غير موجود'); if(relief.status!=='arrived') throw new Error('يجب أن يصل جيش الإغاثة قبل بدء المعركة');
 const besieged=findKingdom(world,relief.targetId),siege=(world.fieldArmies||[]).find(a=>a.id===relief.relievesArmyId&&a.status==='besieging');
 if(!siege) throw new Error('الحصار انتهى أو لم يعد نشطًا');
 const attacker=findKingdom(world,siege.originId),reliefKingdom=findKingdom(world,relief.originId);
 const reliefPower=Math.floor(relief.strength*(reliefKingdom.armyReadiness??50)/100),besiegerPower=Math.floor((siege.strength||0)*(attacker.armyReadiness??50)/100),won=reliefPower>besiegerPower;
 const reliefLosses=Math.min(relief.soldiers,Math.ceil(relief.soldiers*(won?.2:.45))),besiegerLosses=Math.min(siege.soldiers,Math.ceil(siege.soldiers*(won?.5:.18)));
 const applyLoss=(army,loss)=>{let left=loss;for(const t of ['infantry','archers','cavalry']){const n=Math.min(army.units?.[t]||0,left);if(army.units)army.units[t]=(army.units[t]||0)-n;left-=n;}army.soldiers=Math.max(0,army.soldiers-loss);army.strength=strengthUnits(army.units||{});};
 applyLoss(relief,reliefLosses);applyLoss(siege,besiegerLosses);relief.status=won?'relief_victory':'relief_defeat';relief.resolvedYear=world.year;relief.losses=reliefLosses;siege.reliefBattleLosses=besiegerLosses;
 if(won){siege.status='relieved';siege.siegeCamp=false;siege.siegeProgress=0;siege.siegeSupply=0;siege.siegeEngines=(siege.siegeEngines||[]).map(e=>({...e,status:'abandoned'}));besieged.stability=Math.min(100,besieged.stability+8);besieged.legitimacy=Math.min(100,besieged.legitimacy+4);addEvent(world,`نجح جيش الإغاثة في فك حصار ${besieged.name}.`,'relief');}
 else {besieged.stability=Math.max(0,besieged.stability-5);addEvent(world,`فشل جيش الإغاثة واستمر حصار ${besieged.name}.`,'relief');}
 return {winner:won?relief.originId:siege.originId,reliefVictory:won,reliefLosses,besiegerLosses,reliefArmy:clone(relief),besieger:clone(siege),siegeLifted:won};
}


// الاستطلاع والتجسس العسكري: مهمات مؤجلة بنتائج حتمية قابلة للاختبار.
export const INTELLIGENCE_MISSIONS = {
  scout_army: {label:'استطلاع الجيش', cost:90, days:2},
  inspect_fortress: {label:'مراقبة القلعة', cost:110, days:3},
  survey_economy: {label:'مسح الموارد والاقتصاد', cost:100, days:2}
};
export function getIntelligenceMissionOptions(){
  return clone(Object.entries(INTELLIGENCE_MISSIONS).map(([id,x])=>({id,...x})));
}
function intelligenceSecurity(world, kingdom){
  const towers=(kingdom.siegeDefenses||[]).filter(x=>x.type==='watchtower').length;
  const spymaster=world.councils?.[kingdom.id]?.spymaster?12:0;
  return Math.min(70,(kingdom.counterIntelLevel||0)*10+towers*8+spymaster);
}
export function improveCounterintelligence(world, kingdomId){
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  const level=k.counterIntelLevel||0; if(level>=3) throw new Error('وصلت الحماية المضادة إلى المستوى الأقصى');
  const cost=150*(level+1); if(k.treasury<cost) throw new Error(`تحتاج ${cost} ذهب لتطوير الحماية المضادة`);
  k.treasury-=cost;k.counterIntelLevel=level+1;
  addEvent(world,`طورت ${k.name} جهاز مكافحة التجسس إلى المستوى ${k.counterIntelLevel}.`,'intelligence');
  return {kingdomId,level:k.counterIntelLevel,cost,security:intelligenceSecurity(world,k)};
}
export function launchIntelligenceMission(world, kingdomId, targetKingdomId, type, agentSkill=60, secrecy=60){
  const origin=findKingdom(world,kingdomId),target=findKingdom(world,targetKingdomId);
  if(!origin||!target) throw new Error('المملكة المرسلة أو الهدف غير موجودة');
  if(kingdomId===targetKingdomId) throw new Error('لا يمكن التجسس على المملكة نفسها');
  const spec=INTELLIGENCE_MISSIONS[type]; if(!spec) throw new Error('نوع مهمة الاستطلاع غير معروف');
  if(!Number.isInteger(agentSkill)||agentSkill<1||agentSkill>100) throw new Error('خبرة الجاسوس يجب أن تكون بين 1 و100');
  if(!Number.isInteger(secrecy)||secrecy<1||secrecy>100) throw new Error('السرية يجب أن تكون بين 1 و100');
  if(origin.treasury<spec.cost) throw new Error(`الخزانة تحتاج ${spec.cost} ذهب لإرسال المهمة`);
  world.spyMissions ||= []; world.intelligenceReports ||= [];
  const active=world.spyMissions.filter(m=>m.originId===kingdomId&&m.status==='pending').length;
  if(active>=3) throw new Error('الحد الأقصى ثلاث مهمات استطلاع نشطة للمملكة');
  origin.treasury-=spec.cost;
  const mission={id:`spy-${world.tick}-${kingdomId}-${world.spyMissions.length+1}`,originId:kingdomId,targetId:targetKingdomId,type,label:spec.label,agentSkill,secrecy,cost:spec.cost,daysRemaining:spec.days,status:'pending',createdYear:world.year};
  world.spyMissions.push(mission);
  addEvent(world,`أرسلت ${origin.name} مهمة سرية (${spec.label}) إلى أراضي ${target.name}.`,'intelligence');
  return clone(mission);
}
function intelligencePayload(world, target, type){
  if(type==='scout_army') return {army:target.army||0,armyUnits:clone(armyUnitsFor(target)),readiness:target.armyReadiness??50,fieldArmies:(world.fieldArmies||[]).filter(a=>a.originId===target.id&&['marching','arrived','besieging','relief_marching'].includes(a.status)).map(a=>({id:a.id,targetId:a.targetId,soldiers:a.soldiers,status:a.status,daysRemaining:a.daysRemaining??0}))};
  if(type==='inspect_fortress') return {fortification:target.fortification??50,defenses:clone(target.siegeDefenses||[]),occupiedBy:target.occupiedBy||null};
  return {treasury:target.treasury,food:target.food,wood:target.wood,stone:target.stone,iron:target.iron,population:target.population,taxRate:target.taxRate};
}
export function advanceIntelligenceMissions(world, days=1){
  if(!Number.isInteger(days)||days<1||days>30) throw new Error('عدد أيام التقدم يجب أن يكون بين 1 و30');
  world.spyMissions ||= []; world.intelligenceReports ||= []; const completed=[];
  for(const mission of world.spyMissions){
    if(mission.status!=='pending') continue;
    mission.daysRemaining=Math.max(0,mission.daysRemaining-days);
    if(mission.daysRemaining>0) continue;
    const target=findKingdom(world,mission.targetId),origin=findKingdom(world,mission.originId);
    if(!target||!origin){mission.status='cancelled';continue;}
    const security=intelligenceSecurity(world,target);
    const relation=origin.relations?.[target.id]||0;
    const successScore=mission.agentSkill+Math.floor(mission.secrecy*.12)+Math.floor(relation*.08)-Math.floor(security*.45);
    const detectedScore=security+Math.floor((100-mission.secrecy)*.42)+Math.floor(mission.agentSkill*.12);
    const success=successScore>=48;
    const detected=detectedScore>=58;
    mission.status=success?'success':'failed';mission.detected=detected;mission.resolvedYear=world.year;
    let report=null;
    if(success){
      report={id:`intel-${mission.id}`,missionId:mission.id,ownerId:mission.originId,targetId:mission.targetId,type:mission.type,label:mission.label,year:world.year,detected,payload:intelligencePayload(world,target,mission.type)};
      world.intelligenceReports.unshift(report);
    }
    if(detected){target.stability=Math.max(0,target.stability-2);addEvent(world,`اكتشفت ${target.name} نشاطًا استخباراتيًا أجنبيًا.`,'intelligence');}
    else addEvent(world,`${success?'نجحت':'فشلت'} مهمة ${mission.label} المرسلة من ${origin.name} إلى ${target.name}${success?' وعادت بمعلومات':' دون معلومات موثوقة'}.`,'intelligence');
    mission.reportId=report?.id||null;completed.push(clone(mission));
  }
  world.tick+=1;
  return {advancedDays:days,completed,missions:clone(world.spyMissions.filter(m=>m.status==='pending'))};
}
export function getIntelligenceStatus(world, kingdomId){
  const k=findKingdom(world,kingdomId); if(!k) throw new Error('المملكة غير موجودة');
  return {kingdomId,security:intelligenceSecurity(world,k),counterIntelLevel:k.counterIntelLevel||0,missions:clone((world.spyMissions||[]).filter(m=>m.originId===kingdomId)),reports:clone((world.intelligenceReports||[]).filter(r=>r.ownerId===kingdomId))};
}


// التجارة البرية: قوافل ذات حمولة ممولة مسبقًا، مرافقة عسكرية ومخاطر طريق قابلة للاختبار.
export const TRADE_GOODS = {
  food:{label:'الطعام',price:2}, wood:{label:'الخشب',price:4}, stone:{label:'الحجر',price:5}, iron:{label:'الحديد',price:8}
};
export function getTradeOptions(){return {goods:clone(Object.entries(TRADE_GOODS).map(([id,x])=>({id,...x}))),maxQuantity:500};}
function activeTradeTreaty(world,a,b){return (world.diplomacy||[]).some(d=>d.status==='active'&&d.type==='trade'&&((d.from===a&&d.to===b)||(d.from===b&&d.to===a)));}
function armyUnitsForTrade(k){return k.armyUnits||{infantry:k.army||0,archers:0,cavalry:0};}
export function dispatchCaravan(world,originId,targetId,good,quantity,escort=0){
 const origin=findKingdom(world,originId),target=findKingdom(world,targetId);
 if(!origin||!target||originId===targetId)throw new Error('اختيار مملكتي القافلة غير صالح');
 if(!activeTradeTreaty(world,originId,targetId))throw new Error('يشترط وجود اتفاق تجاري نشط بين المملكتين');
 const spec=TRADE_GOODS[good];if(!spec)throw new Error('نوع البضاعة غير معروف');
 if(!Number.isInteger(quantity)||quantity<1||quantity>500)throw new Error('الكمية يجب أن تكون بين 1 و500');
 if(!Number.isInteger(escort)||escort<0||escort>1000)throw new Error('عدد الحراس يجب أن يكون بين 0 و1000');
 if((origin[good]||0)<quantity)throw new Error(`مخزون ${spec.label} غير كافٍ`);
 const total=quantity*spec.price;if(target.treasury<total)throw new Error(`تحتاج المملكة المشترية إلى ${total} ذهب`);
 const units=armyUnitsForTrade(origin),available=(units.infantry||0)+(units.archers||0)+(units.cavalry||0);
 if(escort>available)throw new Error('عدد الحراس أكبر من الجيش المتاح');
 const posA=origin.mapPosition||{x:0,y:0},posB=target.mapPosition||{x:0,y:0};
 const distanceKm=Math.max(10,Math.round(Math.hypot(posB.x-posA.x,posB.y-posA.y)*2));
 const travelDays=Math.max(1,Math.ceil(distanceKm/100));
 origin[good]-=quantity;target.treasury-=total;
 let remaining=escort;const escortUnits={infantry:0,archers:0,cavalry:0};
 for(const type of ['infantry','archers','cavalry']){const n=Math.min(units[type]||0,remaining);escortUnits[type]=n;units[type]=(units[type]||0)-n;remaining-=n;}
 origin.armyUnits=clone(units);origin.army=Math.max(0,available-escort);
 world.caravans ||= [];
 const caravan={id:`caravan-${world.tick}-${originId}-${world.caravans.length+1}`,originId,targetId,good,goodLabel:spec.label,quantity,pricePerUnit:spec.price,escrow:total,distanceKm,travelDays,daysRemaining:travelDays,escort:escortUnits,escortSoldiers:escort,status:'travelling',createdYear:world.year};
 world.caravans.push(caravan);addEvent(world,`انطلقت قافلة ${spec.label} من ${origin.name} إلى ${target.name} بحمولة ${quantity} وحدة وحراسة ${escort} جنديًا.`,'trade');return clone(caravan);
}
export function advanceCaravans(world,days=1){
 if(!Number.isInteger(days)||days<1||days>30)throw new Error('عدد أيام تقدم القوافل يجب أن يكون بين 1 و30');
 world.caravans ||= [];const completed=[];
 for(const c of world.caravans){if(c.status!=='travelling')continue;c.daysRemaining=Math.max(0,c.daysRemaining-days);if(c.daysRemaining>0)continue;
  const origin=findKingdom(world,c.originId),target=findKingdom(world,c.targetId);if(!origin||!target){c.status='cancelled';continue;}
  const escort=c.escortSoldiers||0;const risk=Math.max(5,Math.min(65,Math.floor(c.distanceKm/12)-Math.floor(escort/18)-Math.min(25,c.escortBonus||0)));
  const roll=(c.quantity*7+c.distanceKm*3+c.createdYear+c.id.length)%100;const raided=roll<risk;
  const lost=raided?Math.min(c.quantity,Math.max(1,Math.ceil(c.quantity*(risk-roll+10)/100))):0;
  const delivered=c.quantity-lost;const payment=delivered*c.pricePerUnit;target[c.good]=(target[c.good]||0)+delivered;origin.treasury+=payment;target.treasury+=c.escrow-payment;
  let guardLoss=raided?Math.min(escort,Math.ceil(escort*(risk/100)*.35)):0;let left=escort-guardLoss;const returned={infantry:0,archers:0,cavalry:0};
  for(const type of ['infantry','archers','cavalry']){const n=c.escort?.[type]||0,loss=Math.min(n,guardLoss);returned[type]=n-loss;guardLoss-=loss;}
  const current=armyUnitsForTrade(origin);for(const type of ['infantry','archers','cavalry'])current[type]=(current[type]||0)+returned[type];origin.armyUnits=clone(current);origin.army=(current.infantry||0)+(current.archers||0)+(current.cavalry||0);
  c.status=raided?'raided':'delivered';c.delivered=delivered;c.lost=lost;c.payment=payment;c.guardLoss=escort-left;c.resolvedYear=world.year;
  addEvent(world,raided?`تعرضت قافلة ${origin.name} إلى ${target.name} للنهب؛ وصلت ${delivered} من ${c.quantity} وحدة وفُقد ${lost}.`:`وصلت قافلة ${origin.name} إلى ${target.name} بسلام وتم تسليم ${delivered} وحدة.`,'trade');completed.push(clone(c));
 }
 world.tick+=1;return {advancedDays:days,completed,caravans:clone(world.caravans.filter(c=>c.status==='travelling'))};
}
export function getCaravanStatus(world){return clone(world.caravans||[]);}

// الأسواق المحلية: أسعار ديناميكية تتأثر بالمخزون والإنتاج والاستهلاك والضرائب.
export const MARKET_GOODS = {
 food:{label:'الطعام',base:2,target:180,production:'farm'},
 wood:{label:'الخشب',base:4,target:120,production:'lumber'},
 stone:{label:'الحجر',base:5,target:100,production:'quarry'},
 iron:{label:'الحديد',base:8,target:70,production:null}
};
function ensureMarket(k){k.marketStock ||= {food:180,wood:120,stone:100,iron:70};for(const [id,s] of Object.entries(MARKET_GOODS))k.marketStock[id]??=s.target;}
function marketPrice(k,good){const spec=MARKET_GOODS[good];ensureMarket(k);const ratio=spec.target/Math.max(1,k.marketStock[good]);return Math.max(1,Math.min(spec.base*3,Math.round(spec.base*Math.max(.5,Math.min(3,ratio))*100)/100));}
export function getMarketStatus(world,kingdomId){const k=findKingdom(world,kingdomId);if(!k)throw new Error('المملكة غير موجودة');ensureMarket(k);return {kingdomId,kingdomName:k.name,treasury:k.treasury,taxRate:k.taxRate,marketStock:clone(k.marketStock),goods:Object.entries(MARKET_GOODS).map(([id,s])=>({id,label:s.label,basePrice:s.base,price:marketPrice(k,id),stock:k.marketStock[id],kingdomStock:k[id]||0}))};}
export function executeMarketOrder(world,kingdomId,side,good,quantity){const k=findKingdom(world,kingdomId);if(!k)throw new Error('المملكة غير موجودة');if(!['buy','sell'].includes(side))throw new Error('نوع العملية غير صالح');const spec=MARKET_GOODS[good];if(!spec)throw new Error('السلعة غير معروفة');if(!Number.isInteger(quantity)||quantity<1||quantity>500)throw new Error('الكمية يجب أن تكون بين 1 و500');ensureMarket(k);const price=marketPrice(k,good),gross=Math.round(price*quantity*100)/100;let tax=0,total=gross;
 if(side==='buy'){if(k.marketStock[good]<quantity)throw new Error('مخزون السوق غير كافٍ');if(k.treasury<gross)throw new Error('ذهب المملكة غير كافٍ');k.marketStock[good]-=quantity;k[good]=(k[good]||0)+quantity;k.treasury-=gross;}
 else {if((k[good]||0)<quantity)throw new Error('مخزون المملكة غير كافٍ');tax=Math.round(gross*k.taxRate/100*100)/100;total=gross-tax;if(k.treasury<0)throw new Error('الخزانة غير صالحة');k[good]-=quantity;k.marketStock[good]+=quantity;k.treasury+=total;}
 addEvent(world,`${side==='buy'?'اشترت':'باعت'} ${k.name} ${quantity} من ${spec.label} بسعر ${price} ذهب للوحدة${tax?` بعد ضريبة ${tax}`:''}.`,'market');return {kingdomId,side,good,quantity,unitPrice:price,gross,tax,total,treasury:k.treasury,kingdomStock:k[good],marketStock:k.marketStock[good]};}
export function advanceEconomyDays(world,days=1){if(!Number.isInteger(days)||days<1||days>30)throw new Error('أيام الاقتصاد يجب أن تكون بين 1 و30');const reports=[];for(const k of world.kingdoms){ensureMarket(k);let produced={food:0,wood:0,stone:0,iron:0},consumed=0;for(let d=0;d<days;d++){const foodOut=(k.buildings.farm||0)*12,woodOut=(k.buildings.lumber||0)*8,stoneOut=(k.buildings.quarry||0)*6,ironOut=(k.buildings.mine||0)*4,foodNeed=Math.max(1,Math.ceil(k.population/1000));produced.food+=foodOut;produced.wood+=woodOut;produced.stone+=stoneOut;produced.iron+=ironOut;consumed+=foodNeed;k.food+=foodOut-foodNeed;k.wood+=woodOut;k.stone+=stoneOut;k.iron=(k.iron||0)+ironOut;const surplusFood=Math.max(0,foodOut-foodNeed);k.marketStock.food=Math.max(0,Math.min(2000,k.marketStock.food+Math.floor(surplusFood*.25)));k.marketStock.wood=Math.max(0,Math.min(2000,k.marketStock.wood+Math.floor(woodOut*.2)));k.marketStock.stone=Math.max(0,Math.min(2000,k.marketStock.stone+Math.floor(stoneOut*.2)));k.marketStock.iron=Math.max(0,Math.min(2000,k.marketStock.iron+Math.floor(ironOut*.2)));const taxIncome=Math.floor(k.population*k.taxRate/10000);k.treasury+=taxIncome+(k.buildings.market||0)*2;if(k.annexedBy){const sovereign=findKingdom(world,k.annexedBy),due=(taxIncome*(k.annexation?.tributeRate??20)/100)+(k.annexation?.tributeRemainder||0),tribute=Math.floor(due);if(k.annexation)k.annexation.tributeRemainder=Number((due-tribute).toFixed(6));if(sovereign&&sovereign.id!==k.id&&tribute>0){k.treasury=Math.max(0,k.treasury-tribute);sovereign.treasury+=tribute;k.annexation.lastTribute=(k.annexation.lastTribute||0)+tribute;}}if(k.food<0){k.stability=Math.max(0,k.stability-1);k.population=Math.max(100,k.population-Math.ceil(k.population*.001));k.food=0;}else if(k.food>1500)k.food=1500;}
 reports.push({kingdomId:k.id,days,produced,foodConsumed:consumed,foodStock:k.food,treasury:k.treasury,prices:getMarketStatus(world,k.id).goods.map(g=>({good:g.id,price:g.price,marketStock:g.stock}))});}world.tick+=days;world.year+=Math.floor(days/360);return {advancedDays:days,kingdoms:reports};}

// نظام المدن والسكان والقوى العاملة: محاكاة يومية قابلة للاختبار.
const CITY_JOBS = {
  farmers:{label:'المزارعون',building:'farm',capacity:120,foodPerWorker:0.18},
  lumberjacks:{label:'الحطابون',building:'lumber',capacity:90,woodPerWorker:0.12},
  quarrymen:{label:'عمال المحاجر',building:'quarry',capacity:75,stonePerWorker:0.09},
  miners:{label:'عمال المناجم',building:'mine',capacity:60,ironPerWorker:0.06},
  artisans:{label:'الحرفيون',building:'workshop',capacity:80,goldPerWorker:0.08}
};
function ensureCity(k){
  k.city ||= {housing:Math.max(5000,k.population),housingLevel:0,workers:{farmers:0,lumberjacks:0,quarrymen:0,miners:0,artisans:0},happiness:60,livingStandard:50,employment:0};
  k.city.workers ||= {farmers:0,lumberjacks:0,quarrymen:0,miners:0,artisans:0};
  for(const id of Object.keys(CITY_JOBS)) k.city.workers[id] ||= 0;
  return k.city;
}
export function getCityStatus(world,kingdomId){
  const k=findKingdom(world,kingdomId);if(!k)throw new Error('المملكة غير موجودة');const c=ensureCity(k);
  const employed=Object.values(c.workers).reduce((a,b)=>a+b,0),available=Math.max(0,k.population-Math.ceil(k.population*.35));
  return {kingdomId,name:k.name,population:k.population,housingCapacity:c.housing,freeHousing:Math.max(0,c.housing-k.population),workers:clone(c.workers),employed,availableWorkers:Math.max(0,available-employed),employment:Math.round(employed/Math.max(1,available)*100),happiness:c.happiness,livingStandard:c.livingStandard,jobOptions:Object.entries(CITY_JOBS).map(([id,j])=>({id,label:j.label,building:j.building,capacity:(k.buildings[j.building]||0)*j.capacity}))};
}
export function assignCityWorkers(world,kingdomId,job,count){
  const k=findKingdom(world,kingdomId);if(!k)throw new Error('المملكة غير موجودة');const spec=CITY_JOBS[job];if(!spec)throw new Error('الوظيفة غير معروفة');if(!Number.isInteger(count)||count<0||count>10000)throw new Error('عدد العمال غير صالح');
  const c=ensureCity(k),old=c.workers[job]||0,employed=Object.values(c.workers).reduce((a,b)=>a+b,0),available=Math.max(0,Math.floor(k.population*.65));
  const capacity=(k.buildings[spec.building]||0)*spec.capacity;if(count>capacity)throw new Error(`سعة المباني لهذه الوظيفة ${capacity} عامل فقط`);
  if(employed-old+count>available)throw new Error('لا يوجد عدد كافٍ من العمال المتاحين');c.workers[job]=count;
  addEvent(world,`أعيد توزيع العمال في ${k.name}: ${spec.label} ${count} عامل.`,'city');return getCityStatus(world,kingdomId);
}
export function buildHousing(world,kingdomId,count=1){
  const k=findKingdom(world,kingdomId);if(!k)throw new Error('المملكة غير موجودة');if(!Number.isInteger(count)||count<1||count>20)throw new Error('عدد المساكن يجب أن يكون بين 1 و20');
  const cost={wood:count*80,stone:count*45};for(const [r,n] of Object.entries(cost))if((k[r]||0)<n)throw new Error(`موارد غير كافية: ${r}`);
  k.wood-=cost.wood;k.stone-=cost.stone;const c=ensureCity(k);c.housing+=count*500;c.housingLevel+=count;k.buildings.house=(k.buildings.house||0)+count;
  addEvent(world,`بنت ${k.name} ${count} مساكن جديدة وأصبحت سعة الإسكان ${c.housing}.`,'city');return getCityStatus(world,kingdomId);
}
export function advanceCityDays(world,days=1){
  if(!Number.isInteger(days)||days<1||days>30)throw new Error('أيام محاكاة المدن يجب أن تكون بين 1 و30');const reports=[];
  for(const k of world.kingdoms){const c=ensureCity(k);let growth=0,foodConsumed=0,produced={food:0,wood:0,stone:0,iron:0},wages=0;
    for(let d=0;d<days;d++){
      const w=c.workers,foodOut=Math.floor((w.farmers||0)*.18),woodOut=Math.floor((w.lumberjacks||0)*.12),stoneOut=Math.floor((w.quarrymen||0)*.09),ironOut=Math.floor((w.miners||0)*.06),goldOut=Math.floor((w.artisans||0)*.08);
      produced.food+=foodOut;produced.wood+=woodOut;produced.stone+=stoneOut;produced.iron+=ironOut;wages+=goldOut;
      k.food+=foodOut;k.wood+=woodOut;k.stone+=stoneOut;k.iron=(k.iron||0)+ironOut;
      const need=Math.max(1,Math.ceil(k.population*.002));foodConsumed+=need;k.food-=need;
      const employed=Object.values(w).reduce((a,b)=>a+b,0),available=Math.max(1,Math.floor(k.population*.65));c.employment=Math.min(100,Math.round(employed/available*100));
      const foodSecure=k.food>=0,space=k.population<c.housing;
      c.happiness=Math.max(0,Math.min(100,c.happiness+(foodSecure?1:-4)+(space?1:-2)+(c.employment>=55?1:c.employment<25?-2:0)));
      c.livingStandard=Math.max(0,Math.min(100,Math.round((c.happiness*.55)+(c.employment*.45))));
      if(k.food<0){k.food=0;k.stability=Math.max(0,k.stability-1);const loss=Math.max(1,Math.ceil(k.population*.001));k.population=Math.max(100,k.population-loss);}
      else if(space&&c.happiness>=55&&k.food>=need*3){const inc=Math.max(1,Math.floor(k.population*.0005));k.population+=inc;growth+=inc;}
      if(k.food>2000)k.food=2000;
      k.treasury+=goldOut;
    }
    reports.push({kingdomId:k.id,days,population:k.population,growth,foodConsumed,produced,employed:Object.values(c.workers).reduce((a,b)=>a+b,0),happiness:c.happiness,livingStandard:c.livingStandard,housing:c.housing,treasury:k.treasury});
  }
  world.tick+=days;return {advancedDays:days,kingdoms:reports};
}


// الحياة اليومية والأمن الحضري: أحياء سكانية، حرس، جريمة وانتقال سكاني.
const DISTRICT_TYPES = {
  noble:{label:'حي النبلاء',share:0.06,wealth:90,crime:0.35},
  merchant:{label:'حي التجار',share:0.16,wealth:72,crime:0.75},
  artisan:{label:'حي الحرفيين',share:0.24,wealth:48,crime:0.85},
  worker:{label:'حي العمال',share:0.34,wealth:30,crime:1.1},
  rural:{label:'الأحياء الزراعية',share:0.20,wealth:38,crime:0.65}
};
function ensureUrban(k){
  k.urban ||= {guards:0,policeStations:0,crime:12,security:55,lastIncidents:[],districts:{}};
  const u=k.urban;
  for(const [id,d] of Object.entries(DISTRICT_TYPES)) u.districts[id] ||= {population:Math.floor(k.population*d.share),wealth:d.wealth};
  const sum=Object.values(u.districts).reduce((n,d)=>n+d.population,0);
  u.districts.worker.population+=k.population-sum;
  u.guards ||= 0;u.policeStations ||= 0;u.lastIncidents ||= [];
  return u;
}
export function getUrbanStatus(world,kingdomId){
  const k=findKingdom(world,kingdomId);if(!k)throw new Error('المملكة غير موجودة');const u=ensureUrban(k);
  const districts=Object.entries(u.districts).map(([id,d])=>({id,label:DISTRICT_TYPES[id].label,population:d.population,wealth:d.wealth,crimePressure:DISTRICT_TYPES[id].crime}));
  return {kingdomId,name:k.name,population:k.population,army:k.army,guards:u.guards,policeStations:u.policeStations,crime:u.crime,security:u.security,districts,lastIncidents:clone(u.lastIncidents),stability:k.stability};
}
export function assignCityGuards(world,kingdomId,count){
  const k=findKingdom(world,kingdomId);if(!k)throw new Error('المملكة غير موجودة');
  if(!Number.isInteger(count)||count<0||count>5000)throw new Error('عدد الحراس غير صالح');
  const delta=count-(k.urban?.guards||0);
  if(delta>k.army)throw new Error('عدد الجنود المتاح غير كافٍ لتعيين الحرس');
  const u=ensureUrban(k);
  k.army-=delta;u.guards=count;
  u.security=Math.max(0,Math.min(100,45+Math.floor(count/20)+u.policeStations*8));
  addEvent(world,`أعادت ${k.name} تنظيم حرس المدينة إلى ${count} حارسًا.`,'security');
  return getUrbanStatus(world,kingdomId);
}
export function buildPoliceStation(world,kingdomId,count=1){
  const k=findKingdom(world,kingdomId);if(!k)throw new Error('المملكة غير موجودة');
  if(!Number.isInteger(count)||count<1||count>5)throw new Error('عدد مراكز الشرطة يجب أن يكون بين 1 و5');
  const u=ensureUrban(k),cost={wood:count*100,stone:count*80,treasury:count*120};
  for(const [r,n] of Object.entries(cost))if((k[r]||0)<n)throw new Error(`موارد غير كافية: ${r}`);
  if(u.policeStations+count>10)throw new Error('لا يمكن بناء أكثر من 10 مراكز شرطة');
  k.wood-=cost.wood;k.stone-=cost.stone;k.treasury-=cost.treasury;u.policeStations+=count;
  u.security=Math.min(100,u.security+count*8);
  addEvent(world,`أنشأت ${k.name} ${count} مركز شرطة جديدًا.`,'security');
  return getUrbanStatus(world,kingdomId);
}
export function migratePopulation(world,fromId,toId,count){
  const from=findKingdom(world,fromId),to=findKingdom(world,toId);
  if(!from||!to||fromId===toId)throw new Error('اختيار المملكتين غير صالح');
  if(!Number.isInteger(count)||count<1||count>10000)throw new Error('عدد المهاجرين يجب أن يكون بين 1 و10000');
  const targetCity=ensureCity(to),sourceCity=ensureCity(from);
  if(targetCity.housing-to.population<count)throw new Error('لا توجد مساكن كافية لاستقبال هذا العدد');
  if(from.population-count<100)throw new Error('لا يمكن خفض سكان المملكة عن 100');
  const fee=count*0.1;if(from.treasury<fee)throw new Error('خزانة المملكة المرسلة لا تكفي لتكاليف الانتقال');
  from.population-=count;to.population+=count;from.treasury-=fee;
  const a=ensureUrban(from),b=ensureUrban(to);
  // Preserve the existing district proportions when people move.
  // Migrants are assigned to the worker district; district populations remain internally consistent.
  a.districts.worker.population=Math.max(0,a.districts.worker.population-count);
  b.districts.worker.population+=count;
  addEvent(world,`انتقل ${count} من السكان من ${from.name} إلى ${to.name}.`,'migration');
  return {from:getUrbanStatus(world,fromId),to:getUrbanStatus(world,toId),migrants:count,fee};
}
export function advanceUrbanDays(world,days=1){
  if(!Number.isInteger(days)||days<1||days>30)throw new Error('أيام المحاكاة يجب أن تكون بين 1 و30');
  const reports=[];
  for(const k of world.kingdoms){const u=ensureUrban(k);let incidents=0,arrests=0;
    for(let d=0;d<days;d++){
      const pressure=Object.entries(u.districts).reduce((sum,[id,dist])=>sum+DISTRICT_TYPES[id].crime*(dist.population/Math.max(1,k.population)),0);
      const taxPressure=Math.max(0,k.taxRate-10)*0.7;
      const povertyPressure=Math.max(0,50-(k.city?.livingStandard??50))*0.35;
      const guardEffect=Math.floor(u.guards/35)+u.policeStations*3;
      u.crime=Math.max(0,Math.min(100,Math.round(10+pressure*12+taxPressure+povertyPressure-guardEffect)));
      u.security=Math.max(0,Math.min(100,100-u.crime+Math.floor(u.guards/25)+u.policeStations*4));
      const roll=(world.tick*17+k.id.split('').reduce((a,c)=>a+c.charCodeAt(0),0)+d*13)%100;
      const threshold=Math.max(2,Math.min(65,Math.round(u.crime*.55)));
      if(roll<threshold){
        const severity=1+(roll%3),loss=Math.min(k.treasury, severity*8);
        k.treasury-=loss;incidents++;const caught=u.security>=60&&((roll+u.guards+u.policeStations*7)%100)<Math.min(90,u.security);
        if(caught)arrests++;
        else {k.stability=Math.max(0,k.stability-1);}
        const incident={year:world.year,kind:caught?'arrest':'theft',severity,loss,caught};
        u.lastIncidents.unshift(incident);u.lastIncidents=u.lastIncidents.slice(0,8);
      }
      if(u.crime<18&&u.security>65)k.stability=Math.min(100,k.stability+0.1);
    }
    reports.push({kingdomId:k.id,days,crime:u.crime,security:u.security,guards:u.guards,incidents,arrests,stability:k.stability});
  }
  world.tick+=days;return {advancedDays:days,kingdoms:reports};
}

// Stage 41: deterministic, editable city master plan (10x10 schematic grid).
const URBAN_BUILDINGS = {
  house:{label:'مسكن',zone:['noble','merchant','artisan','worker','rural'],cost:{wood:45,stone:20},housing:120,kind:'residential'},
  manor:{label:'قصر نبيل',zone:['noble'],cost:{wood:110,stone:140,iron:20},housing:40,kind:'residential'},
  market_hall:{label:'سوق',zone:['merchant'],cost:{wood:100,stone:70},kind:'commerce'},
  workshop:{label:'ورشة',zone:['artisan'],cost:{wood:80,stone:55,iron:10},kind:'industry'},
  barracks:{label:'ثكنة',zone:['worker','noble'],cost:{wood:130,stone:100,iron:25},kind:'military'},
  farm:{label:'مزرعة',zone:['rural'],cost:{wood:70,stone:20},kind:'food'},
  police:{label:'مركز حراسة',zone:['worker','merchant','artisan'],cost:{wood:90,stone:80},kind:'security'}
};
const URBAN_ZONES = [
  {id:'noble',label:'النبلاء',x0:0,x1:3,y0:0,y1:3},
  {id:'merchant',label:'التجار',x0:6,x1:9,y0:0,y1:3},
  {id:'artisan',label:'الحرفيون',x0:0,x1:3,y0:6,y1:9},
  {id:'worker',label:'العمال',x0:6,x1:9,y0:6,y1:9},
  {id:'rural',label:'الزراعيون',x0:0,x1:9,y0:0,y1:9}
];
function zoneAt(x,y){
  if(x<=3&&y<=3)return 'noble'; if(x>=6&&y<=3)return 'merchant';
  if(x<=3&&y>=6)return 'artisan'; if(x>=6&&y>=6)return 'worker';
  return 'rural';
}
function ensureCityPlan(k){
  k.cityPlan ||= {width:10,height:10,roads:[],buildings:[],wall:{level:1,gateCount:4},revision:1};
  const p=k.cityPlan;
  if(!p.roads.length){for(let i=0;i<10;i++){p.roads.push({x:5,y:i,level:1});p.roads.push({x:i,y:5,level:1});}}
  return p;
}
export function getCityPlan(world,kingdomId){
  const k=findKingdom(world,kingdomId);if(!k)throw new Error('المملكة غير موجودة');
  const p=ensureCityPlan(k);const cells=[];
  for(let y=0;y<10;y++)for(let x=0;x<10;x++){
    const road=p.roads.find(r=>r.x===x&&r.y===y),building=p.buildings.find(b=>b.x===x&&b.y===y);
    const wall=x===0||y===0||x===9||y===9;const gate=wall&&((x===5)||(y===5));
    cells.push({x,y,zone:zoneAt(x,y),kind:wall?(gate?'gate':'wall'):road?'road':building?'building':'empty',building:building?clone(building):null,wallLevel:p.wall.level});
  }
  return {kingdomId,name:k.name,width:10,height:10,revision:p.revision,wall:clone(p.wall),roads:clone(p.roads),buildings:clone(p.buildings),cells,zones:URBAN_ZONES.map(z=>({id:z.id,label:z.label})),options:Object.entries(URBAN_BUILDINGS).map(([id,v])=>({id,label:v.label,zone:v.zone,cost:v.cost}))};
}
export function buildUrbanBuilding(world,kingdomId,type,x,y){
  const k=findKingdom(world,kingdomId);if(!k)throw new Error('المملكة غير موجودة');
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<1||x>8||y<1||y>8)throw new Error('موقع البناء يجب أن يكون داخل أسوار المدينة');
  const spec=URBAN_BUILDINGS[type];if(!spec)throw new Error('نوع المبنى غير معروف');
  const p=ensureCityPlan(k);if(p.buildings.some(b=>b.x===x&&b.y===y)||p.roads.some(r=>r.x===x&&r.y===y))throw new Error('الموقع مشغول بالفعل');
  const zone=zoneAt(x,y);if(!spec.zone.includes(zone))throw new Error(`هذا المبنى لا يناسب حي ${zone}`);
  const connected=[[x+1,y],[x-1,y],[x,y+1],[x,y-1]].some(([a,b])=>p.roads.some(r=>r.x===a&&r.y===b));
  if(!connected)throw new Error('يجب أن يتصل المبنى بطريق قائم');
  for(const [resource,amount] of Object.entries(spec.cost))if((k[resource]||0)<amount)throw new Error(`موارد غير كافية: ${resource}`);
  for(const [resource,amount] of Object.entries(spec.cost))k[resource]-=amount;
  const building={id:`plot-${kingdomId}-${p.revision+1}`,type,label:spec.label,x,y,zone,kind:spec.kind,level:1};p.buildings.push(building);p.revision++;
  if(spec.housing){const city=ensureCity(k);city.housing+=spec.housing;}
  if(type==='police'){const u=ensureUrban(k);u.policeStations+=1;u.security=Math.min(100,u.security+8);}
  if(type==='barracks')k.buildings.barracks=(k.buildings.barracks||0)+1;
  addEvent(world,`أقيم ${spec.label} في حي ${zone} بمدينة ${k.name}.`,'urban-planning');
  return {building:clone(building),plan:getCityPlan(world,kingdomId),resources:{wood:k.wood,stone:k.stone,iron:k.iron}};
}
export function buildUrbanRoad(world,kingdomId,x,y){
  const k=findKingdom(world,kingdomId);if(!k)throw new Error('المملكة غير موجودة');
  if(!Number.isInteger(x)||!Number.isInteger(y)||x<1||x>8||y<1||y>8)throw new Error('الطريق يجب أن يكون داخل الأسوار');
  const p=ensureCityPlan(k);if(p.roads.some(r=>r.x===x&&r.y===y)||p.buildings.some(b=>b.x===x&&b.y===y))throw new Error('الموقع ليس قطعة أرض خالية');
  const adjacent=[[x+1,y],[x-1,y],[x,y+1],[x,y-1]].some(([a,b])=>a>=0&&a<10&&b>=0&&b<10&&p.roads.some(r=>r.x===a&&r.y===b));
  if(!adjacent)throw new Error('يجب أن يتصل الطريق بشبكة طرق موجودة');
  if(k.wood<25||k.stone<15)throw new Error('الموارد غير كافية لإنشاء الطريق');
  k.wood-=25;k.stone-=15;p.roads.push({x,y,level:1});p.revision++;
  addEvent(world,`تم تمديد طريق جديد في مدينة ${k.name}.`,'urban-planning');
  return getCityPlan(world,kingdomId);
}
export function upgradeCityWall(world,kingdomId){
  const k=findKingdom(world,kingdomId);if(!k)throw new Error('المملكة غير موجودة');const p=ensureCityPlan(k);
  if(p.wall.level>=5)throw new Error('وصلت الأسوار إلى أعلى مستوى');
  const cost={stone:50*p.wall.level,iron:10*p.wall.level,treasury:50*p.wall.level};
  for(const [r,n] of Object.entries(cost))if((k[r]||0)<n)throw new Error(`موارد غير كافية: ${r}`);
  for(const [r,n] of Object.entries(cost))k[r]-=n;p.wall.level++;p.revision++;
  k.fortification=Math.min(100,(k.fortification||50)+8);
  addEvent(world,`تم تدعيم أسوار مدينة ${k.name} إلى المستوى ${p.wall.level}.`,'urban-planning');
  return getCityPlan(world,kingdomId);
}

// مشهد اشتباك ميداني مرئي مرتبط بحالة الجيش الحقيقية على الخادم.
export function getVisualBattleScene(world, armyId) {
  const army=(world.fieldArmies||[]).find(x=>x.id===armyId);
  if(!army) throw new Error('الجيش الميداني غير موجود');
  if(army.status!=='arrived'&&!army.battleReport) throw new Error('لا يظهر مشهد الاشتباك قبل وصول الجيش إلى الوجهة');
  const attacker=findKingdom(world,army.originId), defender=findKingdom(world,army.targetId);
  if(!attacker||!defender) throw new Error('بيانات طرفي المعركة غير مكتملة');
  const attackerRoster=clone(army.visualRoster||makeVisualRoster(army.units||{},army.formation));
  const defenderUnits=clone(armyUnitsFor(defender));
  const defenderRoster=makeVisualRoster(defenderUnits,defender.armyFormation||'balanced');
  const report=army.battleReport||null;
  const fallenIndices=(roster,breakdown,total)=>{
    const losses=Object.values(breakdown||{}).reduce((n,v)=>n+(Number(v)||0),0);
    if(!roster.length||!losses)return [];
    const count=Math.min(roster.length,Math.ceil(roster.length*losses/Math.max(1,total)));
    return Array.from({length:count},(_,i)=>Math.min(roster.length-1,Math.floor((i+.5)*roster.length/count)));
  };
  const attackerFallen=report?fallenIndices(attackerRoster,report.attackerLossBreakdown,countUnits(army.units||{})):[];
  const defenderFallen=report?fallenIndices(defenderRoster,report.defenderLossBreakdown,countUnits(defenderUnits)):[];
  return {
    armyId:army.id,status:army.status,stage:army.battleReport?'resolved':'ready',retreat:{eligible:['defeat','routed'].includes(army.status)&&!army.retreatStarted,started:!!army.retreatStarted,state:army.retreatStatus||'not-started',progress:army.retreatProgress||0,daysRemaining:army.retreatDaysRemaining||0,returnedUnits:army.returnedUnits||0,intercepted:!!army.retreatIntercepted,interception:clone(army.retreatInterception||null)},
    attacker:{id:attacker.id,name:attacker.name,units:clone(army.units||{}),soldiers:countUnits(army.units||{}),formation:army.formation||'balanced',roster:attackerRoster},
    defender:{id:defender.id,name:defender.name,units:defenderUnits,soldiers:countUnits(defenderUnits),formation:defender.armyFormation||'balanced',roster:defenderRoster},
    phases:['approach','engage','clash','resolve'],resolved:!!report,battleMorale:clone(report?.morale||army.battleMorale||null),battleCommand:clone(report?.command||army.battleCommand||army.fieldCommand||null),rout:clone(report?.rout||army.rout||null),pursuit:clone(report?.pursuit||army.pursuitReport||null),
    casualties:{attacker:attackerFallen,defender:defenderFallen,attackerCount:attackerFallen.length,defenderCount:defenderFallen.length},
    result:report?clone(report):null
  };
}


export function declareWar(world, fromId, toId, casus='border_dispute') {
  const a=findKingdom(world,fromId), b=findKingdom(world,toId);
  if(!a||!b||fromId===toId) throw new Error('اختيار الممالك غير صالح');
  world.wars ||= [];
  if(world.wars.some(w=>w.status==='active'&&((w.attackerId===fromId&&w.defenderId===toId)||(w.attackerId===toId&&w.defenderId===fromId)))) throw new Error('الحرب قائمة بالفعل بين المملكتين');
  const pact=world.diplomacy.find(d=>d.status==='active'&&d.type==='non_aggression'&&((d.from===fromId&&d.to===toId)||(d.from===toId&&d.to===fromId)));
  if(pact){pact.status='broken';a.stability=Math.max(0,a.stability-8);b.stability=Math.max(0,b.stability-4);}
  const war={id:`war-${world.tick}-${world.wars.length+1}`,attackerId:fromId,defenderId:toId,casus,status:'active',startedYear:world.year,days:0,peaceProposal:null};
  world.wars.push(war);a.relations[toId]=Math.max(-100,(a.relations[toId]||0)-35);b.relations[fromId]=Math.max(-100,(b.relations[fromId]||0)-25);
  addEvent(world,`أعلنت ${a.name} الحرب على ${b.name}${pact?' بعد خرق اتفاق عدم الاعتداء':''}.`,'war');return clone(war);
}

export function proposePeace(world, fromId, toId, gold=0, truceYears=3) {
  const war=(world.wars||[]).find(w=>w.status==='active'&&((w.attackerId===fromId&&w.defenderId===toId)||(w.attackerId===toId&&w.defenderId===fromId)));
  if(!war) throw new Error('لا توجد حرب نشطة بين المملكتين');
  if(war.peaceProposal) throw new Error('هناك عرض سلام قائم بالفعل');
  const payer=findKingdom(world,fromId), receiver=findKingdom(world,toId);
  if(!Number.isInteger(gold)||gold<0||gold>1000000||!Number.isInteger(truceYears)||truceYears<1||truceYears>20) throw new Error('شروط السلام غير صالحة');
  if(payer.treasury<gold) throw new Error('خزينة المملكة لا تكفي للتعويضات المقترحة');
  war.peaceProposal={fromId,toId,gold,truceYears,status:'pending',createdYear:world.year};
  addEvent(world,`قدمت ${payer.name} عرض سلام إلى ${receiver.name} يتضمن تعويضًا قدره ${gold} ذهب.`,'diplomacy');return clone(war.peaceProposal);
}

export function answerPeaceProposal(world, responderId, accept=true) {
  const war=(world.wars||[]).find(w=>w.status==='active'&&w.peaceProposal?.status==='pending'&&w.peaceProposal.toId===responderId);
  if(!war) throw new Error('لا يوجد عرض سلام ينتظر رد هذه المملكة');
  const p=war.peaceProposal, payer=findKingdom(world,p.fromId), receiver=findKingdom(world,p.toId);
  if(!accept){p.status='rejected';war.peaceProposal=null;addEvent(world,`رفضت ${receiver.name} عرض السلام المقدم من ${payer.name}.`,'diplomacy');return {accepted:false,war:clone(war)};}
  if(payer.treasury<p.gold) throw new Error('لم تعد خزينة المملكة تكفي للتعويضات');
  payer.treasury-=p.gold;receiver.treasury+=p.gold;war.status='ended';war.endedYear=world.year;p.status='accepted';
  const treaty={id:`peace-${war.id}`,from:war.attackerId,to:war.defenderId,type:'peace',status:'active',turnsLeft:p.truceYears*4,createdYear:world.year,warId:war.id,compensation:p.gold};world.diplomacy.push(treaty);
  payer.relations[receiver.id]=Math.min(100,(payer.relations[receiver.id]||0)+25);receiver.relations[payer.id]=Math.min(100,(receiver.relations[payer.id]||0)+20);
  payer.stability=Math.min(100,payer.stability+5);receiver.stability=Math.min(100,receiver.stability+5);
  addEvent(world,`انتهت الحرب بين ${payer.name} و${receiver.name} بسلام وتعويض ${p.gold} ذهب وهدنة ${p.truceYears} أعوام.`,'diplomacy');return {accepted:true,war:clone(war),treaty:clone(treaty)};
}


// إدارة الأراضي المحتلة بعد نجاح الحصار: ولاء، حامية، وسياسة حكم.
export function getOccupationStatus(world) {
  return clone((world.kingdoms||[]).filter(k=>k.occupiedBy).map(k=>({
    kingdomId:k.id,name:k.name,occupierId:k.occupiedBy,occupierName:findKingdom(world,k.occupiedBy)?.name||k.occupiedBy,
    loyalty:k.occupation?.loyalty??Math.max(0,k.stability),garrison:k.occupation?.garrison??0,
    policy:k.occupation?.policy??'conciliatory',taxRate:k.occupation?.taxRate??k.taxRate,
    unrest:k.occupation?.unrest??Math.max(0,100-(k.occupation?.loyalty??k.stability))
  })));
}
export function administerOccupation(world, occupierId, targetId, policy='conciliatory', garrison=0, taxRate=8) {
  const occupier=findKingdom(world,occupierId), target=findKingdom(world,targetId);
  if(!occupier||!target||!target.occupiedBy||target.occupiedBy!==occupierId) throw new Error('هذه المملكة ليست تحت احتلالك');
  if(!['conciliatory','martial','exploitative'].includes(policy)) throw new Error('سياسة الاحتلال غير صالحة');
  if(!Number.isInteger(garrison)||garrison<0||garrison>100000||!Number.isInteger(taxRate)||taxRate<0||taxRate>30) throw new Error('بيانات الحامية أو الضرائب غير صالحة');
  const old=target.occupation||{loyalty:Math.max(5,target.stability),garrison:0};
  if(garrison> (occupier.army||0)) throw new Error('قوات الحامية تتجاوز جيش المملكة المحتلة');
  target.occupation={loyalty:Math.max(0,Math.min(100,old.loyalty+(policy==='conciliatory'?8:policy==='martial'?2:-8))),garrison,policy,taxRate,unrest:Math.max(0,Math.min(100,(old.unrest??40)+(policy==='conciliatory'?-10:policy==='martial'?-3:12))),lastAdminYear:world.year};
  target.taxRate=taxRate;
  addEvent(world,`غيّرت ${occupier.name} إدارة ${target.name}: ${policy==='conciliatory'?'حكم تصالحي':policy==='martial'?'حكم عسكري':'استغلال اقتصادي'}، حامية ${garrison} جنديًا.`,'occupation');
  return clone({kingdomId:target.id,occupation:target.occupation,stability:target.stability});
}
export function advanceOccupation(world, days=1) {
  if(!Number.isInteger(days)||days<1||days>365) throw new Error('عدد الأيام غير صالح');
  const updates=[];
  for(const k of world.kingdoms||[]) if(k.occupiedBy){
    k.occupation ||= {loyalty:Math.max(5,k.stability),garrison:0,policy:'conciliatory',taxRate:k.taxRate,unrest:40};
    const o=k.occupation, pressure=o.garrison>=Math.ceil(k.population/150)?2:o.garrison>=Math.ceil(k.population/300)?0:-3;
    const policy=o.policy==='conciliatory'?2:o.policy==='martial'?1:-2;
    o.loyalty=Math.max(0,Math.min(100,o.loyalty+(policy+pressure)*days));
    o.unrest=Math.max(0,Math.min(100,o.unrest+(o.loyalty<35?3:o.loyalty>65?-2:0)*days));
    k.stability=Math.max(0,Math.min(100,k.stability+(o.loyalty>=60?1:-1)*days));
    const revolt=o.loyalty<15&&o.unrest>75;
    if(revolt){k.occupiedBy=null;k.occupation=null;k.stability=Math.max(0,k.stability-15);addEvent(world,`اندلعت انتفاضة ناجحة في ${k.name} وانتهى الاحتلال.`,'rebellion');}
    updates.push({kingdomId:k.id,loyalty:o.loyalty,unrest:o.unrest,revolted:revolt});
  }
  world.tick+=days; return {advancedDays:days,updates};
}


// الضم الرسمي: تحويل الإقليم المحتل إلى مقاطعة ذات سيادة تابعة للمحتل.
export function getAnnexationStatus(world) {
  return clone((world.kingdoms||[]).filter(k=>k.occupiedBy).map(target=>{
    const occupier=findKingdom(world,target.occupiedBy), o=target.occupation||{};
    const loyalty=o.loyalty??target.stability, unrest=o.unrest??Math.max(0,100-loyalty);
    const peace=(world.diplomacy||[]).some(d=>d.status==='active'&&d.type==='peace'&&((d.from===occupier?.id&&d.to===target.id)||(d.to===occupier?.id&&d.from===target.id)));
    const loyaltyReady=loyalty>=70&&unrest<=30;
    const legitimacyReady=(occupier?.legitimacy??0)>=60;
    const eligible=!!occupier&&loyaltyReady&&(legitimacyReady||peace);
    return {kingdomId:target.id,name:target.name,occupierId:target.occupiedBy,loyalty,unrest,occupierLegitimacy:occupier?.legitimacy??0,peaceTreaty:peace,eligible,reason:!loyaltyReady?'يلزم ولاء 70% على الأقل واضطراب لا يتجاوز 30%':(!legitimacyReady&&!peace?'يلزم شرعية للحاكم 60% أو معاهدة سلام نشطة':'مستوفٍ لشروط الضم')};
  }));
}
export function annexOccupiedTerritory(world, occupierId, targetId) {
  const occupier=findKingdom(world,occupierId), target=findKingdom(world,targetId);
  if(!occupier||!target) throw new Error('إحدى المملكتين غير موجودة');
  if(occupierId===targetId) throw new Error('لا يمكن للمملكة ضم نفسها');
  if(target.annexedBy||target.sovereignId===occupierId) throw new Error('تم ضم هذا الإقليم بالفعل');
  if(target.occupiedBy!==occupierId) throw new Error('لا يمكن الضم دون احتلال قائم بواسطة هذه المملكة');
  const o=target.occupation||{}, loyalty=o.loyalty??target.stability, unrest=o.unrest??Math.max(0,100-loyalty);
  if(loyalty<70||unrest>30) throw new Error('شروط الاستقرار غير مكتملة: الولاء 70% والاضطراب 30% كحد أقصى');
  const peace=(world.diplomacy||[]).some(d=>d.status==='active'&&d.type==='peace'&&((d.from===occupierId&&d.to===targetId)||(d.to===occupierId&&d.from===targetId)));
  if((occupier.legitimacy??0)<60&&!peace) throw new Error('شرعية الحاكم أقل من 60% ولا توجد معاهدة سلام نشطة');
  const resourceKeys=['treasury','food','wood','stone','iron'];
  const transferred={};
  for(const key of resourceKeys){const amount=Math.floor(Math.max(0,Number(target[key])||0)*0.25);target[key]=(Number(target[key])||0)-amount;occupier[key]=(Number(occupier[key])||0)+amount;transferred[key]=amount;}
  // السكان والمباني يبقيان في موطنهما كمقاطعة؛ لا يتم نقل السكان قسرًا أو تكرار المباني.
  target.sovereignId=occupierId; target.annexedBy=occupierId; target.annexedYear=world.year;
  target.annexation={sovereignId:occupierId,year:world.year,previousSovereignId:target.previousSovereignId||target.id,localPopulation:target.population,localBuildings:clone(target.buildings||{}),tributeRate:20,lastTribute:0,loyalty,unrest};
  target.previousSovereignId=target.id; target.occupiedBy=null; target.occupation=null;
  occupier.legitimacy=Math.min(100,(occupier.legitimacy||0)+8);
  occupier.relations ||= {}; target.relations ||= {};
  for(const other of world.kingdoms){if(other.id===occupierId||other.id===targetId)continue;occupier.relations[other.id]=Math.max(-100,(occupier.relations[other.id]||0)-12);other.relations ||= {};other.relations[occupierId]=Math.max(-100,(other.relations[occupierId]||0)-8);}
  world.territorialHistory ||= [];
  const record={id:`annex-${world.year}-${world.tick}-${targetId}`,year:world.year,tick:world.tick,targetId,targetName:target.name,previousSovereignId:target.id,previousSovereignName:target.name,newSovereignId:occupierId,newSovereignName:occupier.name,loyalty,unrest,legitimacyBefore:occupier.legitimacy-8,legitimacyAfter:occupier.legitimacy,resourcesTransferred:transferred,populationRetained:target.population,buildingsRetained:clone(target.buildings||{}),tributeRate:20};
  world.territorialHistory.unshift(record);
  addEvent(world,`أعلنت ${occupier.name} ضم ${target.name} رسميًا؛ انتقلت السيادة إليها مع بقاء السكان والمباني محليًا وتحويل ربع المخزونات إلى الخزانة المركزية.`,'annexation');
  addEvent(world,`اعترضت القوى الإقليمية على توسع ${occupier.name} بعد ضم ${target.name} وتراجعت العلاقات الدبلوماسية.`,'diplomacy');
  return clone({annexation:record,territory:{id:target.id,name:target.name,sovereignId:target.sovereignId,population:target.population,buildings:target.buildings,tributeRate:target.annexation.tributeRate},occupier:{id:occupier.id,legitimacy:occupier.legitimacy,treasury:occupier.treasury}});
}
// إدارة المقاطعات التابعة: حكام محليون، استقلال إداري، واستثمار ومتابعة الولاء.
export function getProvinceStatus(world){
 return clone((world.kingdoms||[]).filter(k=>k.annexedBy).map(k=>({id:k.id,name:k.name,sovereignId:k.annexedBy,sovereignName:findKingdom(world,k.annexedBy)?.name||k.annexedBy,population:k.population,stability:k.stability,treasury:k.treasury,administration:k.provinceAdministration||{governor:'غير معين',competence:50,policy:'balanced',taxRate:k.taxRate??8,tributeRate:k.annexation?.tributeRate??20,loyalty: k.annexation?.loyalty??60,unrest:k.annexation?.unrest??20}})));
}
export function administerProvince(world, sovereignId, provinceId, governor, competence=50, policy='balanced', taxRate=8, tributeRate=20, investment=0){
 const sovereign=findKingdom(world,sovereignId), province=findKingdom(world,provinceId);
 if(!sovereign||!province) throw new Error('المملكة أو المقاطعة غير موجودة');
 if(sovereignId===provinceId) throw new Error('لا يمكن إدارة المملكة كأنها مقاطعة تابعة لنفسها');
 if(province.annexedBy!==sovereignId||province.sovereignId!==sovereignId) throw new Error('هذه المقاطعة ليست تابعة لسيادتك');
 if(typeof governor!=='string'||governor.trim().length<2||governor.trim().length>40) throw new Error('اسم الحاكم المحلي يجب أن يكون بين حرفين و40 حرفًا');
 if(!Number.isInteger(competence)||competence<0||competence>100) throw new Error('كفاءة الحاكم يجب أن تكون بين 0 و100');
 if(!['balanced','autonomous','centralized'].includes(policy)) throw new Error('سياسة المقاطعة غير صالحة');
 if(!Number.isInteger(taxRate)||taxRate<0||taxRate>30||!Number.isInteger(tributeRate)||tributeRate<0||tributeRate>40) throw new Error('نسب الضرائب أو الإتاوة غير صالحة');
 if(!Number.isInteger(investment)||investment<0||investment>100000||sovereign.treasury<investment) throw new Error('قيمة الاستثمار غير صالحة أو الخزانة لا تكفي');
 sovereign.treasury-=investment; province.treasury+=investment; province.taxRate=taxRate;
 province.annexation.tributeRate=tributeRate;
 const old=province.provinceAdministration||{loyalty:province.annexation.loyalty??60,unrest:province.annexation.unrest??20};
 province.provinceAdministration={governor:governor.trim(),competence,policy,taxRate,tributeRate,loyalty:Math.max(0,Math.min(100,(old.loyalty??60)+(policy==='autonomous'?5:policy==='centralized'?-2:2)+Math.round((competence-50)/25))),unrest:Math.max(0,Math.min(100,(old.unrest??20)+(policy==='autonomous'?-4:policy==='centralized'?3:-1))),investmentReceived:(old.investmentReceived||0)+investment,lastAdminYear:world.year};
 addEvent(world,`عيّنت ${sovereign.name} ${governor.trim()} حاكمًا لمقاطعة ${province.name} بسياسة ${policy==='autonomous'?'إدارة ذاتية':policy==='centralized'?'مركزية':'متوازنة'} واستثمار ${investment} ذهب.`,'province');
 return clone({provinceId,sovereignId,administration:province.provinceAdministration,provinceTreasury:province.treasury,sovereignTreasury:sovereign.treasury});
}
export function advanceProvinceAdministration(world,days=1){
 if(!Number.isInteger(days)||days<1||days>365) throw new Error('عدد أيام إدارة المقاطعات غير صالح');
 const updates=[];
 for(const p of world.kingdoms||[]) if(p.annexedBy){
  const a=p.provinceAdministration||(p.provinceAdministration={governor:'غير معين',competence:50,policy:'balanced',taxRate:p.taxRate??8,tributeRate:p.annexation?.tributeRate??20,loyalty:p.annexation?.loyalty??60,unrest:p.annexation?.unrest??20,investmentReceived:0});
  const policyDelta=a.policy==='autonomous'?1.2:a.policy==='centralized'?-0.4:0.6;
  const competenceDelta=(a.competence-50)/100;
  a.loyalty=Math.max(0,Math.min(100,a.loyalty+(policyDelta+competenceDelta)*days));
  a.unrest=Math.max(0,Math.min(100,a.unrest+(a.policy==='centralized'?0.5:a.policy==='autonomous'?-0.8:-0.2)*days));
  p.stability=Math.max(0,Math.min(100,p.stability+(a.loyalty>=60?1:-1)*days));
  const revolt=a.loyalty<20&&a.unrest>80;
  if(revolt){p.annexedBy=null;p.sovereignId=p.id;p.annexation=null;p.provinceAdministration=null;p.stability=Math.max(0,p.stability-20);addEvent(world,`اندلعت انتفاضة في مقاطعة ${p.name} وأعلنت استعادة سيادتها.`,'rebellion');}
  updates.push({provinceId:p.id,loyalty:Number(a.loyalty.toFixed(2)),unrest:Number(a.unrest.toFixed(2)),revolted:revolt});
 }
 world.tick+=days; return {advancedDays:days,updates};
}
export function getTerritorialHistory(world){return clone(world.territorialHistory||[]);}


// بطاح 68: تقسيم المقاطعات التابعة إلى دوائر محلية مع مجالس وخدمات وميزانيات.
export function getDistrictStatus(world, provinceId=null){
 const provinces=(world.kingdoms||[]).filter(k=>k.annexedBy&&(!provinceId||k.id===provinceId));
 return clone(provinces.flatMap(p=>(p.districts||[]).map(d=>({...d,provinceId:p.id,provinceName:p.name,sovereignId:p.annexedBy}))));
}
export function createProvinceDistricts(world, sovereignId, provinceId){
 const sovereign=findKingdom(world,sovereignId), province=findKingdom(world,provinceId);
 if(!sovereign||!province) throw new Error('المملكة أو المقاطعة غير موجودة');
 if(province.annexedBy!==sovereignId||province.sovereignId!==sovereignId) throw new Error('المقاطعة ليست تحت سيادتك');
 if(province.districts?.length) throw new Error('تم تقسيم هذه المقاطعة إلى دوائر بالفعل');
 const shares=[.4,.35,.25], names=['الدائرة المركزية','الدائرة الزراعية','الدائرة الحدودية'];
 let remaining=province.population||0;
 province.districts=shares.map((share,i)=>{const population=i===2?remaining:Math.floor((province.population||0)*share);remaining-=population;return {id:`${province.id}-district-${i+1}`,name:names[i],population,steward:'غير معين',competence:50,focus:['services','agriculture','security'][i],budget:0,stability:province.stability??60,loyalty:province.provinceAdministration?.loyalty??60,serviceLevel:40,security:40,foodReserve:0,lastUpdateYear:world.year};});
 addEvent(world,`قسّمت ${sovereign.name} مقاطعة ${province.name} إلى ثلاث دوائر إدارية محلية.`,'district');
 return clone(province.districts);
}
export function administerDistrict(world,sovereignId,provinceId,districtId,steward,competence=50,focus='services',budget=0){
 const sovereign=findKingdom(world,sovereignId), province=findKingdom(world,provinceId);
 if(!sovereign||!province||province.annexedBy!==sovereignId) throw new Error('المقاطعة ليست تحت سيادتك');
 const district=(province.districts||[]).find(d=>d.id===districtId); if(!district) throw new Error('الدائرة غير موجودة');
 if(typeof steward!=='string'||steward.trim().length<2||steward.trim().length>40) throw new Error('اسم المسؤول المحلي يجب أن يكون بين حرفين و40 حرفًا');
 if(!Number.isInteger(competence)||competence<0||competence>100) throw new Error('كفاءة المسؤول يجب أن تكون بين 0 و100');
 if(!['services','agriculture','security','infrastructure'].includes(focus)) throw new Error('اختصاص الدائرة غير صالح');
 if(!Number.isInteger(budget)||budget<0||budget>50000||province.treasury<budget) throw new Error('ميزانية الدائرة غير صالحة أو رصيد المقاطعة لا يكفي');
 province.treasury-=budget; district.budget+=budget; district.steward=steward.trim(); district.competence=competence; district.focus=focus;
 addEvent(world,`عيّنت ${province.name} ${district.steward} مسؤولًا عن ${district.name} بميزانية ${budget} ذهب.`,'district');
 return clone({district,provinceTreasury:province.treasury});
}
export function advanceDistrictAdministration(world,days=1){
 if(!Number.isInteger(days)||days<1||days>90) throw new Error('عدد الأيام يجب أن يكون بين 1 و90');
 const updates=[];
 for(const province of world.kingdoms||[]) if(province.annexedBy) for(const d of province.districts||[]){
  for(let day=0;day<days;day++){
   const skill=(d.competence-50)/25, funded=d.budget>=10;
   if(d.focus==='services'){d.serviceLevel=Math.max(0,Math.min(100,d.serviceLevel+(funded?1:0)+skill*.15));}
   if(d.focus==='agriculture'){d.foodReserve=Math.min(10000,d.foodReserve+(funded?Math.max(1,Math.floor(d.population/1000)):0));}
   if(d.focus==='security'){d.security=Math.max(0,Math.min(100,d.security+(funded?1:0)+skill*.1));}
   if(d.focus==='infrastructure'){d.serviceLevel=Math.max(0,Math.min(100,d.serviceLevel+(funded?1.2:0)+skill*.1));}
   d.loyalty=Math.max(0,Math.min(100,d.loyalty+(funded?0.12:0)+(d.competence>=75?0.08:0)-(d.budget===0?0.1:0)));
   d.stability=Math.max(0,Math.min(100,d.stability+(d.serviceLevel>=60?0.08:0)+(d.security>=60?0.08:0)-(d.loyalty<25?0.2:0)));
   if(funded)d.budget=Math.max(0,d.budget-1);
  }
  updates.push({provinceId:province.id,districtId:d.id,loyalty:Number(d.loyalty.toFixed(2)),stability:Number(d.stability.toFixed(2)),serviceLevel:Number(d.serviceLevel.toFixed(2)),security:Number(d.security.toFixed(2)),foodReserve:d.foodReserve,budget:d.budget});
 }
 addEvent(world,`تم تحديث خدمات وأمن وولاء الدوائر المحلية لمدة ${days} يومًا.`,'district');
 return clone(updates);
}


// بطاح 69: رقابة مجالس المقاطعات والشكاوى والتحقيق وعزل المسؤولين المحليين.
export function getDistrictOversight(world, provinceId=null){
 const rows=[];
 for(const province of world.kingdoms||[]) if(province.annexedBy&&(!provinceId||province.id===provinceId)) for(const d of province.districts||[]){
  d.oversight ||= {councilMembers:3,trust:50,complaints:[],audits:0};
  rows.push({provinceId:province.id,provinceName:province.name,districtId:d.id,districtName:d.name,steward:d.steward,competence:d.competence,trust:d.oversight.trust,councilMembers:d.oversight.councilMembers,complaints:clone(d.oversight.complaints),audits:d.oversight.audits});
 }
 return clone(rows);
}
export function submitDistrictComplaint(world,provinceId,districtId,category,severity,description){
 const province=findKingdom(world,provinceId); if(!province?.annexedBy) throw new Error('المقاطعة غير خاضعة لسيادة المملكة');
 const d=(province.districts||[]).find(x=>x.id===districtId); if(!d) throw new Error('الدائرة غير موجودة');
 if(!['corruption','neglect','abuse','tax','security','services'].includes(category)) throw new Error('نوع الشكوى غير صالح');
 if(!Number.isInteger(severity)||severity<1||severity>5) throw new Error('درجة الشكوى يجب أن تكون بين 1 و5');
 if(typeof description!=='string'||description.trim().length<5||description.trim().length>300) throw new Error('وصف الشكوى يجب أن يكون بين 5 و300 حرف');
 d.oversight ||= {councilMembers:3,trust:50,complaints:[],audits:0};
 const complaint={id:`complaint-${province.id}-${d.id}-${(d.oversight.complaints.length+1)}`,category,severity,description:description.trim(),status:'pending',createdYear:world.year,investigation:null};
 d.oversight.complaints.push(complaint); d.oversight.trust=Math.max(0,d.oversight.trust-1);
 addEvent(world,`قُدمت شكوى ${category} ضد إدارة ${d.name} في ${province.name}.`,'district-oversight');
 return clone(complaint);
}
export function investigateDistrictComplaint(world,provinceId,districtId,complaintId){
 const province=findKingdom(world,provinceId); if(!province?.annexedBy) throw new Error('المقاطعة غير خاضعة لسيادة المملكة');
 const d=(province.districts||[]).find(x=>x.id===districtId); if(!d) throw new Error('الدائرة غير موجودة');
 d.oversight ||= {councilMembers:3,trust:50,complaints:[],audits:0};
 const c=d.oversight.complaints.find(x=>x.id===complaintId); if(!c) throw new Error('الشكوى غير موجودة');
 if(c.status!=='pending') throw new Error('تم التحقيق في هذه الشكوى بالفعل');
 const evidence=Math.max(0,Math.min(100,Math.round(35+c.severity*9+(100-d.competence)*0.28+(c.category==='corruption'?12:0)+(c.category==='neglect'?7:0))));
 const substantiated=evidence>=60; c.status=substantiated?'substantiated':'unsubstantiated'; c.investigation={evidence,year:world.year,reviewedBy:'مجلس رقابة المقاطعة'}; d.oversight.audits++;
 d.oversight.trust=Math.max(0,Math.min(100,d.oversight.trust+(substantiated?4:2)));
 if(substantiated){d.loyalty=Math.max(0,Math.min(100,d.loyalty+2));d.stability=Math.max(0,Math.min(100,d.stability+1));}
 addEvent(world,`انتهى التحقيق في شكوى ${d.name}: ${substantiated?'ثبتت المخالفة':'لم تثبت المخالفة'} (قوة الأدلة ${evidence}%).`,'district-oversight');
 return clone({complaint:c,evidence,substantiated,trust:d.oversight.trust});
}
export function removeDistrictSteward(world,provinceId,districtId,complaintId){
 const province=findKingdom(world,provinceId); if(!province?.annexedBy) throw new Error('المقاطعة غير خاضعة لسيادة المملكة');
 const d=(province.districts||[]).find(x=>x.id===districtId); if(!d) throw new Error('الدائرة غير موجودة');
 const c=d.oversight?.complaints?.find(x=>x.id===complaintId);
 if(!c||c.status!=='substantiated') throw new Error('لا يمكن عزل المسؤول دون شكوى ثبتت صحتها');
 if(!d.steward||d.steward==='غير معين') throw new Error('لا يوجد مسؤول حالي لعزله');
 const removed=d.steward; d.steward='غير معين'; d.competence=50; d.oversight.trust=Math.min(100,d.oversight.trust+8); c.status='action-taken';
 addEvent(world,`عُزل ${removed} من إدارة ${d.name} بعد ثبوت المخالفة.`,'district-oversight');
 return clone({removed,district:d,provinceTreasury:province.treasury});
}


// Stage 70: democratic local council elections for annexed provinces.
function electionDistrict(world, provinceId, districtId) {
 const province=findKingdom(world,provinceId);
 if(!province?.annexedBy) throw new Error('الانتخابات المحلية متاحة للمقاطعات التابعة فقط');
 const district=(province.districts||[]).find(x=>x.id===districtId);
 if(!district) throw new Error('الدائرة غير موجودة');
 district.election ||= {status:'not-started',candidates:[],history:[],term:0};
 return {province,district,election:district.election};
}
export function getLocalElectionStatus(world, provinceId) {
 const provinces=(world.kingdoms||[]).filter(p=>p.annexedBy&&(!provinceId||p.id===provinceId));
 return clone(provinces.flatMap(p=>(p.districts||[]).map(d=>({provinceId:p.id,provinceName:p.name,districtId:d.id,districtName:d.name,election:d.election||{status:'not-started',candidates:[],history:[],term:0}}))));
}
export function nominateLocalCandidate(world,provinceId,districtId,name,platform,initialPopularity=40){
 const {district,election}=electionDistrict(world,provinceId,districtId);
 if(election.status==='voting'||election.status==='completed') throw new Error('لا يمكن إضافة مرشح بعد بدء التصويت أو انتهاء الانتخابات');
 if(typeof name!=='string'||name.trim().length<2||name.trim().length>40) throw new Error('اسم المرشح يجب أن يكون بين حرفين و40 حرفًا');
 if(typeof platform!=='string'||platform.trim().length<5||platform.trim().length>240) throw new Error('برنامج المرشح يجب أن يكون بين 5 و240 حرفًا');
 if(!Number.isInteger(initialPopularity)||initialPopularity<10||initialPopularity>80) throw new Error('الشعبية الأولية يجب أن تكون بين 10 و80');
 if(election.candidates.some(c=>c.name===name.trim())) throw new Error('المرشح مسجل بالفعل');
 if(election.candidates.length>=5) throw new Error('الحد الأقصى خمسة مرشحين');
 const candidate={id:`candidate-${district.id}-${election.term+1}-${election.candidates.length+1}`,name:name.trim(),platform:platform.trim(),popularity:initialPopularity,campaignSpent:0,votes:0};
 election.candidates.push(candidate); election.status='campaign';
 addEvent(world,`أعلن ${candidate.name} ترشحه لانتخابات مجلس ${district.name}.`,'local-election');
 return clone(candidate);
}
export function campaignLocalCandidate(world,provinceId,districtId,candidateId,budget){
 const {province,election}=electionDistrict(world,provinceId,districtId);
 if(election.status!=='campaign') throw new Error('الحملة الانتخابية غير مفتوحة');
 if(!Number.isInteger(budget)||budget<10||budget>500) throw new Error('ميزانية الحملة يجب أن تكون بين 10 و500 ذهب');
 const candidate=election.candidates.find(c=>c.id===candidateId); if(!candidate) throw new Error('المرشح غير موجود');
 if((province.treasury||0)<budget) throw new Error('خزانة المقاطعة لا تكفي لتمويل الحملة');
 province.treasury-=budget; candidate.campaignSpent+=budget;
 candidate.popularity=Math.min(95,candidate.popularity+Math.max(1,Math.floor(budget/50)));
 addEvent(world,`أنفق ${candidate.name} ${budget} ذهبًا على حملته في المقاطعة ${province.name}.`,'local-election');
 return clone({candidate,treasury:province.treasury});
}
export function holdLocalElection(world,provinceId,districtId){
 const {province,district,election}=electionDistrict(world,provinceId,districtId);
 if(election.status!=='campaign'||election.candidates.length<2) throw new Error('يلزم وجود مرشحين اثنين على الأقل قبل التصويت');
 const eligible=Math.max(100,Math.round((district.population||province.population/3)*0.72));
 const turnoutRate=Math.max(0.35,Math.min(0.85,0.45+(district.loyalty||50)/250+(district.oversight?.trust||50)/500));
 const turnout=Math.round(eligible*turnoutRate);
 const ranked=election.candidates.map(c=>({...c,score:c.popularity+(district.serviceLevel||50)*0.08+(district.security||50)*0.04})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 const total=ranked.reduce((sum,c)=>sum+c.score,0)||1; let assigned=0;
 ranked.forEach((c,i)=>{const votes=i===ranked.length-1?turnout-assigned:Math.floor(turnout*c.score/total);assigned+=votes;const original=election.candidates.find(x=>x.id===c.id);original.votes=votes;});
 const winner=election.candidates.find(c=>c.id===ranked[0].id);
 const result={year:world.year,winnerId:winner.id,winnerName:winner.name,turnout,eligible,turnoutRate:Math.round(turnoutRate*100),results:election.candidates.map(c=>({candidateId:c.id,name:c.name,votes:c.votes,share:Math.round(c.votes/Math.max(1,turnout)*100)})).sort((a,b)=>b.votes-a.votes)};
 election.status='completed'; election.winnerId=winner.id; election.winnerName=winner.name; election.term++; election.history.unshift(result);
 district.localCouncil={chairperson:winner.name,mandate:3,termStarted:world.year,platform:winner.platform,publicMandate:true};
 district.loyalty=Math.min(100,(district.loyalty||50)+3); district.stability=Math.min(100,(district.stability||50)+2);
 addEvent(world,`فاز ${winner.name} برئاسة مجلس ${district.name} بنسبة ${result.results[0].share}% من الأصوات المشاركة.`,'local-election');
 return clone({election,result,council:district.localCouncil,districtId});
}

// Stage 71: kingdom-wide political parties, national elections and public protest.
function politicalState(world, kingdomId) {
 const kingdom=findKingdom(world,kingdomId); if(!kingdom) throw new Error('المملكة غير موجودة');
 kingdom.politics ||= {parties:[
  {id:`${kingdomId}-party-crown`,name:'أنصار التاج',ideology:'traditionalist',leader:'مجلس النبلاء',support:35,spent:0},
  {id:`${kingdomId}-party-reform`,name:'حركة الإصلاح',ideology:'reformist',leader:'مجلس الإصلاح',support:30,spent:0},
  {id:`${kingdomId}-party-merchants`,name:'رابطة التجار',ideology:'merchant',leader:'مجلس التجار',support:25,spent:0}
 ],elections:[],government:null,protest:null,approval:Math.max(25,Math.min(90,Math.round((kingdom.stability+kingdom.legitimacy)/2))),unrest:0};
 kingdom.politics.parties ||= []; kingdom.politics.elections ||= []; kingdom.politics.unrest ||= 0;
 return {kingdom,politics:kingdom.politics};
}
export function getKingdomPolitics(world,kingdomId){const {kingdom,politics}=politicalState(world,kingdomId);return clone({kingdomId,name:kingdom.name,ruler:kingdom.ruler,treasury:kingdom.treasury,legitimacy:kingdom.legitimacy,stability:kingdom.stability,politics});}
export function foundPoliticalParty(world,kingdomId,name,ideology,leader){
 const {kingdom,politics}=politicalState(world,kingdomId);
 if(typeof name!=='string'||name.trim().length<3||name.trim().length>36) throw new Error('اسم الحزب يجب أن يكون بين 3 و36 حرفًا');
 if(typeof leader!=='string'||leader.trim().length<2||leader.trim().length>40) throw new Error('اسم قائد الحزب غير صالح');
 if(!['traditionalist','reformist','noble','merchant'].includes(ideology)) throw new Error('التوجه السياسي غير صالح');
 if(politics.parties.length>=5) throw new Error('الحد الأقصى خمسة أحزاب سياسية');
 if(politics.parties.some(p=>p.name===name.trim())) throw new Error('الحزب مسجل بالفعل');
 if(kingdom.treasury<120) throw new Error('تحتاج خزينة المملكة إلى 120 ذهبًا لتأسيس الحزب');
 kingdom.treasury-=120;
 const party={id:`${kingdomId}-party-${politics.parties.length+1}-${world.tick}`,name:name.trim(),ideology,leader:leader.trim(),support:5,spent:0};
 politics.parties.push(party); addEvent(world,`تأسس حزب ${party.name} بقيادة ${party.leader} في ${kingdom.name}.`,'national-politics'); return clone(party);
}
export function fundPoliticalCampaign(world,kingdomId,partyId,budget){
 const {kingdom,politics}=politicalState(world,kingdomId);
 if(!Number.isInteger(budget)||budget<20||budget>400) throw new Error('ميزانية الحملة يجب أن تكون بين 20 و400 ذهب');
 const party=politics.parties.find(p=>p.id===partyId); if(!party) throw new Error('الحزب غير موجود');
 if(kingdom.treasury<budget) throw new Error('خزينة المملكة لا تكفي لتمويل الحملة');
 kingdom.treasury-=budget; party.spent+=budget; party.support=Math.min(95,party.support+Math.max(1,Math.floor(budget/80)));
 addEvent(world,`أنفق حزب ${party.name} ${budget} ذهبًا على حملته السياسية.`,'national-politics'); return clone({party,treasury:kingdom.treasury});
}
export function holdNationalElection(world,kingdomId){
 const {kingdom,politics}=politicalState(world,kingdomId);
 if(politics.parties.length<2) throw new Error('يلزم وجود حزبين على الأقل لإجراء الانتخابات العامة');
 if(politics.elections.some(e=>e.year===world.year)) throw new Error('أُجريت انتخابات عامة لهذه المملكة في العام الحالي');
 const eligible=Math.max(100,Math.round((kingdom.population||1000)*0.62));
 const turnoutRate=Math.max(.3,Math.min(.88,.38+(kingdom.stability||50)/300+(kingdom.legitimacy||50)/500));
 const turnout=Math.round(eligible*turnoutRate);
 const ranked=politics.parties.map(p=>({...p,score:Math.max(1,p.support+(kingdom.stability-50)*.04+(kingdom.legitimacy-50)*.03)})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 const total=ranked.reduce((s,p)=>s+p.score,0);let assigned=0;
 const results=ranked.map((p,i)=>{const votes=i===ranked.length-1?turnout-assigned:Math.floor(turnout*p.score/total);assigned+=votes;return {partyId:p.id,partyName:p.name,leader:p.leader,votes,share:Math.round(votes/Math.max(1,turnout)*100)};});
 const winner=results[0]; const result={year:world.year,eligible,turnout,turnoutRate:Math.round(turnoutRate*100),winnerPartyId:winner.partyId,winnerParty:winner.partyName,governmentLeader:winner.leader,results};
 politics.elections.unshift(result); politics.government={partyId:winner.partyId,partyName:winner.partyName,leader:winner.leader,mandate:4,started:world.year};
 kingdom.legitimacy=Math.max(0,Math.min(100,kingdom.legitimacy+(turnoutRate>=.5?3:1)));
 addEvent(world,`فاز حزب ${winner.partyName} بالانتخابات العامة في ${kingdom.name}، وتولى ${winner.leader} رئاسة الحكومة. بقي العرش بيد ${kingdom.ruler}.`,'national-election');
 return clone({result,government:politics.government,legitimacy:kingdom.legitimacy,ruler:kingdom.ruler});
}
export function advancePoliticalClimate(world,kingdomId,days=1){
 const {kingdom,politics}=politicalState(world,kingdomId);
 if(!Number.isInteger(days)||days<1||days>30) throw new Error('مدة المحاكاة يجب أن تكون من يوم إلى 30 يومًا');
 const averageSupport=politics.parties.length?politics.parties.reduce((s,p)=>s+p.support,0)/politics.parties.length:0;
 const approval=Math.max(0,Math.min(100,Math.round((kingdom.stability*.42)+(kingdom.legitimacy*.38)+(averageSupport*.2)-(Math.max(0,kingdom.taxRate-12)*1.8))));
 politics.approval=approval; politics.unrest=Math.max(0,Math.min(100,Math.round((100-approval)*.72+(100-kingdom.stability)*.28)));
 let protest=null;
 if((approval<42||politics.unrest>=48)&&(!politics.protest||politics.protest.status!=='active')){
  protest={id:`protest-${kingdomId}-${world.tick}-${politics.elections.length}`,status:'active',started:world.year,days,approval,unrest:politics.unrest,severity:approval<25?'high':approval<35?'medium':'low'};
  politics.protest=protest; addEvent(world,`اندلعت احتجاجات شعبية في ${kingdom.name} بسبب تراجع الرضا العام إلى ${approval}%.`,'public-protest');
 }else if(politics.protest?.status==='active'){politics.protest.days=(politics.protest.days||0)+days;protest=politics.protest;}
 if(!protest) addEvent(world,`تحديث المزاج السياسي في ${kingdom.name}: الرضا ${approval}% والاضطراب ${politics.unrest}%.`,'national-politics');
 return clone({approval,unrest:politics.unrest,protest,stability:kingdom.stability,legitimacy:kingdom.legitimacy});
}
export function respondToPoliticalProtest(world,kingdomId,response){
 const {kingdom,politics}=politicalState(world,kingdomId); const protest=politics.protest;
 if(!['dialogue','reform','force'].includes(response)) throw new Error('طريقة التعامل مع الاحتجاجات غير صالحة');
 if(!protest||protest.status!=='active') throw new Error('لا توجد احتجاجات نشطة في هذه المملكة');
 if(response==='dialogue'){
  if(kingdom.treasury<80) throw new Error('تحتاج المملكة إلى 80 ذهبًا لتمويل الحوار والمساعدات');
  kingdom.treasury-=80; kingdom.stability=Math.min(100,kingdom.stability+5); kingdom.legitimacy=Math.min(100,kingdom.legitimacy+4); politics.unrest=Math.max(0,politics.unrest-22);
 }else if(response==='reform'){
  if(kingdom.treasury<140) throw new Error('تحتاج المملكة إلى 140 ذهبًا لتنفيذ حزمة الإصلاح');
  kingdom.treasury-=140; kingdom.taxRate=Math.max(0,kingdom.taxRate-2); kingdom.stability=Math.min(100,kingdom.stability+3); kingdom.legitimacy=Math.min(100,kingdom.legitimacy+7); politics.unrest=Math.max(0,politics.unrest-30);
 }else{
  if((kingdom.army||0)<50) throw new Error('لا توجد قوات كافية لفرض النظام');
  kingdom.stability=Math.max(0,kingdom.stability-8); kingdom.legitimacy=Math.max(0,kingdom.legitimacy-10); politics.unrest=Math.min(100,politics.unrest+18);
 }
 protest.status='resolved'; protest.response=response; protest.resolvedYear=world.year;
 addEvent(world,`تم التعامل مع احتجاجات ${kingdom.name} عبر ${response==='dialogue'?'الحوار':response==='reform'?'الإصلاحات':'القوة'}، مع تحديث الاستقرار والشرعية.`,'public-protest');
 return clone({protest,treasury:kingdom.treasury,stability:kingdom.stability,legitimacy:kingdom.legitimacy,unrest:politics.unrest,taxRate:kingdom.taxRate});
}

// Stage 72: coalition politics, party defections and parliamentary confidence.
export function formPoliticalCoalition(world,kingdomId,partyIds){
 const {kingdom,politics}=politicalState(world,kingdomId);
 if(!Array.isArray(partyIds)||partyIds.length<2||partyIds.length>4||new Set(partyIds).size!==partyIds.length) throw new Error('يجب اختيار حزبين إلى أربعة أحزاب مختلفة لتشكيل ائتلاف');
 if(!politics.elections.length) throw new Error('يجب إجراء انتخابات عامة قبل تشكيل الائتلاف');
 const election=politics.elections[0]; const parties=partyIds.map(id=>politics.parties.find(p=>p.id===id));
 if(parties.some(p=>!p)) throw new Error('أحد أحزاب الائتلاف غير موجود');
 const shares=parties.map(p=>election.results.find(r=>r.partyId===p.id)?.share||0); const majority=shares.reduce((a,b)=>a+b,0);
 if(majority<50) throw new Error(`لا يملك الائتلاف أغلبية برلمانية؛ النسبة الحالية ${majority}%`);
 const leader=parties.slice().sort((a,b)=>(election.results.find(r=>r.partyId===b.id)?.votes||0)-(election.results.find(r=>r.partyId===a.id)?.votes||0))[0];
 politics.coalition={partyIds:[...partyIds],partyNames:parties.map(p=>p.name),share:majority,formedYear:world.year,leaderPartyId:leader.id};
 politics.government={partyId:leader.id,partyName:leader.name,leader:leader.leader,coalitionPartyIds:[...partyIds],coalitionShare:majority,mandate:4,started:world.year};
 addEvent(world,`تشكل ائتلاف حكومي في ${kingdom.name} بأغلبية ${majority}% بقيادة ${leader.name}.`,'political-coalition');
 return clone({coalition:politics.coalition,government:politics.government,ruler:kingdom.ruler});
}
export function withdrawFromPoliticalCoalition(world,kingdomId,partyId){
 const {kingdom,politics}=politicalState(world,kingdomId); const coalition=politics.coalition;
 if(!coalition) throw new Error('لا يوجد ائتلاف حكومي قائم');
 if(!coalition.partyIds.includes(partyId)) throw new Error('الحزب ليس عضوًا في الائتلاف');
 const party=politics.parties.find(p=>p.id===partyId); coalition.partyIds=coalition.partyIds.filter(id=>id!==partyId); coalition.partyNames=coalition.partyNames.filter(n=>n!==party?.name);
 const election=politics.elections[0]; coalition.share=coalition.partyIds.reduce((sum,id)=>sum+(election?.results.find(r=>r.partyId===id)?.share||0),0);
 if(coalition.partyIds.length<2||coalition.share<50){politics.coalition=null;politics.government=null;addEvent(world,`انهار الائتلاف الحكومي في ${kingdom.name} بعد انسحاب ${party?.name||partyId} وفقدان الأغلبية.`,'government-collapse');}
 else {if(coalition.leaderPartyId===partyId){const next=coalition.partyIds.map(id=>politics.parties.find(p=>p.id===id)).filter(Boolean).sort((a,b)=>b.support-a.support)[0];coalition.leaderPartyId=next.id;politics.government={...politics.government,partyId:next.id,partyName:next.name,leader:next.leader};} politics.government.coalitionPartyIds=[...coalition.partyIds];politics.government.coalitionShare=coalition.share;addEvent(world,`انسحب حزب ${party?.name||partyId} من الائتلاف في ${kingdom.name}، وبقيت الحكومة بأغلبية ${coalition.share}%.`,'political-coalition');}
 return clone({coalition:politics.coalition,government:politics.government,ruler:kingdom.ruler});
}
export function defectPoliticalSupport(world,kingdomId,fromPartyId,toPartyId,points=8){
 const {kingdom,politics}=politicalState(world,kingdomId);
 if(fromPartyId===toPartyId) throw new Error('لا يمكن الانشقاق إلى الحزب نفسه');
 if(!Number.isInteger(points)||points<1||points>20) throw new Error('حجم الانشقاق يجب أن يكون من 1 إلى 20 نقطة');
 const from=politics.parties.find(p=>p.id===fromPartyId),to=politics.parties.find(p=>p.id===toPartyId); if(!from||!to) throw new Error('الحزب المصدر أو المستقبِل غير موجود');
 if(from.support<points+1) throw new Error('لا يملك الحزب المصدر دعمًا كافيًا للانشقاق');
 from.support-=points;to.support=Math.min(95,to.support+points);
 addEvent(world,`انتقل ${points} نقطة من الدعم الشعبي من ${from.name} إلى ${to.name} في ${kingdom.name} بعد انشقاق سياسي.`,'party-defection');
 return clone({from,to});
}
export function voteNoConfidence(world,kingdomId,replacementPartyId){
 const {kingdom,politics}=politicalState(world,kingdomId); const gov=politics.government;
 if(!gov) throw new Error('لا توجد حكومة قائمة لسحب الثقة منها');
 const replacement=politics.parties.find(p=>p.id===replacementPartyId); if(!replacement) throw new Error('الحزب المرشح لتشكيل الحكومة غير موجود');
 if(replacement.id===gov.partyId) throw new Error('يجب اختيار حزب آخر لتشكيل الحكومة الجديدة');
 const old=politics.parties.find(p=>p.id===gov.partyId); if(replacement.support<(old?.support||0)+5) throw new Error('لا يملك الحزب البديل دعمًا كافيًا لسحب الثقة');
 const previous=gov.leader; politics.government={partyId:replacement.id,partyName:replacement.name,leader:replacement.leader,coalitionPartyIds:[replacement.id],coalitionShare:0,mandate:Math.max(1,gov.mandate||4),started:world.year,replacedByConfidenceVote:true}; politics.coalition=null;
 kingdom.legitimacy=Math.max(0,Math.min(100,kingdom.legitimacy+1));
 addEvent(world,`سحب البرلمان الثقة من رئيس الحكومة ${previous}، وتولى ${replacement.leader} رئاسة الحكومة الجديدة. بقي الملك ${kingdom.ruler} على العرش.`,'confidence-vote');
 return clone({government:politics.government,previousLeader:previous,ruler:kingdom.ruler,legitimacy:kingdom.legitimacy});
}

// Stage 74: multilateral organizations, collective decisions and peace conferences.
function internationalState(world){world.internationalOrganizations ||= [];world.internationalResolutions ||= [];return {organizations:world.internationalOrganizations,resolutions:world.internationalResolutions};}
export function getInternationalStatus(world){const s=internationalState(world);return clone({organizations:s.organizations,resolutions:s.resolutions,kingdoms:world.kingdoms.map(k=>({id:k.id,name:k.name,treasury:k.treasury,stability:k.stability}))});}
export function foundInternationalOrganization(world,founderId,name,memberIds,charter='cooperation'){
 const founder=findKingdom(world,founderId);if(!founder)throw new Error('المملكة المؤسسة غير موجودة');if(typeof name!=='string'||name.trim().length<3||name.trim().length>48)throw new Error('اسم المنظمة يجب أن يكون بين 3 و48 حرفًا');if(!Array.isArray(memberIds)||memberIds.length<2||memberIds.length>world.kingdoms.length||new Set(memberIds).size!==memberIds.length||!memberIds.includes(founderId))throw new Error('يجب اختيار المؤسس وعضوين على الأقل دون تكرار');if(!['cooperation','defense','peace'].includes(charter))throw new Error('ميثاق المنظمة غير صحيح');const members=memberIds.map(id=>findKingdom(world,id));if(members.some(x=>!x))throw new Error('إحدى الممالك المختارة غير موجودة');if(members.some(x=>x.treasury<80))throw new Error('كل مملكة تحتاج 80 ذهبًا للمساهمة في التأسيس');const s=internationalState(world);if(s.organizations.some(o=>o.name===name.trim()))throw new Error('اسم المنظمة مستخدم بالفعل');for(const k of members)k.treasury-=80;const org={id:`org-${world.tick}-${s.organizations.length+1}`,name:name.trim(),founderId,charter,members:memberIds.slice(),createdYear:world.year,active:true,resolutionIds:[]};s.organizations.unshift(org);addEvent(world,`تأسست منظمة ${org.name} بمشاركة ${members.map(k=>k.name).join(' و')}.`,'international-organization');return clone(org);
}
export function proposeInternationalResolution(world,organizationId,proposerId,type,targetId,terms=''){
 const s=internationalState(world),org=s.organizations.find(o=>o.id===organizationId&&o.active);if(!org)throw new Error('المنظمة غير موجودة أو غير نشطة');if(!org.members.includes(proposerId))throw new Error('المملكة ليست عضوًا في المنظمة');if(!['mutual-defense','peace-conference','collective-sanctions'].includes(type))throw new Error('نوع القرار غير صحيح');if(type==='mutual-defense'){if(targetId&&!findKingdom(world,targetId))throw new Error('المملكة المستهدفة غير موجودة');}else{if(!targetId||!findKingdom(world,targetId)||org.members.includes(targetId))throw new Error('يجب تحديد مملكة خارج المنظمة');}if(type==='peace-conference'&&!world.wars.some(w=>w.status==='active'&&(w.attackerId===proposerId&&w.defenderId===targetId||w.defenderId===proposerId&&w.attackerId===targetId)))throw new Error('لا توجد حرب نشطة بين الطرفين لعقد مؤتمر سلام');const r={id:`res-${world.tick}-${s.resolutions.length+1}`,organizationId,proposerId,type,targetId:targetId||null,terms:String(terms).slice(0,240),votes:{},status:'voting',createdYear:world.year,result:null};s.resolutions.unshift(r);org.resolutionIds.unshift(r.id);addEvent(world,`قدمت ${findKingdom(world,proposerId).name} قرارًا إلى منظمة ${org.name}.`,'international-resolution');return clone(r);
}
export function voteInternationalResolution(world,resolutionId,kingdomId,vote){const s=internationalState(world),r=s.resolutions.find(x=>x.id===resolutionId&&x.status==='voting');if(!r)throw new Error('القرار غير موجود أو تم حسمه');const org=s.organizations.find(o=>o.id===r.organizationId);if(!org?.members.includes(kingdomId))throw new Error('المملكة ليست عضوًا في المنظمة');if(!['yes','no','abstain'].includes(vote))throw new Error('التصويت غير صحيح');if(r.votes[kingdomId])throw new Error('تم تسجيل تصويت هذه المملكة بالفعل');r.votes[kingdomId]=vote;const votes=Object.values(r.votes);if(votes.length===org.members.length){const yes=votes.filter(x=>x==='yes').length,passed=yes>org.members.length/2;r.status=passed?'passed':'rejected';if(passed){if(r.type==='mutual-defense'){org.defensePact={active:true,adoptedYear:world.year};}else if(r.type==='collective-sanctions'){const target=findKingdom(world,r.targetId),contributors=org.members.map(id=>findKingdom(world,id));const per=30;let paid=0;for(const k of contributors)if(k.treasury>=per){k.treasury-=per;paid+=per;}const loss=Math.min(target.treasury,paid);target.treasury-=loss;target.stability=Math.max(0,target.stability-2);r.result={targetLoss:loss,stabilityLoss:2};}else if(r.type==='peace-conference'){const war=world.wars.find(w=>w.status==='active'&&((w.attackerId===r.proposerId&&w.defenderId===r.targetId)||(w.defenderId===r.proposerId&&w.attackerId===r.targetId)));if(war){war.status='peace-conference';war.conference={organizationId:org.id,terms:r.terms,year:world.year};r.result={warId:war.id,conferenceOpened:true};}}}addEvent(world,`تم ${passed?'اعتماد':'رفض'} القرار ${r.id} في منظمة ${org.name}.`,'international-resolution');}return clone({resolution:r,complete:r.status!=='voting'});}


// Stage 75: security council, veto, peacekeeping and international observers.
function securityState(world){world.securityCouncil ||= {permanentSeats:world.kingdoms.slice(0,2).map(k=>k.id),resolutions:[],missions:[],observers:[]};return world.securityCouncil;}
export function getSecurityCouncilStatus(world){const s=securityState(world);return clone({...s,kingdoms:world.kingdoms.map(k=>({id:k.id,name:k.name,treasury:k.treasury,stability:k.stability}))});}
export function proposeSecurityResolution(world,proposerId,type,targetId,terms=''){
 const s=securityState(world);if(!s.permanentSeats.includes(proposerId))throw new Error('يجب أن تكون المملكة صاحبة مقعد دائم لطرح قرار في مجلس الأمن');
 if(!['peacekeeping','observer-mission','international-sanctions'].includes(type))throw new Error('نوع القرار غير صحيح');const target=findKingdom(world,targetId);if(!target)throw new Error('المملكة المستهدفة غير موجودة');
 if(s.resolutions.some(r=>r.status==='voting'))throw new Error('يوجد قرار لم يُحسم بعد');
 const r={id:`sc-${world.tick}-${s.resolutions.length+1}`,proposerId,type,targetId,terms:String(terms).slice(0,240),votes:{},vetoedBy:null,status:'voting',createdYear:world.year,result:null};s.resolutions.unshift(r);addEvent(world,`طُرح قرار في مجلس الأمن بشأن ${target.name}.`,'security-council');return clone(r);
}
export function voteSecurityResolution(world,resolutionId,kingdomId,vote){const s=securityState(world),r=s.resolutions.find(x=>x.id===resolutionId&&x.status==='voting');if(!r)throw new Error('قرار مجلس الأمن غير موجود أو حُسم');if(!s.permanentSeats.includes(kingdomId))throw new Error('التصويت في مجلس الأمن متاح للأعضاء الدائمين فقط');if(!['yes','no','abstain','veto'].includes(vote))throw new Error('التصويت غير صحيح');if(r.votes[kingdomId])throw new Error('تم تسجيل تصويت المملكة بالفعل');r.votes[kingdomId]=vote;if(vote==='veto'){r.vetoedBy=kingdomId;r.status='vetoed';addEvent(world,`استخدمت ${findKingdom(world,kingdomId).name} حق النقض ضد قرار مجلس الأمن.`,'security-veto');return clone({resolution:r,complete:true});}
 if(s.permanentSeats.every(id=>r.votes[id])){const yes=Object.values(r.votes).filter(v=>v==='yes').length;r.status=yes>=2?'passed':'rejected';if(r.status==='passed'){const target=findKingdom(world,r.targetId);if(r.type==='peacekeeping'){const contributors=s.permanentSeats.map(id=>findKingdom(world,id));if(contributors.some(k=>k.treasury<50)){r.status='rejected';r.result={reason:'insufficient-funds'};}else{contributors.forEach(k=>k.treasury-=50);target.stability=Math.min(100,target.stability+4);const m={id:`pk-${world.tick}-${s.missions.length+1}`,targetId:r.targetId,memberIds:s.permanentSeats.slice(),status:'deployed',deployedYear:world.year,mandate:r.terms||'حماية المدنيين ومراقبة وقف القتال',funding:150};s.missions.unshift(m);r.result={missionId:m.id,stabilityGain:4};}}
 else if(r.type==='observer-mission'){const o={id:`obs-${world.tick}-${s.observers.length+1}`,targetId:r.targetId,memberIds:s.permanentSeats.slice(),status:'active',deployedYear:world.year,mandate:r.terms||'مراقبة الأوضاع وتوثيق الخروقات'};s.observers.unshift(o);r.result={observerId:o.id};}
 else {const loss=Math.min(target.treasury,120);target.treasury-=loss;target.stability=Math.max(0,target.stability-3);r.result={treasuryLoss:loss,stabilityLoss:3};}}}addEvent(world,`حُسم قرار مجلس الأمن ${r.id}: ${r.status}.`,'security-council');return clone({resolution:r,complete:r.status!=='voting'});}
export function withdrawPeacekeepingMission(world,missionId,requesterId){const s=securityState(world),m=s.missions.find(x=>x.id===missionId&&x.status==='deployed');if(!m)throw new Error('بعثة حفظ السلام غير موجودة أو منتهية');if(!m.memberIds.includes(requesterId))throw new Error('المملكة ليست مشاركة في البعثة');if((world.internationalForces||[]).some(f=>f.missionId===missionId&&['active','marching','deployed'].includes(f.status)))throw new Error('يجب إنهاء القوة الدولية وإعادتها أولًا قبل سحب التفويض');m.status='withdrawn';m.withdrawnYear=world.year;addEvent(world,`انتهت بعثة حفظ السلام ${m.id}.`,'peacekeeping');return clone(m);}

// Stage 76: operational multinational peacekeeping forces (simulation layer).
function peacekeepingState(world){world.internationalForces ||= [];return world.internationalForces;}
export function getInternationalForcesStatus(world){const forces=peacekeepingState(world);return clone({forces,missions:(world.securityCouncil?.missions||[]),kingdoms:world.kingdoms.map(k=>({id:k.id,name:k.name,treasury:k.treasury,army:k.army,armyUnits:k.armyUnits||{infantry:k.army||0,archers:0,cavalry:0},mapPosition:k.mapPosition}))});}
// Stage 77: live 3D formation payload for multinational forces. The roster is a representative visual sample, not one mesh per soldier.
export function getInternationalForceVisual(world, forceId){
 const f=peacekeepingState(world).find(x=>x.id===forceId); if(!f) throw new Error('القوة الدولية غير موجودة');
 const target=findKingdom(world,f.targetId), leader=findKingdom(world,f.leaderId);
 const roster=(f.contributions||[]).flatMap((c,ci)=>makeVisualRoster(c.units||{},'balanced').map((u,i)=>({...u,kingdomId:c.kingdomId,kingdomName:c.kingdomName,slotX:u.slotX+(ci-((f.contributions||[]).length-1)/2)*5})));
 const fallback={x:0,y:0}; const from=leader?.mapPosition||fallback; const to=target?.mapPosition||fallback;
 const current=f.position||from; const progress=Math.max(0,Math.min(100,f.progress||0));
 const mission=world.securityCouncil?.missions?.find(m=>m.id===f.missionId); const contributors=(f.contributions||[]).map((c,index)=>({kingdomId:c.kingdomId,kingdomName:c.kingdomName,soldiers:c.soldiers,units:c.units,visualCount:roster.filter(u=>u.kingdomId===c.kingdomId).length,flagIndex:index})); const assignmentLabels={'city-guard':'حراسة المدن','road-patrol':'دوريات الطرق','caravan-escort':'مرافقة القوافل','stability-support':'دعم الاستقرار','awaiting-deployment':'بانتظار الانتشار'}; return clone({forceId:f.id,missionId:f.missionId,targetId:f.targetId,targetName:target?.name||f.targetId,leaderName:f.leaderName,soldiers:f.soldiers,losses:f.losses,units:f.units,status:f.status,assignment:f.assignment,assignmentLabel:assignmentLabels[f.assignment]||f.assignment,mandate:mission?.mandate||'تفويض حفظ السلام',contributors,progress,daysRemaining:f.daysRemaining,routeKm:f.routeKm,spent:f.spent,budget:f.budget,roster,route:{from,to,current,progress:progress/100,status:f.status,remainingDays:f.daysRemaining||0,totalDays:Math.max(0,Math.ceil((f.routeKm||0)/100)),distanceKm:f.routeKm||0}});
}
export function formInternationalForce(world,missionId,leaderId,contributions,budget=0){
 const mission=world.securityCouncil?.missions?.find(m=>m.id===missionId&&m.status==='deployed');if(!mission)throw new Error('لا يمكن تشكيل قوة دون بعثة حفظ سلام معتمدة ونشطة');
 if(peacekeepingState(world).some(f=>f.missionId===missionId))throw new Error('تم تشكيل قوة لهذه البعثة من قبل؛ لا يمكن تكرار المهمة أو التمويل');
 if(!mission.memberIds.includes(leaderId))throw new Error('القائد يجب أن يكون من دولة مشاركة في التفويض');
 if(!Array.isArray(contributions)||!contributions.length)throw new Error('حدد مساهمات عسكرية من دولة مشاركة واحدة على الأقل');
 if(!Number.isInteger(budget)||budget<0||budget>10000)throw new Error('ميزانية المهمة غير صحيحة');
 const normalized=[],seen=new Set();let total=0;
 for(const c of contributions){if(!mission.memberIds.includes(c.kingdomId)||seen.has(c.kingdomId))throw new Error('المساهمة يجب أن تأتي من عضو مشارك دون تكرار');seen.add(c.kingdomId);const k=findKingdom(world,c.kingdomId);if(!k)throw new Error('الدولة المساهمة غير موجودة');const units={infantry:Number(c.infantry||0),archers:Number(c.archers||0),cavalry:Number(c.cavalry||0)};if(Object.values(units).some(n=>!Number.isInteger(n)||n<0)||Object.values(units).every(n=>n===0))throw new Error('أعداد الوحدات يجب أن تكون أعدادًا صحيحة موجبة في مجموعها');k.armyUnits||={infantry:k.army||0,archers:0,cavalry:0};for(const [type,n] of Object.entries(units))if((k.armyUnits[type]||0)<n)throw new Error(`احتياطي ${k.name} من ${type} غير كافٍ`);const soldiers=Object.values(units).reduce((a,b)=>a+b,0);total+=soldiers;normalized.push({kingdomId:k.id,kingdomName:k.name,units,soldiers});}
 if(total>3000)throw new Error('الحد الأقصى للقوة الدولية 3000 جندي في هذه المرحلة');
 const funders=mission.memberIds.map(id=>findKingdom(world,id));if(funders.some(k=>k.treasury<0))throw new Error('خزائن الدول المشاركة غير صالحة');
 // The council's original 50-gold contribution per permanent member already funded the mission; this is an additional, explicit operational budget.
 const payer=findKingdom(world,leaderId);if(payer.treasury<budget)throw new Error('خزانة دولة القائد لا تكفي للميزانية التشغيلية');payer.treasury-=budget;
 for(const c of normalized){const k=findKingdom(world,c.kingdomId);for(const [type,n] of Object.entries(c.units))k.armyUnits[type]-=n;k.army=Math.max(0,(k.army||0)-c.soldiers);}
 const force={id:`if-${world.tick}-${peacekeepingState(world).length+1}`,missionId,targetId:mission.targetId,memberIds:mission.memberIds.slice(),leaderId,leaderName:payer.name,contributions:normalized,units:normalized.reduce((a,c)=>{for(const [t,n] of Object.entries(c.units))a[t]=(a[t]||0)+n;return a;},{infantry:0,archers:0,cavalry:0}),soldiers:total,budget,spent:0,position:{x:0,y:0},destination:null,progress:0,routeKm:0,daysRemaining:0,status:'active',assignment:'awaiting-deployment',createdYear:world.year,losses:0};
 peacekeepingState(world).unshift(force);mission.forceId=force.id;mission.forceDeployedYear=world.year;addEvent(world,`تشكلت القوة الدولية ${force.id} بقيادة ${force.leaderName} بقوام ${total} جنديًا.`,'international-force');return clone(force);
}
export function deployInternationalForce(world,forceId,requesterId,assignment='city-guard'){
 const f=peacekeepingState(world).find(x=>x.id===forceId&&x.status!=='withdrawn');if(!f)throw new Error('القوة الدولية غير نشطة أو غير موجودة');if(!f.memberIds.includes(requesterId))throw new Error('الطلب يجب أن يصدر من دولة مشاركة');if(f.status!=='active'||f.destination)throw new Error('القوة في مهمة ميدانية بالفعل');if(!['city-guard','road-patrol','caravan-escort','stability-support'].includes(assignment))throw new Error('نوع المهمة الميدانية غير صحيح');
 const target=findKingdom(world,f.targetId);if(!target)throw new Error('هدف التفويض غير موجود');const origin=findKingdom(world,requesterId);const a=origin.mapPosition||{x:0,y:0},b=target.mapPosition||{x:0,y:0};const km=Math.max(10,Math.round(Math.hypot(b.x-a.x,b.y-a.y)*2));f.position={...a};f.destination={...b};f.routeKm=km;f.progress=0;f.daysRemaining=Math.max(1,Math.ceil(km/100));f.assignment=assignment;f.status='marching';f.departedYear=world.year;addEvent(world,`تحركت القوة الدولية ${f.id} نحو ${target.name} لتنفيذ مهمة ${assignment}.`,'international-force');return clone(f);
}
export function advanceInternationalForces(world,days=1){if(!Number.isInteger(days)||days<1||days>30)throw new Error('عدد الأيام يجب أن يكون بين 1 و30');const events=[];for(const f of peacekeepingState(world)){if(f.status==='marching'){const moved=Math.min(days,f.daysRemaining);f.daysRemaining-=moved;f.progress=Math.min(100,Math.round((1-f.daysRemaining/Math.max(1,Math.ceil(f.routeKm/100)))*100));f.position={x:Math.round((f.destination.x-f.position.x)*moved/Math.max(1,f.daysRemaining+moved)+f.position.x),y:Math.round((f.destination.y-f.position.y)*moved/Math.max(1,f.daysRemaining+moved)+f.position.y)};if(f.daysRemaining===0){f.status='deployed';f.position={...f.destination};const target=findKingdom(world,f.targetId);if(f.assignment==='city-guard')target.stability=Math.min(100,target.stability+2);if(f.assignment==='stability-support')target.stability=Math.min(100,target.stability+5);f.arrivedYear=world.year;events.push(`وصلت القوة ${f.id} إلى ${target.name}.`);}}
 else if(f.status==='deployed'){const target=findKingdom(world,f.targetId);const hostile=(world.rebellions||[]).find(r=>r.kingdomId===f.targetId&&r.status==='active');const hostileArmy=(world.fieldArmies||[]).find(a=>a.targetId===f.targetId&&a.status==='marching'&&a.kingdomId!==f.targetId);if(hostile||hostileArmy){const enemy=hostile?.force||hostileArmy.soldiers||0;const committed=Math.min(f.soldiers,Math.max(1,Math.ceil(enemy*.35)));const loss=Math.min(committed,Math.max(1,Math.ceil(enemy*.08)));const per=Math.min(f.soldiers,loss);f.soldiers-=per;f.losses+=per;let left=per;for(const c of f.contributions){const take=Math.min(c.soldiers,left);if(!take)continue;let remain=take;for(const t of ['infantry','archers','cavalry']){const n=Math.min(c.units[t],remain);c.units[t]-=n;f.units[t]-=n;remain-=n;}c.soldiers-=take;left-=take;if(!left)break;}if(hostile){hostile.force=Math.max(0,hostile.force-committed);if(hostile.force===0)hostile.status='suppressed';}if(hostileArmy){hostileArmy.soldiers=Math.max(0,hostileArmy.soldiers-committed);if(hostileArmy.soldiers===0)hostileArmy.status='defeat';}target.stability=Math.min(100,target.stability+1);events.push(`اشتبكت القوة ${f.id} مع قوات معادية؛ خسائرها ${per}.`);}
 if(f.assignment==='city-guard')target.stability=Math.min(100,target.stability+days);if(f.assignment==='road-patrol')for(const c of (world.caravans||[]).filter(c=>c.status==='travelling'&&(c.originId===f.targetId||c.targetId===f.targetId)))c.escortBonus=Math.min(30,(c.escortBonus||0)+5*days);if(f.assignment==='caravan-escort')for(const c of (world.caravans||[]).filter(c=>c.status==='travelling'&&(c.originId===f.targetId||c.targetId===f.targetId)))c.escortBonus=Math.min(50,(c.escortBonus||0)+10*days);const daily=Math.min(f.budget-f.spent,Math.max(1,Math.ceil(f.soldiers/100))*days);f.spent+=daily;}}
 addEvent(world,`تم تحديث حركة ومهام القوات الدولية لمدة ${days} يومًا.`,'international-force');return clone({forces:peacekeepingState(world),events});}
export function withdrawInternationalForce(world,forceId,requesterId){const f=peacekeepingState(world).find(x=>x.id===forceId&&['active','marching','deployed'].includes(x.status));if(!f)throw new Error('القوة الدولية غير نشطة أو منتهية');if(!f.memberIds.includes(requesterId))throw new Error('الدولة ليست مشاركة في القوة');const m=world.securityCouncil?.missions?.find(x=>x.id===f.missionId);if(!m||m.status!=='deployed')throw new Error('تفويض مجلس الأمن منتهٍ؛ لا يمكن إبقاء القوة الميدانية');for(const c of f.contributions){const k=findKingdom(world,c.kingdomId);k.armyUnits||={infantry:0,archers:0,cavalry:0};for(const [t,n] of Object.entries(c.units))k.armyUnits[t]=(k.armyUnits[t]||0)+n;k.army=(k.army||0)+c.soldiers;}f.status='withdrawn';f.withdrawnYear=world.year;f.returnedSoldiers=f.contributions.reduce((n,c)=>n+c.soldiers,0);f.budgetReturned=f.budget-f.spent;const payer=findKingdom(world,f.leaderId);payer.treasury+=f.budgetReturned;f.budget=f.spent;f.destination=null;addEvent(world,`عادت القوة الدولية ${f.id} إلى احتياطيات الدول المشاركة؛ عاد ${f.returnedSoldiers} جنديًا.`,'international-force');return clone(f);}
