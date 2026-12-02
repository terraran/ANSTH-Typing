import { ZONE_GAP, ZONE_GRACE, ZONE_TICK_SECS, currentFirebaseUid } from '../firebase';
import { comboMultiplier, fmtScore } from '../engine/scoring';
import { brOrder, isAliveState, playerState } from './presence';

const { useEffect, useRef, useState } = React;

const BAR_H = 48;   // race HUD top bar (holds the next-key box)
// Light box for the "next key" widget inside the blue bar.
function NextKeyBox({ children }) {
  return <div style={{height:'100%',display:'flex',alignItems:'center',padding:'0 8px',background:'#F8EED2',
    borderRight:'3px solid #3B2416',flex:'none'}}>{children}</div>;
}

// Battle Royale lane: only me — plus the leader once the zone starts moving.
// If I am leading, I get the crown and the closest chaser (2nd place) is shown instead.
export function brTrackRunners(roomPlayers, o) {
  const all=raceRunners(roomPlayers,{...o,myLabel:'คุณ',limit:99});
  if (!all.length) return all;
  const me=all[0], rivals=all.slice(1).filter(r=>!r.out);
  if (!o.showLeader || !rivals.length) return [me];
  const top=rivals.reduce((a,b)=>b.pct>a.pct?b:a);
  if (!me.out && me.pct>=top.pct) {
    return [{...me,label:'👑 คุณ'},{...top,label:'อันดับ 2 · '+top.label,tag:true,alpha:.7,color:'#7C3AED'}];
  }
  return [me,{...top,label:'👑 '+top.label,tag:true,alpha:.75,color:'#B45309'}];
}

// Phase 2 — runners for CharKit.RaceTrack: me first, then the nearest rivals.
export function raceRunners(roomPlayers, o={}) {
  if (!window.CharKit) return [];
  const uid=currentFirebaseUid(), total=Math.max(1,o.totalChars||1), myPos=o.myPos||0;
  const others=Object.entries(roomPlayers||{})
    .filter(([k,p])=>p&&!p.isSpectator&&k!==uid&&p.uid!==uid)
    .map(([k,p])=>({id:k,label:p.name||'ผู้เล่น',cfg:CharKit.fromPlayer(p),
      pct:Math.min(1,(Number(p.pos)||0)/total),kpm:Number(p.cpm)||0,
      finished:p.status==='done',out:['eliminated','left','disconnected'].includes(p.status)}))
    .sort((a,b)=>Math.abs(a.pct*total-myPos)-Math.abs(b.pct*total-myPos))
    .slice(0,o.limit??5);
  const me={id:'me',me:true,label:o.myLabel||'คุณ',cfg:o.myCfg||CharKit.fromName(o.myLabel),
    pct:Math.min(1,myPos/total),kpm:o.myKpm||0,finished:myPos>=total,out:!!o.myOut};
  return [me,...others];
}

// 1v1 HUD — live score of both players (score decides the winner) + progress lanes

