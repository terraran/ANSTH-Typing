import { EDITION, backend } from '../edition';
import { resolveKey, thaiOfTyped } from '../engine/keymap';
import { INK, PX_FONT, PxButton, PxIconButton, PxPanel, Runners, Scene, Sprite, TH_FONT } from '../ui/pixel';
import { auth, parseJwt } from '../auth';
import { GOOGLE_CLIENT_ID } from '../config';
import { SoundButton } from '../ui/SoundButton';
import { useLite } from '../ui/lite';
import { CardConfirm, CodeBox, checkCode } from './CodeEntry';
import { IdLoginPanel } from './IdLogin';
import { XMAS, XMAS_DIR } from '../data/season';
import { APP_VERSION } from '../data/patchNotes';

const { useEffect, useRef, useState } = React;

// CLASS PICKER — auto-lookup by email, fallback to manual entry

// Quiet text links — bottom corner, low contrast, so students are not drawn to them:
// "สำหรับครู ›" (editions with a teacher page) and the privacy policy (editions that have one).
function FooterLinks() {
  const a = { color: 'rgba(255,255,255,.75)', textDecoration: 'none' };
  return (
    <div style={{ position: 'fixed', right: 12, bottom: 8, zIndex: 2, fontSize: 12, fontWeight: 600, fontFamily: TH_FONT,
      textShadow: '1px 1px 0 rgba(0,0,0,.35)', display: 'flex', gap: 14 }}>
      {EDITION.privacy && <a href={EDITION.privacy} target="_blank" rel="noopener" style={a}>นโยบายความเป็นส่วนตัว</a>}
      {EDITION.teacherLink && <a href="teacher2.html" style={a}>สำหรับครู ›</a>}
      <span style={{ ...a, color: 'rgba(255,255,255,.6)' }}>{APP_VERSION}</span>
    </div>
  );
}

export function ClassPickerScreen({ googleUser, onSelect, onBack }) {
  const [status, setStatus] = useState('looking'); // looking|found|notfound|error
  const [result, setResult] = useState(null); // {classCode, studentName}
  const [errMsg, setErrMsg] = useState('');
  const [attempt, setAttempt] = useState(0);
  // Look up the signed-in Google account in Roster (re-runs on "ลองอีกครั้ง").
  useEffect(() => {
    let cancelled=false;
    setStatus('looking'); setErrMsg('');
    (async () => {
      try {
        const data = await backend.lookup();
        if (cancelled) return;
        setResult(data);
        setStatus('found');
        onSelect(data.classCode, data.studentName, data.character, data.tipsSeen);
      } catch (err) {
        if (cancelled) return;
        console.warn('lookupByEmail failed:',err?.message);
        setErrMsg(backend.describeError(err));
        setStatus(err?.message==='Email not found in roster'?'notfound':'error');
      }
    })();
    return () => { cancelled=true; };
  }, [attempt]);

  // Full-screen, same scene as the title: a parchment panel with the account and what is happening.
  const look = window.CharKit ? (CharKit.loadLocal(googleUser?.email) || CharKit.fromName(googleUser?.name || 'ผู้เล่น')) : null;
  return (
    <div style={{ position:'fixed', inset:0, overflowY:'auto', fontFamily:TH_FONT, color:INK }}>
      <div style={{ position:'fixed', inset:0 }}><Scene plain dim={0.35}/></div>
      <FooterLinks/>
      <div style={{ position:'relative', minHeight:'100%', boxSizing:'border-box', display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
        <PxPanel title={EDITION.text.pickerTitle} style={{ width:'100%', maxWidth:480 }}
          bodyStyle={{ padding:'8px 14px 14px', display:'flex', flexDirection:'column', gap:14 }}>
          {/* Account */}
          <div style={{ display:'flex', alignItems:'center', gap:12, background:'#F8EED2', border:'3px solid '+INK, padding:'8px 12px' }}>
            {googleUser.picture && <img src={googleUser.picture} alt="" referrerPolicy="no-referrer"
              style={{ width:44, height:44, border:'3px solid '+INK, flexShrink:0 }}/>}
            <div style={{ minWidth:0 }}>
              <div style={{ fontSize:16, fontWeight:700 }}>{googleUser.name}</div>
              <div style={{ fontSize:13, color:'#6A4A30', overflow:'hidden', textOverflow:'ellipsis' }}>{googleUser.email}</div>
            </div>
          </div>

          {status==='looking' && (
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:6, padding:'6px 0' }}>
              {look && <CharKit.CharCanvas config={look} anim="run" scale={2}/>}
              <div style={{ fontSize:17, fontWeight:700 }} className="px-blink">{EDITION.text.pickerLooking}</div>
            </div>
          )}

          {status==='found' && result && (
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:6, padding:'6px 0', textAlign:'center' }}>
              {look && <CharKit.CharCanvas config={CharKit.sanitize(result.character) || look} anim="cheer" scale={2}/>}
              <div style={{ display:'flex', alignItems:'center', gap:8, fontSize:20, fontWeight:700, color:'#2E7D32' }}>
                <Sprite name="i_check"/> เจอห้องเรียนแล้ว!</div>
              <div style={{ fontSize:16, fontWeight:600 }}>
                ห้อง <span style={{ fontFamily:PX_FONT, fontWeight:400 }}>{result.classCode}</span> · {result.studentName}</div>
              <div style={{ fontSize:14, color:'#6A4A30' }}>กำลังพาเข้าสู่หน้าหลัก...</div>
            </div>
          )}

          {(status==='notfound'||status==='error') && (
            <>
              <div role="alert" style={{ display:'flex', gap:10, alignItems:'flex-start', background:'#FFE9A8', border:'3px solid '+INK,
                padding:'10px 12px', fontSize:15, fontWeight:600, lineHeight:1.6 }}>
                <Sprite name="i_help" style={{ flexShrink:0 }}/>
                <div>
                  {errMsg}
                  {status==='notfound' && <div style={{ marginTop:4, fontSize:14 }}>
                    {EDITION.text.pickerNotFound}</div>}
                </div>
              </div>
              <PxButton onClick={()=>setAttempt(n=>n+1)}>↻ ลองอีกครั้ง</PxButton>
            </>
          )}

          <PxButton onClick={onBack} style={{ fontSize:15, minHeight:46 }}>← เปลี่ยนบัญชี</PxButton>
        </PxPanel>
      </div>
    </div>
  );
}

