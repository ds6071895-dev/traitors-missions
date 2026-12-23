/* who is in the recorded game, and what the seat nobody is sitting in does */
module.exports=R=>{const{log,get,run,setI,setT}=R;
  const Voice=get('Voice'),Session=get('Session'),Net=get('Net'),Bots=get('Bots'),Show=get('Show');
  const say=Voice.say;Voice.say=(t,o={})=>{R.synth.who=o.speaker===undefined?'Claudia':(o.speaker||'Claudia');return say(t,o)};
  const bp=Show.beginParty;Show.beginParty=o=>bp(Object.assign(o,{taskSeconds:+process.env.TASK||45,tableTalk:+process.env.TABLE||undefined}));
  const Look=get('Look');if(Look.setName)Look.setName(process.env.NAME||'Callum');
  // the front door first, with its music, then the game
  if(process.env.DOOR){const secs=+process.env.DOOR;setT(()=>{window.dispatchEvent({type:'pointerdown',target:document,preventDefault(){}});window.dispatchEvent({type:'click',target:document});get('AudioBus').resume();const S=get('Screens');if(S.show)S.show('play');log('front door')},60);setT(()=>{location.search=process.env.QUERY;log('play pressed');Bots.openFromLink()},secs*1000)}
  let ph=null;Net.on&&Net.on(e=>{if(e.type==='phase')log('phase',e.phase,'day',Session.state&&Session.state.day);else if(['murder','reveal','expose','outcome','bell'].includes(e.type))log(e.type,JSON.stringify(e).slice(0,140))});
  let hooked=false;setI(()=>{const s=Session.state;if(!s)return;if(s.phase!==ph){ph=s.phase;log('PHASE',ph,'day',s.day)}
    if(s.phase==='verdict'&&!R._end){R._end=1;log('the end');setT(()=>{R.over=R.now()},(+process.env.CREDITS||55)*1000)}
    const me=s.players.find(p=>p.local);if(!me)return;const v=Session.privateView?Session.privateView(me.id):null;
    if(!me.alive)return;const f=s.floor;
    if(f&&!f.done&&(f.all?(f.ready||[]).indexOf(me.id)<0:f.playerId===me.id)){const k='y'+(f.endsAt||0)+f.all;if(R._y!==k){R._y=k;setT(()=>Net.send({type:'yieldFloor',playerId:me.id}),f.all?+process.env.OPEN||20000:3000)}}
    const F=s.finale;if(F&&!(f&&!f.done)){if(F.stage==='decide'&&!F.votes[me.id])Net.send({type:'decide',playerId:me.id,choice:F.round>1?'end':'banish'});
      if(F.stage==='name'&&!F.names[me.id]){const o=Session.alive().filter(p=>p.id!==me.id&&(!F.tied||F.tied.indexOf(p.id)>=0));if(o.length)Net.send({type:'name',playerId:me.id,targetId:o[(s.day*3+F.round)%o.length].id})}}
    if(v&&v.offer)Net.send({type:'recruitAnswer',playerId:me.id,accept:false});
    if(v&&v.role==='traitor'&&v.night&&!v.night.locked&&v.night.choose&&!v.night.picks[me.id])Net.send({type:'turretPick',playerId:me.id,kind:'carrier',targetId:(v.partners||[]).map(x=>x.id||x).find(id=>{const p=Session.playerById(id);return p&&p.alive})||me.id});
  },500)};
