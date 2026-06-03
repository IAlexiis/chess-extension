/**
 * ChessMaster AI — Web Worker
 * Tout le calcul Minimax se fait ici, hors du thread principal
 */

const P = { E:0, WP:1,WN:2,WB:3,WR:4,WQ:5,WK:6, BP:7,BN:8,BB:9,BR:10,BQ:11,BK:12 };
const PN = ['','P','N','B','R','Q','K','p','n','b','r','q','k'];
const PV = [0,100,320,330,500,900,20000,0,-100,-320,-330,-500,-900,-20000];

// Piece-square tables (blanc, du point de vue blanc)
const T_P=[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0];
const T_N=[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50];
const T_B=[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20];
const T_R=[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0];
const T_Q=[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20];
const T_KM=[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20];
const T_KE=[-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50];

const TABLES = [null,T_P,T_N,T_B,T_R,T_Q,T_KM,null,T_P,T_N,T_B,T_R,T_Q,T_KM];

function pst(p, r, c, eg) {
  const w = p <= P.WK;
  const ri = w ? r : 7-r;
  const t = (p === P.WK || p === P.BK) ? (eg ? T_KE : T_KM) : TABLES[p];
  if (!t) return 0;
  const v = t[ri*8+c];
  return w ? v : -v;
}

// ── Génération de coups ──────────────────────────────────────

function parseFEN(fen) {
  const parts = fen.split(' ');
  const fm = {'P':P.WP,'N':P.WN,'B':P.WB,'R':P.WR,'Q':P.WQ,'K':P.WK,'p':P.BP,'n':P.BN,'b':P.BB,'r':P.BR,'q':P.BQ,'k':P.BK};
  const board = [];
  for (const row of parts[0].split('/')) {
    const r = [];
    for (const ch of row) { if(ch>='1'&&ch<='8') for(let i=0;i<+ch;i++) r.push(0); else r.push(fm[ch]||0); }
    board.push(r);
  }
  return { board, turn: parts[1]==='w'?'white':'black', castling: parts[2]||'-', ep: parts[3]||'-' };
}

function toSq(r,c) { return String.fromCharCode(97+c)+(8-r); }
function fromSq(s) { return {r:8-+s[1], c:s.charCodeAt(0)-97}; }

function attacked(board, row, col, byW) {
  const pd = byW?1:-1;
  for(const dc of[-1,1]){const nr=row+pd,nc=col+dc; if(nr>=0&&nr<8&&nc>=0&&nc<8){const p=board[nr][nc]; if(byW&&p===P.WP)return true; if(!byW&&p===P.BP)return true;}}
  for(const[dr,dc]of[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]){const nr=row+dr,nc=col+dc; if(nr>=0&&nr<8&&nc>=0&&nc<8){const p=board[nr][nc]; if(byW&&p===P.WN)return true; if(!byW&&p===P.BN)return true;}}
  for(const[dr,dc]of[[-1,-1],[-1,1],[1,-1],[1,1]]){let nr=row+dr,nc=col+dc; while(nr>=0&&nr<8&&nc>=0&&nc<8){const p=board[nr][nc]; if(p){if(byW&&(p===P.WB||p===P.WQ))return true; if(!byW&&(p===P.BB||p===P.BQ))return true; break;} nr+=dr;nc+=dc;}}
  for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){let nr=row+dr,nc=col+dc; while(nr>=0&&nr<8&&nc>=0&&nc<8){const p=board[nr][nc]; if(p){if(byW&&(p===P.WR||p===P.WQ))return true; if(!byW&&(p===P.BR||p===P.BQ))return true; break;} nr+=dr;nc+=dc;}}
  for(const[dr,dc]of[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]){const nr=row+dr,nc=col+dc; if(nr>=0&&nr<8&&nc>=0&&nc<8){const p=board[nr][nc]; if(byW&&p===P.WK)return true; if(!byW&&p===P.BK)return true;}}
  return false;
}

function kingPos(board, w) {
  const k = w?P.WK:P.BK;
  for(let r=0;r<8;r++) for(let c=0;c<8;c++) if(board[r][c]===k) return [r,c];
  return null;
}