// TITLE + GOOGLE SIGN-IN SCREEN
// Stage 1 (title): pixel scene, logo, "type เริ่ม to start", classmates' characters running.
// Stage 2 (signin): parchment panel with the Google button and "try without saving".

const START_WORD = [...'เริ่ม'];
// Shown as whole syllables (a vowel mark never sits alone); a part turns green once all its letters are typed.
const START_PARTS = [['เ', 1], ['ริ่', 4], ['ม', 5]];
// Game logo (คีย์บอร์ดเควส · KEYBOARD QUEST), transparent PNG, 1885×593 → aspect ≈ 3.18
// Snow festival: the Christmas logo (snow, Santa hat, snowman — 1400×560 → 2.5)
const LOGO = XMAS ? XMAS_DIR + 'logo.webp' : 'assets/ui/logo.png';
const LOGO_RATIO = XMAS ? 2.5 : 3.18;

// Public edition: students sign in with the code on their teacher's card (backend/public.js).
const CODES = !!backend.lookupCode;

// School edition: students without their Google password type their student ID instead (screens/IdLogin.jsx).
const IDS = !!backend.idLogin && backend.enabled;

export function GoogleSignInScreen({ onSignIn, onSolo, onCode, onIdLogin, initialCode = '' }) {
  const { lite } = useLite();
  const [stage, setStage] = useState(initialCode ? 'checking' : 'title');   // title | signin | checking | confirm | id
  const [code, setCode] = useState(initialCode);
  const [codeErr, setCodeErr] = useState('');
  const [who, setWho] = useState(null);         // the card being confirmed
  const [typed, setTyped] = useState(0);         // letters of เริ่ม typed so far
  const [shake, setShake] = useState(0);
  const [runners, setRunners] = useState(() => {
    // This computer's last signed-in character runs out first.
    const mine = window.CharKit ? CharKit.loadLocal('last') : null;
    return mine ? [mine] : [];
  });
  const typedRef = useRef(0);

  // Classmates' characters (looks only — no names) for the runners.
  useEffect(() => {
    let off = false;
    backend.titleRunners().then(list => {
      if (off || !list.length) return;
      setRunners(prev => [...prev, ...list]);
    });
    return () => { off = true; };
  }, []);

  // Type เริ่ม. Keys arrive two ways and both are handled:
  //  • keydown with a physical key code (normal keyboards, Thai or English layout on);
  //  • text typed into a hidden, focused input (input methods / virtual keyboards that send no usable keydown).
  // The vowel ิ and tone mark ่ may come in either order.
  const inputRef = useRef(null);
  const lastKeyAt = useRef(0);
  const swapRef = useRef(null);
  const feed = (ch) => {
    const i = typedRef.current;
    if (i >= START_WORD.length || !ch) return;
    let ok = ch === START_WORD[i];
    if (!ok && (i === 2 || i === 3)) {        // ิ / ่ in either order
      const pair = [START_WORD[2], START_WORD[3]];
      ok = pair.includes(ch) && ch !== swapRef.current;
    }
    if (ok) {
      if (i === 2) swapRef.current = ch;
      typedRef.current = i + 1;
      setTyped(i + 1);
      if (i + 1 >= START_WORD.length) setTimeout(() => setStage('signin'), 350);
    } else setShake(n => n + 1);
  };
  useEffect(() => {
    if (stage !== 'title') return;
    const focus = () => { inputRef.current?.focus({ preventScroll: true }); };
    focus();
    const onKey = (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Tab') return;   // let buttons work
      const r = resolveKey(e);
      if (!r || !r.char) return;                // e.g. key = "Process": wait for the input event
      e.preventDefault();
      lastKeyAt.current = performance.now();
      feed(r.char);
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('focus', focus);
    return () => { window.removeEventListener('keydown', onKey, true); window.removeEventListener('focus', focus); };
  }, [stage]);
  const onHiddenInput = (e) => {
    const text = e.target.value; e.target.value = '';
    if (performance.now() - lastKeyAt.current < 120) return;     // already counted by keydown
    for (const c of [...text]) feed(thaiOfTyped(c));
  };

  // Google's own button, drawn into the sign-in panel.
  useEffect(() => {
    if (stage !== 'signin') return;
    let attempts = 0, stop = false;
    const init = () => {
      if (stop) return;
      if (typeof google === 'undefined' || !google.accounts) {
        if (attempts++ < 30) setTimeout(init, 200);
        return;
      }
      if (!auth.gisInit) {
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            const profile = parseJwt(response.credential);
            if (profile) onSignIn(profile, response.credential);
          },
          auto_select: false,
          ux_mode: 'popup',
          // Prefer the browser-mediated Sign in with Google button flow. This
          // avoids relying on cross-window postMessage from a popup where the
          // hosting platform does not let us configure COOP response headers.
          use_fedcm_for_button: true,
        });
        auth.gisInit = true;
      }
      const btn = document.getElementById('google-signin-btn');
      if (btn) {
        google.accounts.id.renderButton(btn, {
          theme: 'outline', size: 'large', width: 300, text: 'signin_with', locale: 'th', shape: 'rectangular',
        });
      }
    };
    init();
    return () => { stop = true; };
  }, [stage]);

  // Code from the card's QR: look it up straight away, then ask "is this your card?"
  useEffect(() => { if (initialCode) tryCode(initialCode); }, []);
  async function tryCode(c) {
    setStage('checking'); setCodeErr('');
    const r = await checkCode(c);
    if (r.who) { setWho(r.who); setStage('confirm'); }
    else { setCodeErr(r.error); setStage('signin'); }
  }
  const notMine = () => { backend.signOut(); setWho(null); setCode(''); setStage('signin'); };

  const goSignIn = () => { typedRef.current = START_WORD.length; setTyped(START_WORD.length); setStage('signin'); };
  const back = () => { typedRef.current = 0; swapRef.current = null; setTyped(0); setStage('title'); };
  const outline = { color: '#FFFFFF', textShadow: '3px 3px 0 #1E3A4C, -2px 0 0 #1E3A4C, 2px 0 0 #1E3A4C, 0 -2px 0 #1E3A4C, 0 2px 0 #1E3A4C' };
  const small = stage !== 'title';

  return (
    <div style={{ position: 'fixed', inset: 0, overflowY: 'auto', overflowX: 'hidden', fontFamily: TH_FONT, color: INK }}
      onMouseDown={e => { if (stage === 'title' && !e.target.closest('button,a')) setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 0); }}>
      {/* Scene and runners stay put while the content scrolls (short screens only) */}
      <FooterLinks/>
      {/* Sound settings (same 🔊 panel as in the game) — top-right corner; clicking it also starts the music */}
      <div style={{ position: 'fixed', top: 'clamp(8px, 1.6vh, 16px)', right: 'clamp(8px, 1.2vw, 20px)', zIndex: 3 }}>
        <SoundButton/>
      </div>
      <div style={{ position: 'fixed', inset: 0 }}>
        <Scene plain dim={small ? 0.35 : 0}>
          <Runners queue={runners} max={lite ? 1 : 3} bottom={'max(16px, 3vh)'}/>
        </Scene>
      </div>
      {stage === 'title' && (
        <input ref={inputRef} onInput={onHiddenInput} aria-label="พิมพ์คำว่า เริ่ม" autoComplete="off" autoCapitalize="off" spellCheck={false}
          style={{ position: 'fixed', left: 0, top: 0, width: 1, height: 1, opacity: 0, border: 0, padding: 0 }}/>
      )}
      <div style={{ position: 'relative', minHeight: '100%', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'flex-start',
        padding: small ? `clamp(16px, 4vh, 40px) 16px ${stage === 'id' ? 'clamp(12px, 2vh, 40px)' : '40px'}` : 'clamp(8px, 3vh, 40px) 16px clamp(80px, 16vh, 190px)',
        gap: small ? 'clamp(12px, 3vh, 26px)' : 'clamp(4px, 1.6vh, 24px)' }}>
        {/* Logo — big like a game title screen: up to ~half the screen height (smaller on the sign-in step) */}
        <h1 style={{ margin: 0, lineHeight: 0 }}>
          <img src={LOGO} alt="คีย์บอร์ดเควส · Keyboard Quest" draggable={false}
            style={{ display: 'block', height: 'auto', userSelect: 'none',
              width: small ? `min(72vw, calc(${CODES || IDS ? 22 : 30}vh * ${LOGO_RATIO}))` : `min(88vw, calc(46vh * ${LOGO_RATIO}))`,
              filter: 'drop-shadow(0 8px 0 rgba(30,58,76,.35))' }}/>
        </h1>

        {stage === 'title' ? (
          <>
            {/* พิมพ์คำว่า / [เริ่ม] / เพื่อออกเดินทาง — stacked and centred under the logo */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'clamp(2px, 0.9vh, 10px)' }}>
              <div className="px-blink" style={{ fontSize: 'clamp(20px, 3.4vh, 30px)', fontWeight: 700, ...outline }}>พิมพ์คำว่า</div>
              <button key={shake} className={'px-panel' + (shake ? ' px-shake' : '')} onClick={goSignIn} tabIndex={-1}
                aria-label="พิมพ์คำว่า เริ่ม หรือแตะเพื่อเริ่ม"
                style={{ padding: '0 20px', fontFamily: TH_FONT, fontSize: 'clamp(32px, 5.6vh, 54px)', fontWeight: 700, lineHeight: 1.35,
                  letterSpacing: 2, cursor: 'pointer', color: INK }}>
                {START_PARTS.map(([t, n]) => <span key={n} style={{ color: typed >= n ? '#2E7D32' : INK }}>{t}</span>)}
              </button>
              <div style={{ display: 'flex', gap: 6 }} aria-hidden="true">
                {START_WORD.map((_, i) => <span key={i} style={{ width: 12, height: 12, border: '3px solid ' + INK,
                  background: i < typed ? '#4CAF50' : '#F5E6BE' }}/>)}
              </div>
              <div className="px-blink" style={{ fontSize: 'clamp(20px, 3.4vh, 30px)', fontWeight: 700, ...outline }}>เพื่อออกเดินทาง</div>
              <div style={{ fontSize: 14, fontWeight: 600, ...outline, textShadow: '2px 2px 0 #1E3A4C' }}>(หรือแตะที่คำ)</div>
            </div>
            {/* Try without signing in — small, bottom-left corner (the teacher link sits bottom-right) */}
            <div style={{ position: 'fixed', left: 'clamp(10px, 1.5vw, 24px)', bottom: 'clamp(10px, 2vh, 24px)', zIndex: 2,
              display: 'flex', alignItems: 'center', gap: 8 }}>
              <PxIconButton icon="i_play" label="ทดลองเล่น" onClick={onSolo} zoom/>
              <span style={{ fontSize: 'clamp(15px, 2.2vh, 20px)', fontWeight: 700, ...outline }}>ทดลองเล่น</span>
            </div>
          </>
        ) : stage === 'checking' ? (
          <PxPanel title="กำลังตรวจรหัส…" style={{ width: '100%', maxWidth: 460 }} bodyStyle={{ padding: 20, textAlign: 'center', fontWeight: 700 }}>
            <span className="spin">⏳</span> รอสักครู่
          </PxPanel>
        ) : stage === 'id' ? (
          <IdLoginPanel onDone={onIdLogin} onBack={() => setStage('signin')}/>
        ) : stage === 'confirm' ? (
          <PxPanel title="นี่คือการ์ดของคุณใช่ไหม?" style={{ width: '100%', maxWidth: 500 }} bodyStyle={{ padding: '10px 16px 14px' }}>
            <CardConfirm who={who} onYes={() => onCode(who)} onNo={notMine}/>
          </PxPanel>
        ) : CODES ? (
          <PxPanel title="เข้าด้วยรหัสห้องเรียน" style={{ width: '100%', maxWidth: 500 }}
            bodyStyle={{ padding: '10px 16px 14px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'clamp(8px, 1.6vh, 12px)', textAlign: 'center' }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#5A3A22' }}>พิมพ์รหัส 8 ตัวจากการ์ดที่ครูให้</div>
            <CodeBox value={code} onChange={v => { setCode(v); setCodeErr(''); }} onEnter={() => code.length === 8 && tryCode(code)} error={!!codeErr}/>
            {codeErr ? <div style={{ color: '#C62828', fontWeight: 700, fontSize: 15 }}>{codeErr}</div>
              : <div style={{ fontSize: 13, color: '#6A4A30' }}>ตัวเล็กตัวใหญ่ได้หมด · ไม่ต้องพิมพ์ขีด · ในรหัสไม่มีตัว O I S B Z U และเลข 0 1 5</div>}
            <PxButton style={{ width: '100%' }} disabled={code.length < 8} onClick={() => tryCode(code)}>เข้าเล่น ▶</PxButton>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', fontSize: 13, color: '#8C6E4E', fontWeight: 700 }}>
              <span style={{ flex: 1, height: 3, background: '#C9A66B' }}/>หรือเล่นเองด้วยบัญชี Google<span style={{ flex: 1, height: 3, background: '#C9A66B' }}/></div>
            <div style={{ background: '#FFFFFF', border: '3px solid ' + INK, padding: 4, minHeight: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
              <div id="google-signin-btn"></div>
            </div>
            <div style={{ display: 'flex', gap: 12, width: '100%' }}>
              <PxButton color="blue" style={{ flex: 1, fontSize: 15 }} onClick={onSolo}>ทดลองเล่น (ไม่บันทึก)</PxButton>
              <PxButton style={{ flex: .6, fontSize: 15 }} onClick={back}>← กลับ</PxButton>
            </div>
          </PxPanel>
        ) : (
          <PxPanel title={EDITION.text.pickerTitle} style={{ width: '100%', maxWidth: 460 }}
            bodyStyle={{ padding: '10px 16px 14px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center' }}>
            <div style={{ fontSize: 16, lineHeight: 1.6, fontWeight: 600, color: '#5A3A22' }}>
              ดาว ด่านที่ผ่าน และตัวละครของคุณจะถูกเก็บไว้ เล่นต่อเครื่องไหนก็ได้</div>
            <div style={{ background: '#FFFFFF', border: '3px solid ' + INK, padding: 6, minHeight: 56, display: 'flex',
              alignItems: 'center', justifyContent: 'center', width: '100%' }}>
              <div id="google-signin-btn"></div>
            </div>
            {IDS && <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', fontSize: 13, color: '#8C6E4E', fontWeight: 700 }}>
                <span style={{ flex: 1, height: 3, background: '#C9A66B' }}/>ยังจำรหัส Google ไม่ได้?<span style={{ flex: 1, height: 3, background: '#C9A66B' }}/></div>
              <PxButton color="gold" style={{ width: '100%', fontSize: 18 }} onClick={() => setStage('id')}>🔢 เข้าด้วยเลขประจำตัว</PxButton>
            </>}
            <div style={{ display: 'flex', gap: 12, width: '100%' }}>
              <PxButton style={{ flex: 1, fontSize: 16 }} onClick={onSolo}>ทดลองเล่น</PxButton>
              <PxButton style={{ flex: 1, fontSize: 16 }} onClick={back}>← กลับ</PxButton>
            </div>
            <div style={{ fontSize: 12, color: '#6A4A30' }}>ทดลองเล่น = ฝึกได้ทุกอย่าง แต่ไม่บันทึกดาวและคะแนน</div>
          </PxPanel>
        )}
      </div>
    </div>
  );
}
