import { buildStructure,setTaxRate,proposeDiplomacy,declareWar,proposePeace,answerPeaceProposal,addFamilyMember,setHeir,marryFamilyMembers,transferThroneToHeir,runAiTurn,startRebellion,suppressRebellion,negotiateRebellion,attemptCoup,startIntrigue,investigateIntrigue,pledgeLoyalty,recordCharacterDeath,getFamilyTree,appointCouncilMember,dismissCouncilMember,getCouncil,appointGeneral,issueMilitaryOrder,getMilitaryStatus,recruitUnits,setArmyFormation,getArmyComposition,dispatchFieldArmy,advanceMarches,resolveFieldBattle,resolveFieldPursuit,getFieldPursuitOptions,startFieldRetreat,advanceFieldRetreats,interceptFieldRetreat,getFieldArmyStatus,getCampaignStatus,getPrisonerStatus,getPrisonFacilityStatus,buildPrisonFacility,assignPrisonGuards,setPrisonCorruption,captureImportantPerson,negotiateImportantRelease,negotiateHostageTreaty,transferPrisoners,ransomPrisoners,releasePrisoners,exchangePrisoners,attemptPrisonerEscape,startSiege,reinforceSiegeDefenses,advanceSieges,resolveSiege,getSiegeStatus,buildSiegeEngine,getSiegeEngineOptions,buildSiegeDefense,getSiegeDefenseOptions,getKingdomDefenses,dispatchReliefArmy,resolveReliefBattle,getBattlePlanOptions,getBattleEnvironmentOptions,getFieldCommandOptions,issueFieldArmyCommand,getArmyVisualRoster,getVisualBattleScene,launchIntelligenceMission,advanceIntelligenceMissions,getIntelligenceStatus,getIntelligenceMissionOptions,improveCounterintelligence,dispatchCaravan,advanceCaravans,getCaravanStatus,getTradeOptions,getMarketStatus,executeMarketOrder,advanceEconomyDays,getCityStatus,assignCityWorkers,buildHousing,advanceCityDays,getUrbanStatus,assignCityGuards,buildPoliceStation,migratePopulation,advanceUrbanDays,getCityPlan,buildUrbanBuilding,buildUrbanRoad,upgradeCityWall,getOccupationStatus,administerOccupation,advanceOccupation,getAnnexationStatus,annexOccupiedTerritory,getTerritorialHistory,getProvinceStatus,administerProvince,advanceProvinceAdministration,getDistrictStatus,createProvinceDistricts,administerDistrict,advanceDistrictAdministration,getDistrictOversight,submitDistrictComplaint,investigateDistrictComplaint,removeDistrictSteward,getLocalElectionStatus,nominateLocalCandidate,campaignLocalCandidate,holdLocalElection,getKingdomPolitics,foundPoliticalParty,fundPoliticalCampaign,holdNationalElection,advancePoliticalClimate,respondToPoliticalProtest,formPoliticalCoalition,withdrawFromPoliticalCoalition,defectPoliticalSupport,voteNoConfidence,getForeignPolicyStatus,applyDiplomaticPressure,covertlySupportForeignParty,imposeEconomicSanctions,liftEconomicSanctions,advanceForeignPolicy,getInternationalStatus,foundInternationalOrganization,proposeInternationalResolution,voteInternationalResolution,getSecurityCouncilStatus,proposeSecurityResolution,voteSecurityResolution,withdrawPeacekeepingMission,getInternationalForcesStatus,getInternationalForceVisual,formInternationalForce,deployInternationalForce,advanceInternationalForces,withdrawInternationalForce,getAIMilitaryStatus,requestAllianceReinforcements,getAllianceSupportStatus } from './world.mjs';
import { createInitialWorld, clone } from './world.mjs';