function applyMove(st, m) {
  const nb = st.board.map(r=>[...r]);
  const [fr,fc]=m.from,[tr,tc]=m.to, p=nb[fr][fc], w=p<=P.WK;
  if(m.ep) nb[w?tr+1:tr-1][tc]=0;
  if(m.castle){
    if(m.castle==='K'){nb[7][5]=P.WR;nb[7][7]=0;}
    if(m.castle==='Q'){nb[7][3]=P.WR;nb[7][0]=0;}
    if(m.castle==='k'){nb[0][5]=P.BR;nb[0][7]=0;}
    if(m.castle==='q'){nb[0][3]=P.BR;nb[0][0]=0;}
  }
  nb[tr][tc]=m.promo||p; nb[fr][fc]=0;
  let ep='-';
  if((p===P.WP&&fr===6&&tr===4)||(p===P.BP&&fr===1&&tr===3)) ep=toSq(fr===6?5:2,fc);
  let cas=st.castling;
  if(p===P.WK)cas=cas.replace('K','').replace('Q','');
  if(p===P.BK)cas=cas.replace('k','').replace('q','');
  if(fr===7&&fc===7)cas=cas.replace('K','');
  if(fr===7&&fc===0)cas=cas.replace('Q','');
  if(fr===0&&fc===7)cas=cas.replace('k','');
  if(fr===0&&fc===0)cas=cas.replace('q','');
  return {board:nb, turn:st.turn==='white'?'black':'white', castling:cas||'-', ep};
}

function genRaw(st, w) {
  const mv=[], b=st.board;
  const add=(fr,fc,tr,tc,promo=null)=>{
    if(tr<0||tr>7||tc<0||tc>7)return false;
    const t=b[tr][tc]; if(t&&(t<=P.WK)===w)return false;
    mv.push({from:[fr,fc],to:[tr,tc],promo}); return !!t;
  };
  const slide=(r,c,dr,dc)=>{let nr=r+dr,nc=c+dc; while(nr>=0&&nr<8&&nc>=0&&nc<8){const hit=add(r,c,nr,nc); if(hit||b[nr][nc])break; nr+=dr;nc+=dc;}};

  for(let r=0;r<8;r++) for(let c=0;c<8;c++) {
    const p=b[r][c]; if(!p||(p<=P.WK)!==w) continue;
    if(p===P.WP){
      if(r>0&&!b[r-1][c]){if(r===1){[P.WQ,P.WR,P.WB,P.WN].forEach(pp=>mv.push({from:[r,c],to:[r-1,c],promo:pp}))}else mv.push({from:[r,c],to:[r-1,c],promo:null});}
      if(r===6&&!b[5][c]&&!b[4][c])mv.push({from:[r,c],to:[4,c],promo:null});
      for(const dc of[-1,1])if(c+dc>=0&&c+dc<8&&r>0){const t=b[r-1][c+dc];if(t&&t>P.WK){if(r===1){[P.WQ,P.WR,P.WB,P.WN].forEach(pp=>mv.push({from:[r,c],to:[r-1,c+dc],promo:pp}))}else mv.push({from:[r,c],to:[r-1,c+dc],promo:null});}if(st.ep!=='-'){const ep=fromSq(st.ep);if(r-1===ep.r&&c+dc===ep.c)mv.push({from:[r,c],to:[r-1,c+dc],promo:null,ep:true});}}
    } else if(p===P.BP){
      if(r<7&&!b[r+1][c]){if(r===6){[P.BQ,P.BR,P.BB,P.BN].forEach(pp=>mv.push({from:[r,c],to:[r+1,c],promo:pp}))}else mv.push({from:[r,c],to:[r+1,c],promo:null});}
      if(r===1&&!b[2][c]&&!b[3][c])mv.push({from:[r,c],to:[3,c],promo:null});
      for(const dc of[-1,1])if(c+dc>=0&&c+dc<8&&r<7){const t=b[r+1][c+dc];if(t&&t<=P.WK&&t>0){if(r===6){[P.BQ,P.BR,P.BB,P.BN].forEach(pp=>mv.push({from:[r,c],to:[r+1,c+dc],promo:pp}))}else mv.push({from:[r,c],to:[r+1,c+dc],promo:null});}if(st.ep!=='-'){const ep=fromSq(st.ep);if(r+1===ep.r&&c+dc===ep.c)mv.push({from:[r,c],to:[r+1,c+dc],promo:null,ep:true});}}
    } else if(p===P.WN||p===P.BN){
      [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr,dc])=>add(r,c,r+dr,c+dc));
    } else if(p===P.WB||p===P.BB){
      [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([dr,dc])=>slide(r,c,dr,dc));
    } else if(p===P.WR||p===P.BR){
      [[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc])=>slide(r,c,dr,dc));
    } else if(p===P.WQ||p===P.BQ){
      [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc])=>slide(r,c,dr,dc));
    } else if(p===P.WK||p===P.BK){
      [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]].forEach(([dr,dc])=>add(r,c,r+dr,c+dc));
      const cas=st.castling;
      if(w&&r===7&&c===4){if(cas.includes('K')&&!b[7][5]&&!b[7][6])mv.push({from:[7,4],to:[7,6],castle:'K'});if(cas.includes('Q')&&!b[7][3]&&!b[7][2]&&!b[7][1])mv.push({from:[7,4],to:[7,2],castle:'Q'});}
      if(!w&&r===0&&c===4){if(cas.includes('k')&&!b[0][5]&&!b[0][6])mv.push({from:[0,4],to:[0,6],castle:'k'});if(cas.includes('q')&&!b[0][3]&&!b[0][2]&&!b[0][1])mv.push({from:[0,4],to:[0,2],castle:'q'});}
    }
  }
  return mv;
}