export function OneVsOneHud({ roomCode, roomPlayers, myName, pos, totalChars, score, streak, myCfg, kpm, laneH, nowTyping, world }) {
  const roster=Object.entries(roomPlayers||{}).filter(([,p])=>!p.isSpectator);
  const uid=currentFirebaseUid();
  const mine=roster.find(([key,p])=>key===uid||p.uid===uid)?.[1]||{};
  const other=roster.find(([key,p])=>key!==uid&&p.uid!==uid);
  const rivalName=other?.[1]?.name||'คู่แข่ง';
  const rival=other?.[1]||{};
  const myPos=Math.max(pos,mine.pos||0);
  const rivalPos=rival.pos||0;
  const myPct=totalChars?Math.max(0,Math.min(100,Math.round(myPos/totalChars*100))):0;
  const rivalPct=totalChars?Math.max(0,Math.min(100,Math.round(rivalPos/totalChars*100))):0;
  const rivalScore=Number(rival.score)||0;
  const lead=score-rivalScore;
  const gap=Math.abs(lead);
  const mult=comboMultiplier(streak);
  const finalSprint=Math.max(myPct,rivalPct)>=80;
  const leadText=!other?'รอคู่แข่ง...':gap<100?'🤝 สูสีมาก!':lead>0?`✨ คุณนำ ${fmtScore(gap)} คะแนน`:`⚡ ตามอยู่ ${fmtScore(gap)} คะแนน`;
  const boxes=[
    {label:(myName||'คุณ')+' (คุณ)',value:score,color:'#347ED0',bg:'#EAF2FB',lead:lead>0},
    {label:rivalName,value:rivalScore,color:'#E79035',bg:'#FEF5EA',lead:lead<0},
  ];
  return (
    <div style={{fontFamily:"'Noto Sans Thai Looped','Sarabun','Noto Sans Thai',sans-serif",border:'1px solid #DBE7F2',borderRadius:12,overflow:'hidden',flex:'0 1 auto',minHeight:0}}>
      {/* One row: next key · room/combo · both scores · who leads (keeps the text box tall enough on short screens) */}
      <div style={{height:BAR_H,padding:'0 8px 0 0',display:'flex',alignItems:'center',gap:8,background:'linear-gradient(100deg,#234D91,#377FD0)',color:'#fff'}}>
        {nowTyping&&<NextKeyBox>{nowTyping}</NextKeyBox>}
        <span style={{display:'flex',flexDirection:'column',lineHeight:1.25,flex:'none',paddingLeft:nowTyping?0:8}}>
          <span style={{fontSize:10,fontWeight:800,letterSpacing:.5,whiteSpace:'nowrap'}}>⚡ 1V1 · {roomCode}</span>
          <span style={{fontSize:11,fontWeight:800,whiteSpace:'nowrap'}}>🔥 คอมโบ {streak}{mult>1?` · ×${mult.toFixed(1)}`:''}</span>
        </span>
        {boxes.map(b=>(
          <div key={b.label} style={{flex:'1 1 0',minWidth:0,display:'flex',alignItems:'center',justifyContent:'space-between',gap:6,
            borderRadius:8,padding:'1px 8px',background:b.lead?b.bg:'#F5F8FB',border:`1.5px solid ${b.lead?b.color:'#E3EAF1'}`,transition:'all .3s'}}>
            <span style={{fontSize:11,fontWeight:700,color:'#566E86',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>
              {b.lead?'👑 ':''}{b.label}</span>
            <span style={{fontSize:17,fontWeight:800,color:b.color,fontVariantNumeric:'tabular-nums'}}>{fmtScore(b.value)}</span>
          </div>
        ))}
        <span style={{flex:'none',fontSize:11,fontWeight:800,color:'#FFE59A',whiteSpace:'nowrap'}}>{finalSprint?'🏁 ':''}{leadText}</span>
      </div>
      {window.CharKit ? (
        <CharKit.RaceTrack noWait mode="1v1" scene height={laneH} world={world} info={`${myPos} / ${totalChars} ตัว`}
          runners={raceRunners(roomPlayers,{myCfg,myLabel:'คุณ',
            myPos,myKpm:kpm,totalChars,limit:1})
            .map((r,i)=>({...r,color:i===0?'#1D4ED8':'#C2620A'}))}/>
      ) : (
        <div style={{padding:'6px 10px 8px',background:'#fff',display:'flex',flexDirection:'column',gap:5}}>
          {[[myPct,'#347ED0','คุณ'],[rivalPct,'#E79035',rivalName]].map(([pct,color,name])=>(
            <div key={name} style={{display:'flex',alignItems:'center',gap:8,fontSize:10,fontWeight:700,color:'#667F97'}}>
              <span style={{width:70,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{name}</span>
              <div style={{flex:1,height:8,borderRadius:8,background:'#E9EFF5',overflow:'hidden'}}>
                <div style={{width:`${pct}%`,height:'100%',background:color,transition:'width .35s'}}/></div>
              <span style={{width:32,textAlign:'right'}}>{pct}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function BattleRoyaleHud({ roomCode, roomPlayers, myName, pos, totalChars, zonePos, playerLives, startTime, myCfg, kpm, afkLeft=null, laneH, nowTyping, world }) {
  const elapsed=startTime?Math.max(0,(Date.now()-startTime)/1000):0;
  const untilZone=Math.max(0,ZONE_GRACE-Math.floor(elapsed));
  const outsideBy=Math.max(0,zonePos-pos-ZONE_GAP);
  const outside=zonePos>0&&outsideBy>0;
  const progress=totalChars?Math.max(0,Math.min(100,Math.round(pos/totalChars*100))):0;
  // Draw the storm where damage really starts (ZONE_GAP chars behind the zone edge)
  const dangerPos=Math.max(0,zonePos-ZONE_GAP);
  const edge=totalChars?Math.max(0,Math.min(100,Math.round(dangerPos/totalChars*100))):0;
  // Red flash on the lane whenever a life is lost (storm, AFK or a wrong key)
  const prevLives=useRef(playerLives);
  const [hitAt,setHitAt]=useState(0);
  useEffect(()=>{
    if (playerLives<prevLives.current) setHitAt(Date.now());
    prevLives.current=playerLives;
  },[playerLives]);
  const drainIn=ZONE_TICK_SECS-Math.floor(elapsed%ZONE_TICK_SECS);
  const players=Object.entries(roomPlayers||{}).filter(([,p])=>!p.isSpectator);
  const alive=players.filter(([,p])=>isAliveState(playerState(p,'royale',Date.now()))&&(p.lives||0)>0).length;
  const hearts=playerLives>6?`❤️×${playerLives}`:Array.from({length:Math.max(0,playerLives)},()=>"❤️").join(' ');
  const zone=outside
    ? {icon:'🌪️',text:`ตามหลังขอบวง ${outsideBy} ตัว · ❤️ ลดใน ${drainIn}s`,bg:'#FFF4E7',fg:'#A85411'}
    : zonePos===0
    ? {icon:'⏳',text:`วงเริ่มเคลื่อนใน ${untilZone} วินาที`,bg:'#EFF7FF',fg:'#2B659A'}
    : {icon:'🛡️',text:'อยู่ใน Safezone',bg:'#EFF9F2',fg:'#277449'};
  return (
    <div style={{fontFamily:"'Noto Sans Thai Looped','Sarabun','Noto Sans Thai',sans-serif",border:'1px solid #DCE8F3',borderRadius:12,overflow:'hidden',
      flex:'0 1 auto',minHeight:0,position:'relative'}}>
      <div style={{height:BAR_H,padding:'0 8px 0 0',display:'flex',alignItems:'center',gap:8,background:'linear-gradient(100deg,#1C477F,#2A73C7)',color:'#fff'}}>
        {nowTyping&&<NextKeyBox>{nowTyping}</NextKeyBox>}
        <span style={{display:'flex',flexDirection:'column',lineHeight:1.25,flex:'none',paddingLeft:nowTyping?0:8}}>
          <span style={{fontSize:10,fontWeight:800,letterSpacing:.5,whiteSpace:'nowrap'}}>🏆 BR · {roomCode}</span>
          <span style={{fontSize:12,fontWeight:800,whiteSpace:'nowrap'}}>{hearts||'0 ชีวิต'}</span>
        </span>
        <span style={{flex:1,minWidth:0,display:'flex',alignItems:'center',gap:5,background:zone.bg,color:zone.fg,
          borderRadius:7,padding:'2px 8px',fontSize:11,fontWeight:800,whiteSpace:'nowrap',overflow:'hidden'}}>
          <span>{zone.icon}</span><span style={{overflow:'hidden',textOverflow:'ellipsis'}}>{zone.text}</span>
        </span>
        <span style={{fontSize:11,fontWeight:700,whiteSpace:'nowrap'}}>👤 {alive} รอด</span>
      </div>
      {/* AFK warning floats over the lane so it never pushes the text box down */}
      {afkLeft!=null&&playerLives>0&&(
        <div style={{position:'absolute',top:BAR_H+4,left:8,right:8,zIndex:3,padding:'4px 10px',borderRadius:8,
          background:afkLeft<=3?'#FEE2E2':'#FFF4E7',color:afkLeft<=3?'#B91C1C':'#A85411',
          fontSize:12,fontWeight:800,display:'flex',alignItems:'center',gap:6,border:'1px solid #F5D9BD',boxShadow:'0 3px 0 rgba(0,0,0,.15)'}}>
          <span>⌨️</span><span>ไม่ได้พิมพ์! พิมพ์ต่อภายใน {afkLeft} วินาที ไม่งั้นเสีย ❤️</span>
        </div>
      )}
      {window.CharKit ? (
        <CharKit.RaceTrack noWait mode="royale" scene height={laneH} world={world} zonePct={totalChars?dangerPos/totalChars:0} hitAt={hitAt}
          info={`คุณ ${progress}% · ขอบวง ${edge}% · ${pos} / ${totalChars} ตัว`}
          runners={brTrackRunners(roomPlayers,{myCfg,myPos:pos,myKpm:kpm,totalChars,myOut:playerLives<=0,
            showLeader:elapsed>=ZONE_GRACE})}/>
      ) : (
        <div style={{padding:'10px 16px 8px',background:'#fff'}}>
          <div style={{height:12,position:'relative',borderRadius:20,background:'#E8EEF4'}}>
            <div style={{position:'absolute',left:0,top:0,bottom:0,width:`${edge}%`,background:'#C4B5FD',borderRadius:'20px 0 0 20px',transition:'width .3s'}}/>
            <div style={{position:'absolute',left:`${progress}%`,top:-7,transform:'translateX(-50%)',fontSize:17,lineHeight:'20px',transition:'left .3s'}}>{playerLives>0?'🧑‍🚀':'💀'}</div>
            <span style={{position:'absolute',right:-7,top:-5,fontSize:14}}>🏁</span>
          </div>
          <div style={{textAlign:'right',fontSize:10,color:'#64748B',marginTop:4}}>คุณ {progress}% · ขอบวง {edge}% · {pos} / {totalChars} ตัว</div>
        </div>
      )}
    </div>
  );
}

// DEAD SCREEN — shown to eliminated BR players
export function DeadScreen({ standings, onLeave, onSpectate }) {
  const tf = "'Noto Sans Thai Looped','Sarabun','Noto Sans Thai',sans-serif";
  const sorted = brOrder(standings||{});
  return (
    <div style={{position:'absolute',inset:0,background:'rgba(10,30,40,.78)',
      display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',
      zIndex:100,padding:16,fontFamily:tf}}>
      <div className="px-panel" style={{width:'100%',maxWidth:420,padding:'4px 8px 8px',color:'#3B2416',
        display:'flex',flexDirection:'column',alignItems:'center'}}>
      <span className="sp sp-xmark" style={{marginBottom:6}}/>
      <div style={{fontSize:24,fontWeight:700,marginBottom:2}}>คุณถูกคัดออก</div>
      <div style={{fontSize:14,fontWeight:600,color:'#6A4A30',marginBottom:14}}>ดูการแข่งขันต่อได้จนจบ</div>
      <div style={{width:'100%',maxWidth:340}}>
        {sorted.slice(0,8).map(([uid,p],i)=>(
          <div key={uid} style={{display:'flex',alignItems:'center',gap:10,
            padding:'6px 12px',marginBottom:6,border:'3px solid #3B2416',
            background:isAliveState(playerState(p,'royale',Date.now()))&&(p.lives??0)>0?'#DDF0C8':'#F8EED2'}}>
            <div style={{fontFamily:"'Press Start 2P', monospace",fontSize:12,fontWeight:400,color:'#6A4A30',width:22}}>{i+1}</div>
            <div style={{fontSize:15,fontWeight:700,color:'#3B2416',flex:1}}>{p.name||'ผู้เล่น'}</div>
            <div style={{fontSize:14,fontWeight:700,color:(p.lives??0)>0?'#2E7D32':'#8C6E4E'}}>
              {p.status==='done'?'🏁':p.status==='left'||p.status==='disconnected'?'🚪':(p.lives??0)>0?`${p.wpm||0} WPM`:'💀'}</div>
          </div>
        ))}
      </div>
      <div style={{display:'flex',gap:10,marginTop:16}}>
        {onSpectate&&(
          <button onClick={onSpectate} className="px-btn"
            style={{minHeight:50,padding:'0 6px',fontSize:15,fontFamily:tf}}>
            👀 ดูการแข่งขันต่อ
          </button>
        )}
        <button onClick={onLeave} className="px-btn"
          style={{minHeight:50,padding:'0 6px',fontSize:15,fontFamily:tf}}>
          ออกจากห้อง
        </button>
      </div>
      </div>
    </div>
  );
}