const KEY='empires-world-v114';
class LocalStore{
  constructor(){this.world=createInitialWorld();}
  async load(){
    let raw=null;
    try{raw=localStorage.getItem(KEY);}catch(e){}
    if(!raw){ try{const r=await fetch('world.json');if(r.ok)raw=await r.text();}catch(e){} }
    if(raw){ try{ this.world=JSON.parse(raw); }catch(e){ this.world=createInitialWorld(); } }
    const w=this.world;
    w.rebellions ||= []; w.fieldArmies ||= []; w.spyMissions ||= []; w.intelligenceReports ||= [];
    w.caravans ||= []; w.prisonerRecords ||= []; w.wars ||= []; w.territorialHistory ||= [];
    w.internationalOrganizations ||= []; w.internationalResolutions ||= [];
    for (const k of w.kingdoms||[]) { k.sovereignId ||= k.annexedBy || k.id; k.fortification ??= 50;
      k.marketStock ||= {food:180,wood:120,stone:100,iron:70};
      k.mapPosition ||= ({north:{x:80,y:100},south:{x:360,y:360},east:{x:620,y:130}}[k.id] || {x:0,y:0}); }
    for (const k of w.kingdoms||[]) getKingdomPolitics(w,k.id);
    await this.save();
  }
  async save(){ try{ localStorage.setItem(KEY, JSON.stringify(this.world)); }catch(e){ console.warn('save failed', e); } }
  snapshot(){ return clone(this.world); }
}
const store=new LocalStore();
const ready=store.load();
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.glb':'model/gltf-binary'};
const send=(res,status,obj)=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj));};
const body=async req=>{let s='';for await(const c of req)s+=c;if(s.length>1e5)throw new Error('الطلب كبير جدًا');return s?JSON.parse(s):{};};
export async function handleRequest(req,res){
  await ready;

 try{
  if(req.method==='OPTIONS'){res.writeHead(204,{'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type'});return res.end();}
  const url=new URL(req.url,'http://localhost');
  if(req.method==='GET'&&url.pathname==='/api/health')return send(res,200,{ok:true,stage:2,worldYear:store.world.year});
  if(req.method==='GET'&&url.pathname==='/api/world'){for(const k of store.world.kingdoms)getCityPlan(store.world,k.id);return send(res,200,store.snapshot());}
  if(req.method==='GET'&&url.pathname==='/api/foreign-policy')return send(res,200,{foreignPolicy:getForeignPolicyStatus(store.world)});
  if(req.method==='GET'&&url.pathname==='/api/international')return send(res,200,{international:getInternationalStatus(store.world)});
  if(req.method==='GET'&&url.pathname==='/api/security-council')return send(res,200,{securityCouncil:getSecurityCouncilStatus(store.world)});
  if(req.method==='GET'&&url.pathname==='/api/international-forces')return send(res,200,{internationalForces:getInternationalForcesStatus(store.world)});
  const internationalForceVisualMatch=url.pathname.match(/^\/api\/international-forces\/([^/]+)\/visual$/);
  if(req.method==='GET'&&internationalForceVisualMatch)return send(res,200,{visual:getInternationalForceVisual(store.world,decodeURIComponent(internationalForceVisualMatch[1]))});
  if(req.method==='GET'&&url.pathname==='/api/occupation')return send(res,200,{occupations:getOccupationStatus(store.world)});
  if(req.method==='GET'&&url.pathname==='/api/annexation')return send(res,200,{candidates:getAnnexationStatus(store.world),history:getTerritorialHistory(store.world)});
  if(req.method==='GET'&&url.pathname==='/api/provinces')return send(res,200,{provinces:getProvinceStatus(store.world)});
  if(req.method==='GET'&&url.pathname==='/api/districts')return send(res,200,{districts:getDistrictStatus(store.world),oversight:getDistrictOversight(store.world)});
  if(req.method==='GET'&&url.pathname==='/api/local-elections')return send(res,200,{elections:getLocalElectionStatus(store.world)});
  const politicsMatch=url.pathname.match(/^\/api\/politics\/([^/]+)$/);
  if(req.method==='GET'&&politicsMatch)return send(res,200,{politics:getKingdomPolitics(store.world,decodeURIComponent(politicsMatch[1]))});
  if(req.method==='GET'&&url.pathname==='/api/ai/military')return send(res,200,{militaryAI:getAIMilitaryStatus(store.world)});
  if(req.method==='GET'&&url.pathname==='/api/alliances/support')return send(res,200,{allianceSupport:getAllianceSupportStatus(store.world)});
  if(req.method==='GET'&&url.pathname==='/api/army/field')return send(res,200,{fieldArmies:getFieldArmyStatus(store.world),battlePlans:getBattlePlanOptions(),environmentOptions:getBattleEnvironmentOptions(),fieldCommands:getFieldCommandOptions(),fieldPursuitOptions:getFieldPursuitOptions()});
  if(req.method==='GET'&&url.pathname==='/api/campaign')return send(res,200,{campaign:getCampaignStatus(store.world)});
  const battleVisualMatch=url.pathname.match(/^\/api\/battle\/visual\/([^/]+)$/);
  if(req.method==='GET'&&battleVisualMatch)return send(res,200,{scene:getVisualBattleScene(store.world,decodeURIComponent(battleVisualMatch[1]))});
  const armyVisualMatch=url.pathname.match(/^\/api\/army\/([^/]+)\/visual$/);
  if(req.method==='GET'&&armyVisualMatch)return send(res,200,{formation:getArmyVisualRoster(store.world,decodeURIComponent(armyVisualMatch[1]))});
  const cityMatch=url.pathname.match(/^\/api\/city\/([^/]+)$/);
  if(req.method==='GET'&&cityMatch)return send(res,200,{city:getCityStatus(store.world,decodeURIComponent(cityMatch[1]))});
  const planMatch=url.pathname.match(/^\/api\/city\/plan\/([^/]+)$/);
  if(req.method==='GET'&&planMatch)return send(res,200,{plan:getCityPlan(store.world,decodeURIComponent(planMatch[1]))});
  const urbanMatch=url.pathname.match(/^\/api\/city\/urban\/([^/]+)$/);
  if(req.method==='GET'&&urbanMatch)return send(res,200,{urban:getUrbanStatus(store.world,decodeURIComponent(urbanMatch[1]))});
  const prisonerMatch=url.pathname.match(/^\/api\/prisoners\/([^/]+)$/);
  if(req.method==='GET'&&prisonerMatch)return send(res,200,{prisoners:getPrisonerStatus(store.world,decodeURIComponent(prisonerMatch[1]))});
  const prisonFacilityMatch=url.pathname.match(/^\/api\/prison\/([^/]+)$/);
  if(req.method==='GET'&&prisonFacilityMatch)return send(res,200,{prison:getPrisonFacilityStatus(store.world,decodeURIComponent(prisonFacilityMatch[1]))});
  if(req.method==='GET'&&url.pathname==='/api/trade')return send(res,200,{caravans:getCaravanStatus(store.world),options:getTradeOptions()});
  const marketMatch=url.pathname.match(/^\/api\/market\/([^/]+)$/);
  if(req.method==='GET'&&marketMatch)return send(res,200,{market:getMarketStatus(store.world,decodeURIComponent(marketMatch[1]))});
  if(req.method==='GET'&&url.pathname==='/api/sieges')return send(res,200,{sieges:getSiegeStatus(store.world),engineOptions:getSiegeEngineOptions(),defenseOptions:getSiegeDefenseOptions()});
  const intelMatch=url.pathname.match(/^\/api\/intelligence\/([^/]+)$/);
  if(req.method==='GET'&&intelMatch)return send(res,200,{intelligence:getIntelligenceStatus(store.world,decodeURIComponent(intelMatch[1])),missionOptions:getIntelligenceMissionOptions()});
  const defenseMatch=url.pathname.match(/^\/api\/kingdoms\/([^/]+)\/defenses$/);
  if(req.method==='GET'&&defenseMatch)return send(res,200,{defenses:getKingdomDefenses(store.world,decodeURIComponent(defenseMatch[1]))});
  const compositionMatch=url.pathname.match(/^\/api\/army\/([^/]+)\/composition$/);
  if(req.method==='GET'&&compositionMatch)return send(res,200,{army:getArmyComposition(store.world,decodeURIComponent(compositionMatch[1]))});
  const militaryMatch=url.pathname.match(/^\/api\/military\/([^/]+)$/);
  if(req.method==='GET'&&militaryMatch)return send(res,200,{military:getMilitaryStatus(store.world,decodeURIComponent(militaryMatch[1]))});
  const councilMatch=url.pathname.match(/^\/api\/council\/([^/]+)$/);
  if(req.method==='GET'&&councilMatch)return send(res,200,{council:getCouncil(store.world,decodeURIComponent(councilMatch[1]))});
  const treeMatch=url.pathname.match(/^\/api\/family\/([^/]+)\/tree$/);
  if(req.method==='GET'&&treeMatch)return send(res,200,{tree:getFamilyTree(store.world,decodeURIComponent(treeMatch[1]))});
  if(req.method==='POST'){
   const b=await body(req); let result;
   if(url.pathname==='/api/international/organization') result=foundInternationalOrganization(store.world,b.founderId,b.name,b.memberIds,b.charter);
   else if(url.pathname==='/api/international/resolution') result=proposeInternationalResolution(store.world,b.organizationId,b.proposerId,b.type,b.targetId,b.terms);
   else if(url.pathname==='/api/international/vote') result=voteInternationalResolution(store.world,b.resolutionId,b.kingdomId,b.vote);
   else if(url.pathname==='/api/security-council/resolution') result=proposeSecurityResolution(store.world,b.proposerId,b.type,b.targetId,b.terms);
   else if(url.pathname==='/api/security-council/vote') result=voteSecurityResolution(store.world,b.resolutionId,b.kingdomId,b.vote);
   else if(url.pathname==='/api/security-council/withdraw') result=withdrawPeacekeepingMission(store.world,b.missionId,b.requesterId);
   else if(url.pathname==='/api/international-forces/form') result=formInternationalForce(store.world,b.missionId,b.leaderId,b.contributions,b.budget||0);
   else if(url.pathname==='/api/international-forces/deploy') result=deployInternationalForce(store.world,b.forceId,b.requesterId,b.assignment);
   else if(url.pathname==='/api/international-forces/advance') result=advanceInternationalForces(store.world,b.days||1);
   else if(url.pathname==='/api/international-forces/withdraw') result=withdrawInternationalForce(store.world,b.forceId,b.requesterId);
   else if(url.pathname==='/api/foreign-policy/pressure') result=applyDiplomaticPressure(store.world,b.fromId,b.toId,b.leverage,b.demand);
   else if(url.pathname==='/api/foreign-policy/covert-funding') result=covertlySupportForeignParty(store.world,b.fromId,b.toId,b.partyId,b.budget,b.secrecy);
   else if(url.pathname==='/api/foreign-policy/sanctions') result=imposeEconomicSanctions(store.world,b.fromId,b.toId,b.severity,b.duration);
   else if(url.pathname==='/api/foreign-policy/lift-sanctions') result=liftEconomicSanctions(store.world,b.sanctionId);
   else if(url.pathname==='/api/foreign-policy/advance') result=advanceForeignPolicy(store.world,b.days||1);
   else if(url.pathname==='/api/annexation/annex') result=annexOccupiedTerritory(store.world,b.occupierId,b.targetId);
   else if(url.pathname==='/api/provinces/administer') result=administerProvince(store.world,b.sovereignId,b.provinceId,b.governor,b.competence,b.policy,b.taxRate,b.tributeRate,b.investment);
   else if(url.pathname==='/api/provinces/advance') result=advanceProvinceAdministration(store.world,b.days||1);
   else if(url.pathname==='/api/districts/create') result=createProvinceDistricts(store.world,b.sovereignId,b.provinceId);
   else if(url.pathname==='/api/districts/administer') result=administerDistrict(store.world,b.sovereignId,b.provinceId,b.districtId,b.steward,b.competence,b.focus,b.budget);
   else if(url.pathname==='/api/districts/advance') result=advanceDistrictAdministration(store.world,b.days||1);
   else if(url.pathname==='/api/districts/complaint') result=submitDistrictComplaint(store.world,b.provinceId,b.districtId,b.category,b.severity,b.description);
   else if(url.pathname==='/api/districts/investigate') result=investigateDistrictComplaint(store.world,b.provinceId,b.districtId,b.complaintId);
   else if(url.pathname==='/api/districts/remove-steward') result=removeDistrictSteward(store.world,b.provinceId,b.districtId,b.complaintId);
   else if(url.pathname==='/api/local-elections/nominate') result=nominateLocalCandidate(store.world,b.provinceId,b.districtId,b.name,b.platform,b.popularity);
   else if(url.pathname==='/api/local-elections/campaign') result=campaignLocalCandidate(store.world,b.provinceId,b.districtId,b.candidateId,b.budget);
   else if(url.pathname==='/api/local-elections/hold') result=holdLocalElection(store.world,b.provinceId,b.districtId);
   else if(url.pathname==='/api/politics/party') result=foundPoliticalParty(store.world,b.kingdomId,b.name,b.ideology,b.leader);
   else if(url.pathname==='/api/politics/campaign') result=fundPoliticalCampaign(store.world,b.kingdomId,b.partyId,b.budget);
   else if(url.pathname==='/api/politics/election') result=holdNationalElection(store.world,b.kingdomId);
   else if(url.pathname==='/api/politics/advance') result=advancePoliticalClimate(store.world,b.kingdomId,b.days||1);
   else if(url.pathname==='/api/politics/protest/respond') result=respondToPoliticalProtest(store.world,b.kingdomId,b.response);
   else if(url.pathname==='/api/politics/coalition/form') result=formPoliticalCoalition(store.world,b.kingdomId,b.partyIds);
   else if(url.pathname==='/api/politics/coalition/withdraw') result=withdrawFromPoliticalCoalition(store.world,b.kingdomId,b.partyId);
   else if(url.pathname==='/api/politics/defection') result=defectPoliticalSupport(store.world,b.kingdomId,b.fromPartyId,b.toPartyId,b.points);
   else if(url.pathname==='/api/politics/confidence') result=voteNoConfidence(store.world,b.kingdomId,b.replacementPartyId);
   else if(url.pathname==='/api/occupation/administer') result=administerOccupation(store.world,b.occupierId,b.targetId,b.policy,b.garrison,b.taxRate);
   else if(url.pathname==='/api/occupation/advance') result=advanceOccupation(store.world,b.days||1);
   else if(url.pathname==='/api/prison/build') result=buildPrisonFacility(store.world,b.kingdomId);
   else if(url.pathname==='/api/prison/guards') result=assignPrisonGuards(store.world,b.kingdomId,b.count);
   else if(url.pathname==='/api/prison/corruption') result=setPrisonCorruption(store.world,b.kingdomId,b.corruption);
   else if(url.pathname==='/api/prison/capture-person') result=captureImportantPerson(store.world,b.captorId,b.originId,b.memberId);
   else if(url.pathname==='/api/prison/negotiate-release') result=negotiateImportantRelease(store.world,b.captorId,b.recordId,b.price);
   else if(url.pathname==='/api/prison/hostage-treaty') result=negotiateHostageTreaty(store.world,b.captorId,b.recordId,b.offerGold,b.treatyType,b.turns);
   else if(url.pathname==='/api/prisoners/transfer') result=transferPrisoners(store.world,b.fromId,b.toId,b.recordId,b.count);
   else if(url.pathname==='/api/prisoners/ransom') result=ransomPrisoners(store.world,b.captorId,b.recordId,b.count,b.pricePerPrisoner||20);
   else if(url.pathname==='/api/prisoners/release') result=releasePrisoners(store.world,b.captorId,b.recordId,b.count);
   else if(url.pathname==='/api/prisoners/exchange') result=exchangePrisoners(store.world,b.kingdomId,b.recordId,b.otherRecordId,b.count);
   else if(url.pathname==='/api/prisoners/escape') result=attemptPrisonerEscape(store.world,b.kingdomId,b.recordId,b.days||1);
   else if(url.pathname==='/api/city/plan/build') result=buildUrbanBuilding(store.world,b.kingdomId,b.type,b.x,b.y);
   else if(url.pathname==='/api/city/plan/road') result=buildUrbanRoad(store.world,b.kingdomId,b.x,b.y);
   else if(url.pathname==='/api/city/plan/wall') result=upgradeCityWall(store.world,b.kingdomId);
   else if(url.pathname==='/api/city/guards') result=assignCityGuards(store.world,b.kingdomId,b.count);
   else if(url.pathname==='/api/city/police') result=buildPoliceStation(store.world,b.kingdomId,b.count||1);
   else if(url.pathname==='/api/city/migrate') result=migratePopulation(store.world,b.fromId,b.toId,b.count);
   else if(url.pathname==='/api/city/urban/advance') result=advanceUrbanDays(store.world,b.days);
   else if(url.pathname==='/api/city/workers') result=assignCityWorkers(store.world,b.kingdomId,b.job,b.count);
   else if(url.pathname==='/api/city/housing') result=buildHousing(store.world,b.kingdomId,b.count);
   else if(url.pathname==='/api/city/advance') result=advanceCityDays(store.world,b.days);
   else if(url.pathname==='/api/market/order') result=executeMarketOrder(store.world,b.kingdomId,b.side,b.good,b.quantity);
   else if(url.pathname==='/api/economy/advance') result=advanceEconomyDays(store.world,b.days);
   else if(url.pathname==='/api/trade/caravan') result=dispatchCaravan(store.world,b.originId,b.targetId,b.good,b.quantity,b.escort||0);
   else if(url.pathname==='/api/trade/advance') result=advanceCaravans(store.world,b.days);
   else if(url.pathname==='/api/intelligence/launch') result=launchIntelligenceMission(store.world,b.kingdomId,b.targetKingdomId,b.type,b.agentSkill,b.secrecy);
   else if(url.pathname==='/api/intelligence/advance') result=advanceIntelligenceMissions(store.world,b.days);
   else if(url.pathname==='/api/intelligence/countermeasures') result=improveCounterintelligence(store.world,b.kingdomId);
   else if(url.pathname==='/api/ai/advance') result=runAiTurn(store.world);
   else if(url.pathname==='/api/build') result=buildStructure(store.world,b.kingdomId,b.type);
   else if(url.pathname==='/api/tax') result=setTaxRate(store.world,b.kingdomId,b.rate);
   else if(url.pathname==='/api/diplomacy') result=proposeDiplomacy(store.world,b.from,b.to,b.type);
   else if(url.pathname==='/api/war/declare') result=declareWar(store.world,b.fromId,b.toId,b.casus);
   else if(url.pathname==='/api/war/peace/propose') result=proposePeace(store.world,b.fromId,b.toId,b.gold,b.truceYears);
   else if(url.pathname==='/api/war/peace/answer') result=answerPeaceProposal(store.world,b.kingdomId,b.accept!==false);
   else if(url.pathname==='/api/family') result=addFamilyMember(store.world,b.kingdomId,b);
   else if(url.pathname==='/api/heir') result=setHeir(store.world,b.kingdomId,b.memberId);
   else if(url.pathname==='/api/marriage') result=marryFamilyMembers(store.world,b.kingdomId,b.memberId,b.otherKingdomId,b.otherMemberId);
   else if(url.pathname==='/api/succession') result=transferThroneToHeir(store.world,b.kingdomId);
   else if(url.pathname==='/api/rebellion/start') result=startRebellion(store.world,b.kingdomId,b.force);
   else if(url.pathname==='/api/rebellion/suppress') result=suppressRebellion(store.world,b.kingdomId);
   else if(url.pathname==='/api/rebellion/negotiate') result=negotiateRebellion(store.world,b.kingdomId);
   else if(url.pathname==='/api/coup') result=attemptCoup(store.world,b.kingdomId,b.leaderMemberId,b.support);
   else if(url.pathname==='/api/intrigue/start') result=startIntrigue(store.world,b.kingdomId,b.conspiratorId,b.targetId,b.support,b.secrecy);
   else if(url.pathname==='/api/intrigue/investigate') result=investigateIntrigue(store.world,b.kingdomId,b.plotId,b.diligence);
   else if(url.pathname==='/api/loyalty/pledge') result=pledgeLoyalty(store.world,b.kingdomId,b.memberId,b.amount);
   else if(url.pathname==='/api/death') result=recordCharacterDeath(store.world,b.kingdomId,b.memberId);
   else if(url.pathname==='/api/council/appoint') result=appointCouncilMember(store.world,b.kingdomId,b.memberId,b.office);
   else if(url.pathname==='/api/council/dismiss') result=dismissCouncilMember(store.world,b.kingdomId,b.office);
   else if(url.pathname==='/api/military/general') result=appointGeneral(store.world,b.kingdomId,b.memberId);
   else if(url.pathname==='/api/military/order') result=issueMilitaryOrder(store.world,b.kingdomId,b.orderType);
   else if(url.pathname==='/api/army/recruit') result=recruitUnits(store.world,b.kingdomId,b.unitType,b.count);
   else if(url.pathname==='/api/army/formation') result=setArmyFormation(store.world,b.kingdomId,b.formation);
   else if(url.pathname==='/api/army/march') result=dispatchFieldArmy(store.world,b.kingdomId,b.targetKingdomId,b.units);
   else if(url.pathname==='/api/alliances/request-support') result=requestAllianceReinforcements(store.world,b.armyId,b.allyKingdomId,b.units);
   else if(url.pathname==='/api/army/march/advance') result=advanceMarches(store.world,b.days);
   else if(url.pathname==='/api/army/command') result=issueFieldArmyCommand(store.world,b.armyId,b.commandType);
   else if(url.pathname==='/api/army/battle') result=resolveFieldBattle(store.world,b.armyId,b.battlePlan||'balanced',{terrain:b.terrain||'plains',weather:b.weather||'clear'});
   else if(url.pathname==='/api/army/pursuit') result=resolveFieldPursuit(store.world,b.armyId,b.mode||'aggressive');
   else if(url.pathname==='/api/army/retreat/start') result=startFieldRetreat(store.world,b.armyId);
   else if(url.pathname==='/api/army/retreat/advance') result=advanceFieldRetreats(store.world,b.days);
   else if(url.pathname==='/api/army/retreat/intercept') result=interceptFieldRetreat(store.world,b.armyId,b.pursuerKingdomId);
   else if(url.pathname==='/api/siege/start') result=startSiege(store.world,b.armyId);
   else if(url.pathname==='/api/siege/engines/build') result=buildSiegeEngine(store.world,b.armyId,b.type,b.count);
   else if(url.pathname==='/api/siege/defenses/build') result=buildSiegeDefense(store.world,b.kingdomId,b.type,b.count);
   else if(url.pathname==='/api/siege/advance') result=advanceSieges(store.world,b.days);
   else if(url.pathname==='/api/siege/defend') result=reinforceSiegeDefenses(store.world,b.kingdomId);
   else if(url.pathname==='/api/siege/resolve') result=resolveSiege(store.world,b.armyId);
   else if(url.pathname==='/api/siege/relief/dispatch') result=dispatchReliefArmy(store.world,b.kingdomId,b.besiegedKingdomId,b.units);
   else if(url.pathname==='/api/siege/relief/battle') result=resolveReliefBattle(store.world,b.reliefArmyId);
   else return send(res,404,{error:'المسار غير موجود'});
   await store.save();return send(res,200,{ok:true,result,world:store.snapshot()});
  }
 }catch(e){send(res,400,{error:e.message||'حدث خطأ'});}
}