function leavesInCheck(st, m, w) {
  const ns=applyMove(st,m); const k=kingPos(ns.board,w); return !k||attacked(ns.board,k[0],k[1],!w);
}

function legalMoves(st) {
  const w=st.turn==='white';
  return genRaw(st,w).filter(m=>!leavesInCheck(st,m,w));
}

function inCheck(st) {
  const w=st.turn==='white'; const k=kingPos(st.board,w); return !k||attacked(st.board,k[0],k[1],!w);
}

// ── Évaluation ───────────────────────────────────────────────

function isEndgame(board) {
  let q=0,m=0;
  for(let r=0;r<8;r++) for(let c=0;c<8;c++){const p=board[r][c]; if(p===P.WQ||p===P.BQ)q++; if(p===P.WN||p===P.WB||p===P.BN||p===P.BB)m++;}
  return q===0||(q===2&&m<=1);
}

function evaluate(st) {
  const eg=isEndgame(st.board); let s=0;
  const wp=new Int8Array(8), bp=new Int8Array(8);
  for(let r=0;r<8;r++) for(let c=0;c<8;c++){
    const p=st.board[r][c]; if(!p)continue;
    s+=PV[p]+pst(p,r,c,eg);
    if(p===P.WP)wp[c]++; if(p===P.BP)bp[c]++;
  }
  for(let c=0;c<8;c++){
    if(wp[c]>1)s-=20*(wp[c]-1); if(bp[c]>1)s+=20*(bp[c]-1);
    if(wp[c]>0&&(c===0||wp[c-1]===0)&&(c===7||wp[c+1]===0))s-=15;
    if(bp[c]>0&&(c===0||bp[c-1]===0)&&(c===7||bp[c+1]===0))s+=15;
  }
  return s;
}

// ── Alpha-Beta + Quiescence ───────────────────────────────────

let nodes = 0;

function mvScore(st, m) {
  const t=st.board[m.to[0]][m.to[1]];
  if(t) return Math.abs(PV[t])-Math.abs(PV[st.board[m.from[0]][m.from[1]]])/10+10000;
  if(m.promo) return 9000; if(m.castle) return 300; return 0;
}

function qSearch(st, a, b, isMax) {
  nodes++;
  const sp=evaluate(st);
  if(isMax){if(sp>=b)return b; if(sp>a)a=sp;} else{if(sp<=a)return a; if(sp<b)b=sp;}
  const caps=legalMoves(st).filter(m=>st.board[m.to[0]][m.to[1]]||m.promo);
  caps.sort((x,y)=>mvScore(st,y)-mvScore(st,x));
  for(const m of caps){
    const s=qSearch(applyMove(st,m),a,b,!isMax);
    if(isMax){if(s>a)a=s; if(a>=b)return b;} else{if(s<b)b=s; if(b<=a)return a;}
  }
  return isMax?a:b;
}

function ab(st, depth, a, b, isMax) {
  nodes++;
  if(depth===0) return qSearch(st,a,b,isMax);
  const mvs=legalMoves(st);
  if(!mvs.length) return inCheck(st)?(isMax?-99999+(10-depth):99999-(10-depth)):0;
  mvs.sort((x,y)=>mvScore(st,y)-mvScore(st,x));
  if(isMax){
    let best=-Infinity;
    for(const m of mvs){const s=ab(applyMove(st,m),depth-1,a,b,false); if(s>best)best=s; if(s>a)a=s; if(a>=b)break;}
    return best;
  } else {
    let best=Infinity;
    for(const m of mvs){const s=ab(applyMove(st,m),depth-1,a,b,true); if(s<best)best=s; if(s<b)b=s; if(b<=a)break;}
    return best;
  }
}

// ── SAN + annotation ─────────────────────────────────────────

function toSAN(st, m) {
  const [fr,fc]=m.from,[tr,tc]=m.to,p=st.board[fr][fc],t=st.board[tr][tc];
  const f='abcdefgh',sq=f[tc]+(8-tr);
  if(m.castle==='K'||m.castle==='k') return 'O-O';
  if(m.castle==='Q'||m.castle==='q') return 'O-O-O';
  if(p===P.WP||p===P.BP){ if(t||m.ep) return f[fc]+'×'+sq+(m.promo?'='+PN[m.promo].toUpperCase():''); return sq+(m.promo?'='+PN[m.promo].toUpperCase():''); }
  return PN[p].toUpperCase()+(t?'×':'')+sq;
}

function annotate(st, m, score) {
  const [fr,fc]=m.from,[tr,tc]=m.to,p=st.board[fr][fc],t=st.board[tr][tc];
  if(m.castle) return {label:'Roque', color:'#60a5fa', icon:'🏰'};
  if(m.promo) return {label:'Promotion !', color:'#f59e0b', icon:'👑'};
  if(t){
    const gain=Math.abs(PV[t])-Math.abs(PV[p]);
    if(gain>0) return {label:`Gain +${gain}`, color:'#4ade80', icon:'⚔️'};
    if(gain===0) return {label:'Échange', color:'#94a3b8', icon:'⚔️'};
    return {label:'Sacrifice', color:'#f87171', icon:'♟'};
  }
  if(score>200) return {label:'Coup fort', color:'#4ade80', icon:'📈'};
  if(score>50)  return {label:'Bon coup', color:'#a3e635', icon:'✓'};
  if(score>-50) return {label:'Équilibré', color:'#94a3b8', icon:'⚖️'};
  return {label:'Nécessaire', color:'#fb923c', icon:'🔄'};
}

// ── Point d'entrée (message du content script) ───────────────

self.onmessage = function(e) {
  const { fen, depth, id } = e.data;
  try {
    const st = parseFEN(fen);
    const isMax = st.turn === 'white';
    const mvs = legalMoves(st);
    if (!mvs.length) { self.postMessage({ id, moves:[], nodes:0 }); return; }

    nodes = 0;
    mvs.sort((x,y)=>mvScore(st,y)-mvScore(st,x));

    const scored = mvs.map(m => {
      const ns = applyMove(st, m);
      const s = ab(ns, depth-1, -Infinity, Infinity, !isMax);
      return { m, s };
    });
    scored.sort((a,b) => isMax ? b.s-a.s : a.s-b.s);

    const best3 = scored.slice(0, 3).map(({m, s}, i) => ({
      from: toSq(m.from[0], m.from[1]),
      to:   toSq(m.to[0],   m.to[1]),
      san:  toSAN(st, m),
      score: isMax ? s : -s,
      rank: i,
      tag:  annotate(st, m, isMax ? s : -s),
    }));

    self.postMessage({ id, moves: best3, nodes });
  } catch(err) {
    self.postMessage({ id, error: err.message, moves:[], nodes:0 });
  }
};
