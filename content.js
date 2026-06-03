/**
 * Tempo v5.0
 * - FEN extraite proprement à chaque coup
 * - Évaluation renforcée : mobilité, roi sous attaque, pions passés, colonnes ouvertes
 * - Drag fluide (requestAnimationFrame)
 * - Bouton ✕ fonctionnel
 * - Observer ciblé sur le plateau uniquement
 */

// ═══════════════════════════════════════════════════
// WORKER BLOB — moteur complet, inline
// ═══════════════════════════════════════════════════
const WORKER_CODE = `
const P={WP:1,WN:2,WB:3,WR:4,WQ:5,WK:6,BP:7,BN:8,BB:9,BR:10,BQ:11,BK:12};
const PN=['','P','N','B','R','Q','K','p','n','b','r','q','k'];
const PV=[0,100,320,330,500,900,20000,0,-100,-320,-330,-500,-900,-20000];
const T_P=[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0];
const T_N=[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50];
const T_B=[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20];
const T_R=[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0];
const T_Q=[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20];
const T_KM=[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20];
const T_KE=[-50,-40,-30,-20,-20,-30,-40,-50,-30,-20,-10,0,0,-10,-20,-30,-30,-10,20,30,30,20,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,30,40,40,30,-10,-30,-30,-10,20,30,30,20,-10,-30,-30,-30,0,0,0,0,-30,-30,-50,-30,-30,-30,-30,-30,-30,-50];
const TBLS=[null,T_P,T_N,T_B,T_R,T_Q,T_KM,null,T_P,T_N,T_B,T_R,T_Q,T_KM];
function pst(p,r,c,eg){const w=p<=P.WK,ri=w?r:7-r,t=(p===P.WK||p===P.BK)?(eg?T_KE:T_KM):TBLS[p];if(!t)return 0;return w?t[ri*8+c]:-t[ri*8+c];}
function parseFEN(fen){const pts=fen.split(' '),fm={'P':P.WP,'N':P.WN,'B':P.WB,'R':P.WR,'Q':P.WQ,'K':P.WK,'p':P.BP,'n':P.BN,'b':P.BB,'r':P.BR,'q':P.BQ,'k':P.BK},b=[];for(const row of pts[0].split('/')){const r=[];for(const ch of row){if(ch>='1'&&ch<='8')for(let i=0;i<+ch;i++)r.push(0);else r.push(fm[ch]||0);}b.push(r);}return{board:b,turn:pts[1]==='w'?'white':'black',castling:pts[2]||'-',ep:pts[3]||'-'};}
function sq(r,c){return String.fromCharCode(97+c)+(8-r);}
function fsq(s){return{r:8-+s[1],c:s.charCodeAt(0)-97};}
function atk(board,row,col,byW){
  const pd=byW?1:-1;
  for(const dc of[-1,1]){const nr=row+pd,nc=col+dc;if(nr>=0&&nr<8&&nc>=0&&nc<8){const p=board[nr][nc];if(byW&&p===P.WP)return true;if(!byW&&p===P.BP)return true;}}
  for(const[dr,dc]of[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]){const nr=row+dr,nc=col+dc;if(nr>=0&&nr<8&&nc>=0&&nc<8){const p=board[nr][nc];if(byW&&p===P.WN)return true;if(!byW&&p===P.BN)return true;}}
  for(const[dr,dc]of[[-1,-1],[-1,1],[1,-1],[1,1]]){let nr=row+dr,nc=col+dc;while(nr>=0&&nr<8&&nc>=0&&nc<8){const p=board[nr][nc];if(p){if(byW&&(p===P.WB||p===P.WQ))return true;if(!byW&&(p===P.BB||p===P.BQ))return true;break;}nr+=dr;nc+=dc;}}
  for(const[dr,dc]of[[-1,0],[1,0],[0,-1],[0,1]]){let nr=row+dr,nc=col+dc;while(nr>=0&&nr<8&&nc>=0&&nc<8){const p=board[nr][nc];if(p){if(byW&&(p===P.WR||p===P.WQ))return true;if(!byW&&(p===P.BR||p===P.BQ))return true;break;}nr+=dr;nc+=dc;}}
  for(const[dr,dc]of[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]){const nr=row+dr,nc=col+dc;if(nr>=0&&nr<8&&nc>=0&&nc<8){const p=board[nr][nc];if(byW&&p===P.WK)return true;if(!byW&&p===P.BK)return true;}}
  return false;
}
function kpos(board,w){const k=w?P.WK:P.BK;for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(board[r][c]===k)return[r,c];return null;}
function applyMove(st,m){
  const nb=st.board.map(r=>[...r]);
  const[fr,fc]=m.from,[tr,tc]=m.to,p=nb[fr][fc],w=p<=P.WK;
  if(m.ep)nb[w?tr+1:tr-1][tc]=0;
  if(m.castle){if(m.castle==='K'){nb[7][5]=P.WR;nb[7][7]=0;}if(m.castle==='Q'){nb[7][3]=P.WR;nb[7][0]=0;}if(m.castle==='k'){nb[0][5]=P.BR;nb[0][7]=0;}if(m.castle==='q'){nb[0][3]=P.BR;nb[0][0]=0;}}
  nb[tr][tc]=m.promo||p;nb[fr][fc]=0;
  let ep='-';if((p===P.WP&&fr===6&&tr===4)||(p===P.BP&&fr===1&&tr===3))ep=sq(fr===6?5:2,fc);
  let cas=st.castling;
  if(p===P.WK)cas=cas.replace('K','').replace('Q','');if(p===P.BK)cas=cas.replace('k','').replace('q','');
  if(fr===7&&fc===7)cas=cas.replace('K','');if(fr===7&&fc===0)cas=cas.replace('Q','');
  if(fr===0&&fc===7)cas=cas.replace('k','');if(fr===0&&fc===0)cas=cas.replace('q','');
  return{board:nb,turn:st.turn==='white'?'black':'white',castling:cas||'-',ep};
}
function genRaw(st,w){
  const mv=[],b=st.board;
  const add=(fr,fc,tr,tc,promo=null)=>{if(tr<0||tr>7||tc<0||tc>7)return false;const t=b[tr][tc];if(t&&(t<=P.WK)===w)return false;mv.push({from:[fr,fc],to:[tr,tc],promo});return!!t;};
  const slide=(r,c,dr,dc)=>{let nr=r+dr,nc=c+dc;while(nr>=0&&nr<8&&nc>=0&&nc<8){const hit=add(r,c,nr,nc);if(hit||b[nr][nc])break;nr+=dr;nc+=dc;}};
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const p=b[r][c];if(!p||(p<=P.WK)!==w)continue;
    if(p===P.WP){
      if(r>0&&!b[r-1][c]){if(r===1){[P.WQ,P.WR,P.WB,P.WN].forEach(pp=>mv.push({from:[r,c],to:[r-1,c],promo:pp}))}else mv.push({from:[r,c],to:[r-1,c],promo:null});}
      if(r===6&&!b[5][c]&&!b[4][c])mv.push({from:[r,c],to:[4,c],promo:null});
      for(const dc of[-1,1])if(c+dc>=0&&c+dc<8&&r>0){const t=b[r-1][c+dc];if(t&&t>P.WK){if(r===1){[P.WQ,P.WR,P.WB,P.WN].forEach(pp=>mv.push({from:[r,c],to:[r-1,c+dc],promo:pp}))}else mv.push({from:[r,c],to:[r-1,c+dc],promo:null});}if(st.ep!=='-'){const ep=fsq(st.ep);if(r-1===ep.r&&c+dc===ep.c)mv.push({from:[r,c],to:[r-1,c+dc],promo:null,ep:true});}}
    }else if(p===P.BP){
      if(r<7&&!b[r+1][c]){if(r===6){[P.BQ,P.BR,P.BB,P.BN].forEach(pp=>mv.push({from:[r,c],to:[r+1,c],promo:pp}))}else mv.push({from:[r,c],to:[r+1,c],promo:null});}
      if(r===1&&!b[2][c]&&!b[3][c])mv.push({from:[r,c],to:[3,c],promo:null});
      for(const dc of[-1,1])if(c+dc>=0&&c+dc<8&&r<7){const t=b[r+1][c+dc];if(t&&t<=P.WK&&t>0){if(r===6){[P.BQ,P.BR,P.BB,P.BN].forEach(pp=>mv.push({from:[r,c],to:[r+1,c+dc],promo:pp}))}else mv.push({from:[r,c],to:[r+1,c+dc],promo:null});}if(st.ep!=='-'){const ep=fsq(st.ep);if(r+1===ep.r&&c+dc===ep.c)mv.push({from:[r,c],to:[r+1,c+dc],promo:null,ep:true});}}
    }else if(p===P.WN||p===P.BN){[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr,dc])=>add(r,c,r+dr,c+dc));}
    else if(p===P.WB||p===P.BB){[[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([dr,dc])=>slide(r,c,dr,dc));}
    else if(p===P.WR||p===P.BR){[[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc])=>slide(r,c,dr,dc));}
    else if(p===P.WQ||p===P.BQ){[[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]].forEach(([dr,dc])=>slide(r,c,dr,dc));}
    else if(p===P.WK||p===P.BK){
      [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]].forEach(([dr,dc])=>add(r,c,r+dr,c+dc));
      const cas=st.castling;
      if(w&&r===7&&c===4){
        if(cas.includes('K')&&!b[7][5]&&!b[7][6]&&!atk(b,7,4,false)&&!atk(b,7,5,false))mv.push({from:[7,4],to:[7,6],castle:'K'});
        if(cas.includes('Q')&&!b[7][3]&&!b[7][2]&&!b[7][1]&&!atk(b,7,4,false)&&!atk(b,7,3,false))mv.push({from:[7,4],to:[7,2],castle:'Q'});
      }
      if(!w&&r===0&&c===4){
        if(cas.includes('k')&&!b[0][5]&&!b[0][6]&&!atk(b,0,4,true)&&!atk(b,0,5,true))mv.push({from:[0,4],to:[0,6],castle:'k'});
        if(cas.includes('q')&&!b[0][3]&&!b[0][2]&&!b[0][1]&&!atk(b,0,4,true)&&!atk(b,0,3,true))mv.push({from:[0,4],to:[0,2],castle:'q'});
      }
    }
  }
  return mv;
}
function legalMoves(st){const w=st.turn==='white';return genRaw(st,w).filter(m=>{const ns=applyMove(st,m),k=kpos(ns.board,w);return k&&!atk(ns.board,k[0],k[1],!w);});}
function inCheck(st){const w=st.turn==='white',k=kpos(st.board,w);return!k||atk(st.board,k[0],k[1],!w);}
function isEG(board){let q=0,m=0;for(let r=0;r<8;r++)for(let c=0;c<8;c++){const p=board[r][c];if(p===P.WQ||p===P.BQ)q++;if(p===P.WN||p===P.WB||p===P.BN||p===P.BB)m++;}return q===0||(q===2&&m<=1);}

// Matériel insuffisant pour mater → nulle
function isInsufficient(board){
  let wn=0,wb=0,bn=0,bb=0,other=0;
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const p=board[r][c];
    if(p===P.WN)wn++;else if(p===P.WB)wb++;
    else if(p===P.BN)bn++;else if(p===P.BB)bb++;
    else if(p&&p!==P.WK&&p!==P.BK)other++;
  }
  if(other)return false; // pions/tours/dames présentes
  // K vs K
  if(!wn&&!wb&&!bn&&!bb)return true;
  // K+N/B vs K
  if(!bn&&!bb&&(wn+wb)===1)return true;
  if(!wn&&!wb&&(bn+bb)===1)return true;
  // K+B vs K+B (même couleur — approximation)
  if(wn===0&&bn===0&&wb===1&&bb===1)return true;
  return false;
}

// ── Évaluation enrichie ────────────────────────────────────────
function evaluate(st){
  const b=st.board;
  if(isInsufficient(b))return 0;
  const eg=isEG(b);
  let s=0,wMat=0,bMat=0,wBish=0,bBish=0;
  let wBishColor=-1,bBishColor=-1; // couleur de case du fou (0=sombre,1=clair)
  let wPL=0,wPD=0,bPL=0,bPD=0;   // pions blancs/noirs sur cases claires/sombres
  const wp=new Int8Array(8),bp=new Int8Array(8);

  // ── Matériel + PST + compteurs en un seul passage ──
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const p=b[r][c];if(!p)continue;
    s+=PV[p]+pst(p,r,c,eg);
    if(p>=P.WP&&p<=P.WQ)wMat+=PV[p];
    else if(p>=P.BP&&p<=P.BQ)bMat-=PV[p];
    if(p===P.WP){wp[c]++;if((r+c)%2===0)wPD++;else wPL++;}
    else if(p===P.BP){bp[c]++;if((r+c)%2===0)bPD++;else bPL++;}
    else if(p===P.WB){wBish++;wBishColor=(r+c)%2;}
    else if(p===P.BB){bBish++;bBishColor=(r+c)%2;}
    if(p===P.WR&&r===1)s+=25;
    if(p===P.BR&&r===6)s-=25;
  }

  // ── Paire de fous (+50cp) : deux fous dominent en positions ouvertes ──
  if(wBish>=2)s+=50;
  if(bBish>=2)s-=50;

  // ── Structure de pions : doublés, isolés ──
  for(let c=0;c<8;c++){
    if(wp[c]>1)s-=20*(wp[c]-1);if(bp[c]>1)s+=20*(bp[c]-1);
    const wIso=(c===0||wp[c-1]===0)&&(c===7||wp[c+1]===0);
    const bIso=(c===0||bp[c-1]===0)&&(c===7||bp[c+1]===0);
    if(wp[c]>0&&wIso)s-=25;if(bp[c]>0&&bIso)s+=25;
  }

  // ── Pions passés ──
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const p=b[r][c];
    if(p===P.WP){let passed=true;for(let rr=r-1;rr>=0;rr--)if(b[rr][c]===P.BP||(c>0&&b[rr][c-1]===P.BP)||(c<7&&b[rr][c+1]===P.BP)){passed=false;break;}if(passed)s+=eg?(6-r)*18:(6-r)*8;}
    if(p===P.BP){let passed=true;for(let rr=r+1;rr<8;rr++)if(b[rr][c]===P.WP||(c>0&&b[rr][c-1]===P.WP)||(c<7&&b[rr][c+1]===P.WP)){passed=false;break;}if(passed)s-=eg?(r-1)*18:(r-1)*8;}
  }

  // ── Pions connectés (chaîne : pions se protégeant mutuellement) ──
  for(let r=1;r<7;r++)for(let c=0;c<8;c++){
    if(b[r][c]===P.WP&&((c>0&&b[r+1][c-1]===P.WP)||(c<7&&b[r+1][c+1]===P.WP)))s+=8;
    if(b[r][c]===P.BP&&((c>0&&b[r-1][c-1]===P.BP)||(c<7&&b[r-1][c+1]===P.BP)))s-=8;
  }

  // ── Tours sur colonnes ouvertes/semi-ouvertes ──
  for(let c=0;c<8;c++){
    const wOpen=wp[c]===0,bOpen=bp[c]===0;
    for(let r=0;r<8;r++){
      if(b[r][c]===P.WR){if(wOpen&&bOpen)s+=20;else if(wOpen)s+=10;}
      if(b[r][c]===P.BR){if(wOpen&&bOpen)s-=20;else if(bOpen)s-=10;}
    }
  }

  // ── Avant-poste du cavalier : protégé par pion, non chassable par pion adverse ──
  for(let r=2;r<=5;r++)for(let c=1;c<7;c++){
    if(b[r][c]===P.WN){
      const prot=(r<7&&c>0&&b[r+1][c-1]===P.WP)||(r<7&&c<7&&b[r+1][c+1]===P.WP);
      if(prot){const safe=!((c>0&&bp[c-1]>0)||(c<7&&bp[c+1]>0));s+=safe?25:12;}
    }
    if(b[r][c]===P.BN){
      const prot=(r>0&&c>0&&b[r-1][c-1]===P.BP)||(r>0&&c<7&&b[r-1][c+1]===P.BP);
      if(prot){const safe=!((c>0&&wp[c-1]>0)||(c<7&&wp[c+1]>0));s-=safe?25:12;}
    }
  }

  // ── Mauvais fou : O(1) grâce aux compteurs précalculés ──
  if(wBish===1&&wBishColor>=0){const cnt=wBishColor===0?wPD:wPL;if(cnt>=3)s-=cnt*5;}
  if(bBish===1&&bBishColor>=0){const cnt=bBishColor===0?bPD:bPL;if(cnt>=3)s+=cnt*5;}

  // ── Sécurité du roi (milieu de jeu) ──
  const wk=kpos(b,true),bk=kpos(b,false);
  if(!eg){
    if(wk){let danger=0;for(let dr=-2;dr<=2;dr++)for(let dc=-2;dc<=2;dc++){const nr=wk[0]+dr,nc=wk[1]+dc;if(nr>=0&&nr<8&&nc>=0&&nc<8&&atk(b,nr,nc,false))danger++;}s-=danger*8;}
    if(bk){let danger=0;for(let dr=-2;dr<=2;dr++)for(let dc=-2;dc<=2;dc++){const nr=bk[0]+dr,nc=bk[1]+dc;if(nr>=0&&nr<8&&nc>=0&&nc<8&&atk(b,nr,nc,true))danger++;}s+=danger*8;}
  }

  // ── Mobilité ──
  const wMvs=genRaw(st,true).length,bMvs=genRaw(st,false).length;
  s+=(wMvs-bMvs)*(eg?2:4);

  // ── Pièces en prise gratuitement (finale) ──
  if(eg){
    for(let r=0;r<8;r++)for(let c=0;c<8;c++){
      const p=b[r][c];if(!p||p===P.WK||p===P.BK)continue;
      const w=p<=P.WK;
      if(atk(b,r,c,!w)&&!atk(b,r,c,w)){const pen=Math.abs(PV[p]);if(w)s-=pen;else s+=pen;}
    }
  }

  const matAdv=wMat-bMat;

  // ── Danger de pat ──
  if(matAdv>300&&bMvs<=3)s-=(4-bMvs)*120;
  if(matAdv<-300&&wMvs<=3)s+=(4-wMvs)*120;

  // ── Opposition des rois + Mop-up (finale) ──
  if(wk&&bk){
    const kDist=Math.abs(wk[0]-bk[0])+Math.abs(wk[1]-bk[1]);
    if(eg){
      // Opposition directe : rois face à face séparés d'une case → avantage tactique crucial en finale
      const rd=Math.abs(wk[0]-bk[0]),cd=Math.abs(wk[1]-bk[1]);
      if((rd===2&&cd===0)||(rd===0&&cd===2)){if(st.turn==='white')s+=20;else s-=20;}
      if(rd===2&&cd===2){if(st.turn==='white')s+=10;else s-=10;}
    }
    // Mop-up : pousser roi perdant vers bord/coin
    if(Math.abs(matAdv)>400){
      if(matAdv>0){const edge=Math.min(bk[0],7-bk[0])+Math.min(bk[1],7-bk[1]);s+=(6-edge)*10+(14-kDist)*3;}
      else{const edge=Math.min(wk[0],7-wk[0])+Math.min(wk[1],7-wk[1]);s-=(6-edge)*10+(14-kDist)*3;}
    }
  }
  return s;
}

let nodes=0;
function mvScore(st,m){const t=st.board[m.to[0]][m.to[1]];if(t)return Math.abs(PV[t])-Math.abs(PV[st.board[m.from[0]][m.from[1]]])/10+10000;if(m.promo)return 9000;if(m.castle)return 500;return 0;}

// posKey compact : 65 chars (turn + 64 hex pieces) — plus rapide que flat().join(',')
function posKey(st){
  let k=st.turn[0]+st.castling;
  for(let r=0;r<8;r++)for(let c=0;c<8;c++)k+=st.board[r][c].toString(16);
  return k;
}

// qSearch avec limite de profondeur — évite les explosions sur longues chaînes
function qSearch(st,a,b,isMax,ply){
  nodes++;
  if(ply>12)return evaluate(st); // plafond : évite la blowup sur captures profondes
  const allMvs=legalMoves(st);
  if(!allMvs.length)return inCheck(st)?(isMax?-(99999-ply):(99999-ply)):0;
  const sp=evaluate(st);
  if(isMax){if(sp>=b)return b;if(sp>a)a=sp;}else{if(sp<=a)return a;if(sp<b)b=sp;}
  const caps=allMvs.filter(m=>st.board[m.to[0]][m.to[1]]||m.promo||m.ep);
  caps.sort((x,y)=>mvScore(st,y)-mvScore(st,x));
  for(const m of caps){const s=qSearch(applyMove(st,m),a,b,!isMax,ply+1);if(isMax){if(s>a)a=s;if(a>=b)return b;}else{if(s<b)b=s;if(b<=a)return a;}}
  return isMax?a:b;
}

// ab avec table de transposition (TT) — évite de recalculer les mêmes positions
function ab(st,depth,a,b,isMax,ply,hist,tt){
  nodes++;
  const k=posKey(st);
  hist[k]=(hist[k]||0)+1;
  if(hist[k]>=3){hist[k]--;return 0;}

  // Lookup TT (premier passage sur cette position uniquement)
  if(hist[k]===1&&depth>0){
    const tte=tt[k];
    if(tte&&tte.d>=depth){
      if(tte.f===0){hist[k]--;return tte.v;}            // exact
      if(tte.f===1&&tte.v>=b){hist[k]--;return tte.v;}  // borne basse >= beta
      if(tte.f===2&&tte.v<=a){hist[k]--;return tte.v;}  // borne haute <= alpha
    }
  }

  let res;
  if(depth===0){res=qSearch(st,a,b,isMax,ply);}
  else{
    const mvs=legalMoves(st);
    if(!mvs.length){res=inCheck(st)?(isMax?-(99999-ply):(99999-ply)):0;}
    else{
      mvs.sort((x,y)=>mvScore(st,y)-mvScore(st,x));
      const oA=a,oB=b;
      if(isMax){let best=-Infinity;for(const m of mvs){const s=ab(applyMove(st,m),depth-1,a,b,false,ply+1,hist,tt);if(s>best)best=s;if(s>a)a=s;if(a>=b)break;}res=best;}
      else{let best=Infinity;for(const m of mvs){const s=ab(applyMove(st,m),depth-1,a,b,true,ply+1,hist,tt);if(s<best)best=s;if(s<b)b=s;if(b<=a)break;}res=best;}
      // Stocker dans TT avec flag correct
      if(res!==undefined){
        const f=res<=oA?2:res>=oB?1:0;
        tt[k]={d:depth,v:res,f};
      }
    }
  }
  hist[k]--;
  return res;
}

function toSAN(st,m){const[fr,fc]=m.from,[tr,tc]=m.to,p=st.board[fr][fc],t=st.board[tr][tc],f='abcdefgh',s=f[tc]+(8-tr);if(m.castle==='K'||m.castle==='k')return'O-O';if(m.castle==='Q'||m.castle==='q')return'O-O-O';if(p===P.WP||p===P.BP){if(t||m.ep)return f[fc]+'\u00d7'+s+(m.promo?'='+PN[m.promo].toUpperCase():'');return s+(m.promo?'='+PN[m.promo].toUpperCase():'');}return PN[p].toUpperCase()+(t?'\u00d7':'')+s;}
function mateIn(score){const a=Math.abs(score);return a>=90000?Math.ceil((99999-a)/2):0;}
function annotate(st,m,score){
  const p=st.board[m.from[0]][m.from[1]],t=st.board[m.to[0]][m.to[1]];
  const mi=mateIn(score);
  if(mi>0&&score>0)return{label:'Mat en '+mi+' !',color:'#ff2222',icon:'\u265a'};
  if(mi>0&&score<0)return{label:'Defense (mat-'+mi+')',color:'#ff7700',icon:'\u26a0'};
  if(m.castle)return{label:'Roque',color:'#60a5fa',icon:'\u{1F3F0}'};
  if(m.promo)return{label:'Promotion !',color:'#f59e0b',icon:'\u{1F451}'};
  if(t){
    const vCaptured=Math.abs(PV[t]);
    const vAttacker=Math.abs(PV[p]);
    if(vAttacker<=vCaptured){
      // Prise favorable ou \u00E9change : la pi\u00E8ce capturante vaut moins ou autant
      const net=vCaptured-vAttacker;
      if(net>0)return{label:'Gain +'+net,color:'#4ade80',icon:'\u2694\uFE0F'};
      return{label:'Echange',color:'#94a3b8',icon:'\u2694\uFE0F'};
    }
    // Pi\u00E8ce plus ch\u00E8re prend pi\u00E8ce moins ch\u00E8re \u2014 juger selon le score r\u00E9sultant
    if(score>100)return{label:'Coup fort',color:'#4ade80',icon:'\u{1F4C8}'};
    if(score>-50)return{label:'Prise utile',color:'#94a3b8',icon:'\u2694\uFE0F'};
    // L\u00E0 seulement c'est vraiment un sacrifice (position mauvaise apr\u00E8s)
    return{label:'Sacrifice tactique',color:'#f87171',icon:'\u265F'};
  }
  if(score>300)return{label:'Coup decisif',color:'#4ade80',icon:'\u{1F525}'};
  if(score>100)return{label:'Coup fort',color:'#4ade80',icon:'\u{1F4C8}'};
  if(score>30)return{label:'Bon coup',color:'#a3e635',icon:'\u2713'};
  if(score>-30)return{label:'Equilibre',color:'#94a3b8',icon:'\u2696\uFE0F'};
  return{label:'Meilleure defense',color:'#fb923c',icon:'\u{1F6E1}'};
}

self.onmessage=function(e){
  const{fen,depth,id,gameHistory}=e.data;
  try{
    const st=parseFEN(fen),isMax=st.turn==='white',mvs=legalMoves(st);
    if(!mvs.length){self.postMessage({id,moves:[],nodes:0,mated:inCheck(st),stalemated:!inCheck(st)});return;}
    nodes=0;
    const hist={};
    if(gameHistory){for(const f of gameHistory){const s=parseFEN(f);const k=posKey(s);hist[k]=(hist[k]||0)+1;}}
    const curKey=posKey(st);hist[curKey]=(hist[curKey]||0)+1;
    const tt={}; // table de transposition — fraîche à chaque analyse
    mvs.sort((x,y)=>mvScore(st,y)-mvScore(st,x));
    const scored=mvs.map(m=>({m,s:ab(applyMove(st,m),depth-1,-Infinity,Infinity,!isMax,1,hist,tt)}));
    scored.sort((a,b)=>isMax?b.s-a.s:a.s-b.s);
    const best3=scored.slice(0,1).map(({m,s},i)=>{
      const norm=isMax?s:-s;
      const mi=mateIn(norm);
      return{from:sq(m.from[0],m.from[1]),to:sq(m.to[0],m.to[1]),san:toSAN(st,m),score:norm,isMate:mi>0&&norm>0,mateIn:mi,rank:i,tag:annotate(st,m,norm)};
    });
    self.postMessage({id,moves:best3,nodes});
  }catch(err){self.postMessage({id,error:err.message,moves:[],nodes:0});}
};
`;

// ═══════════════════════════════════════════════════
// STATE
// ═══════════════════════════════════════════════════
let worker=null, workerReady=false, pendingId=0;
let lastAnalysedFen=null, lastValidMap=null, lastValidMapTime=0;
let currentMoves=[], playerColor='white', lastTurn='white', manualColor=null;
let forcedTurn=null;   // 'w'|'b' quand verrouillé manuellement, null = auto
let lastPosPart=null;  // placement pièces seul, pour tracker les alternances
let positionHistory=[]; // FEN complets des positions jouées (répétition)
let panelMinimized=false;
let lockedPlayerColor=null;
let isAnalyzing=false, loopTimer=null, analyseTimeout=null;
let overlayEl=null, arrowSvg=null;
let panelHidden=false;
let reviewData=null;
let colorDetectCount=0;   // confirmations consécutives avant verrouillage couleur
let lastColorDetect=null; // dernière couleur détectée (signal faible)

// ═══════════════════════════════════════════════════
// WORKER INIT
// ═══════════════════════════════════════════════════
function initWorker(){
  try{
    const blob=new Blob([WORKER_CODE],{type:'application/javascript'});
    worker=new Worker(URL.createObjectURL(blob));
    worker.onmessage=({data})=>{
      const{id,moves,nodes,error,mated,stalemated}=data;
      if(id!==pendingId)return;
      clearTimeout(analyseTimeout);
      isAnalyzing=false;
      if(error){setStatus('Erreur: '+error,false);return;}
      if(mated){setStatus('\u265a Echec et mat',false);document.getElementById('cm-body').innerHTML='<div class="cm-empty">\u265a Echec et mat</div>';clearSvg();return;}
      if(stalemated){setStatus('\u2014 Pat',false);document.getElementById('cm-body').innerHTML='<div class="cm-empty">Pat — nulle</div>';clearSvg();return;}
      currentMoves=moves;
      renderMoves(moves,lastTurn);
      // Flèche : notre tour en partie normale, ou toujours en mode review
      if(isReviewPage()||lastTurn===playerColor)drawArrows(moves);
      else clearSvg();
      updateEval(moves.length?moves[0].score:0);
      setStatus('\u2713 '+(nodes||0).toLocaleString()+' noeuds',true);
    };
    worker.onerror=(e)=>{console.error('[CM]',e);isAnalyzing=false;setStatus('Erreur moteur',false);};
    workerReady=true;
    setStatus('Pret…',false);
  }catch(e){console.error('[CM] Worker:',e);setStatus('Moteur indisponible',false);}
}

// ═══════════════════════════════════════════════════
// DÉTECTION BOARD
// ═══════════════════════════════════════════════════
function getBoard(){
  return document.querySelector('chess-board')||
         document.querySelector('[class*="board-layout-chessboard"]')||
         document.querySelector('.board');
}

function isFlipped(){
  const b=getBoard();if(!b)return false;
  // 1. Attribut 'flipped' — présence seule (valeur vide "") signifie retourné sur chess.com
  if(b.hasAttribute('flipped')){
    const v=b.getAttribute('flipped');
    if(v===''||v==='true'||v==='black'||v==='b')return true;
    if(v==='false'||v==='white'||v==='w')return false;
  }
  // 2. Autres attributs d'orientation
  for(const a of['orientation','side','data-orientation','data-side']){
    const v=b.getAttribute(a);
    if(v==='black'||v==='b')return true;
    if(v==='white'||v==='w')return false;
  }
  // 3. Classes CSS sur le board ou ses ancêtres
  if(b.classList.contains('flipped')||
     !!b.closest('[class*="flipped"]')||
     !!document.querySelector('[class*="board-flipped"]'))return true;
  // 4. Position du label de rang "1" dans le DOM
  //    Sur board normal  : "1" est en BAS  → ratio > 0.6
  //    Sur board retourné : "1" est en HAUT → ratio < 0.4
  const br=b.getBoundingClientRect();
  if(br.height>0){
    for(const sel of[
      '.coordinates span','.coordinate-light','.coordinate-dark',
      '[class*="coordinate"]'
    ]){
      for(const el of document.querySelectorAll(sel)){
        if(el.textContent.trim()==='1'){
          const er=el.getBoundingClientRect();
          const ratio=(er.top-br.top)/br.height;
          if(ratio<0.35)return true;
          if(ratio>0.65)return false;
        }
      }
    }
  }
  return false;
}

// ── Fallback : FEN depuis le dernier nœud [data-fen] de la liste des coups ──
function tryFenFromMoveList(){
  try{
    const nodes=[...document.querySelectorAll('[data-fen]')];
    if(!nodes.length)return null;
    const fen=nodes[nodes.length-1].getAttribute('data-fen');
    if(fen&&/[pnbrqkPNBRQK1-8]{1,8}\//.test(fen)){
      const parts=fen.trim().split(' ');
      return parts.length>=2?fen.trim():fen.trim()+' '+detectTurn()+' KQkq - 0 1';
    }
  }catch(e){}
  return null;
}

function extractFEN(){
  const board=getBoard();if(!board)return null;

  // Fallback : [data-fen] sur les nœuds de la liste des coups
  try{
    const nodes=[...document.querySelectorAll('[data-fen]')];
    if(nodes.length){
      const fen=nodes[nodes.length-1].getAttribute('data-fen');
      if(fen&&/[pnbrqkPNBRQK1-8]{1,8}\//.test(fen)){
        const parts=fen.trim().split(' ');
        const turn=forcedTurn||(parts[1]||detectTurn());
        parts[1]=turn;
        const result=parts.length>=2?parts.join(' '):fen.trim()+' '+turn+' KQkq - 0 1';
        const posPart=parts[0];
        if(forcedTurn&&lastPosPart&&posPart!==lastPosPart)forcedTurn=forcedTurn==='w'?'b':'w';
        lastPosPart=posPart;
        return result;
      }
    }
  }catch(e){}

  // Extraction DOM principale
  let pieces=board.querySelectorAll('[class*="piece"]');
  if(!pieces.length&&board.shadowRoot){
    pieces=board.shadowRoot.querySelectorAll('[class*="piece"]');
    if(!pieces.length){
      const inner=board.shadowRoot.querySelector('[class*="board"],[class*="pieces"]');
      if(inner)pieces=inner.querySelectorAll('[class*="piece"]');
    }
  }
  if(!pieces.length){
    const container=board.closest('[class*="board-layout"]')||board.parentElement;
    if(container)pieces=[...container.querySelectorAll('[class*="piece"]')].filter(el=>!el.closest('#cm-panel'));
  }
  if(!pieces.length){
    if(lastValidMap&&Date.now()-lastValidMapTime<2000)return buildFEN(lastValidMap);
    return null;
  }

  const map={};
  let duplon=false;
  for(const el of pieces){
    const cls=String(el.className||'');
    const pm=cls.match(/(?:^|\s)([bw][pnbrqk])(?=\s|$)/);
    const sm=cls.match(/(?:^|\s)square-(\d)(\d)(?=\s|$)/);
    if(!pm||!sm)continue;
    const file=+sm[1]-1;
    const rank=+sm[2]-1;
    if(file<0||file>7||rank<0||rank>7)continue;
    const key=`${rank}_${file}`;
    if(map[key]){duplon=true;break;}
    map[key]=pm[1];
  }

  if(duplon){
    if(lastValidMap&&Date.now()-lastValidMapTime<2000)return buildFEN(lastValidMap);
    return null;
  }

  const vals=Object.values(map);
  const wK=vals.filter(p=>p==='wk').length;
  const bK=vals.filter(p=>p==='bk').length;
  if(wK!==1||bK!==1){
    if(lastValidMap&&Date.now()-lastValidMapTime<2000)return buildFEN(lastValidMap);
    return null;
  }
  if(vals.length<2||vals.length>32){
    if(lastValidMap&&Date.now()-lastValidMapTime<2000)return buildFEN(lastValidMap);
    return null;
  }

  const newPosPart=buildPosPart(map);
  if(forcedTurn&&lastPosPart&&newPosPart!==lastPosPart)forcedTurn=forcedTurn==='w'?'b':'w';
  lastPosPart=newPosPart;
  lastValidMap={...map};
  lastValidMapTime=Date.now();
  return buildFEN(map);
}

function buildPosPart(map){
  const rows=[];
  for(let rank=7;rank>=0;rank--){
    let row='',e=0;
    for(let file=0;file<8;file++){
      const v=map[`${rank}_${file}`];
      if(v){if(e){row+=e;e=0;}row+=v[0]==='w'?v[1].toUpperCase():v[1].toLowerCase();}
      else e++;
    }
    if(e)row+=e;
    rows.push(row);
  }
  return rows.join('/');
}

function buildFEN(map){
  const turn=forcedTurn||detectTurn();
  return buildPosPart(map)+' '+turn+' '+detectCastling(map)+' - 0 1';
}

function detectCastling(map){
  let c='';
  if(map['0_4']==='wk'){if(map['0_7']==='wr')c+='K';if(map['0_0']==='wr')c+='Q';}
  if(map['7_4']==='bk'){if(map['7_7']==='br')c+='k';if(map['7_0']==='br')c+='q';}
  return c||'-';
}

function detectTurn(){
  // 1. Attribut data-turn sur chess-board
  const cb=document.querySelector('chess-board');
  if(cb){
    const dt=cb.getAttribute('data-turn')||cb.getAttribute('turn');
    if(dt==='white'||dt==='w')return'w';
    if(dt==='black'||dt==='b')return'b';
  }
  // 2. Parité des demi-coups via data-ply
  const plies=[...document.querySelectorAll('[data-ply]')];
  if(plies.length){
    const last=+plies[plies.length-1].getAttribute('data-ply');
    if(!isNaN(last))return last%2===0?'w':'b';
  }
  // 3. Compter les nœuds de coups dans la liste des moves
  const moveNodes=[...document.querySelectorAll(
    '.move-list-item,.node,.move-text-component,[data-whole-move-number]'
  )].filter(el=>!String(el.id||'').startsWith('cm'));
  if(moveNodes.length)return moveNodes.length%2===0?'w':'b';
  // 4. Horloge active
  for(const sel of[
    '[class*="clock-player-turn"]','[class*="clock--running"]',
    '[class*="player-turn"]','[class*="clock-bottom"] [class*="clock-icon"]',
    '[class*="clock-top"] [class*="clock-icon"]'
  ]){
    for(const el of document.querySelectorAll(sel)){
      const p=el.closest('[class*="bottom"],[class*="top"]');
      if(!p)continue;
      const bot=/bottom/i.test(String(p.className||''));
      return(bot?!isFlipped():isFlipped())?'b':'w';
    }
  }
  return'w';
}

function detectColor(){
  if(manualColor){playerColor=manualColor;lockedPlayerColor=manualColor;return;}
  if(lockedPlayerColor){playerColor=lockedPlayerColor;return;}

  let detected=null;
  let isExplicit=false; // signal fort → verrouillage immédiat
  const cb=document.querySelector('chess-board');

  if(cb){
    // Signal fort 1 : attribut 'flipped' (présence avec valeur non "false")
    if(cb.hasAttribute('flipped')){
      const v=cb.getAttribute('flipped');
      if(v===''||v==='true'||v==='black'||v==='b'){detected='black';isExplicit=true;}
      else if(v==='false'||v==='white'||v==='w'){detected='white';isExplicit=true;}
    }
    // Signal fort 2 : attribut orientation/side
    if(!detected){
      const orient=cb.getAttribute('orientation')||cb.getAttribute('data-orientation')||cb.getAttribute('side');
      if(orient==='black'||orient==='b'){detected='black';isExplicit=true;}
      else if(orient==='white'||orient==='w'){detected='white';isExplicit=true;}
    }
  }

  // Signal faible : détection par coordonnées (moins fiable en début de chargement)
  if(!detected)detected=isFlipped()?'black':'white';

  playerColor=detected;

  // Verrouillage : immédiat si signal fort, sinon après 4 confirmations identiques
  if(isExplicit){
    lockedPlayerColor=detected;
    colorDetectCount=0;lastColorDetect=null;
  }else if(detected===lastColorDetect){
    colorDetectCount++;
    if(colorDetectCount>=4)lockedPlayerColor=detected;
  }else{
    colorDetectCount=1;lastColorDetect=detected;
  }
}

// ═══════════════════════════════════════════════════
// FLÈCHES SVG pixel-perfect
// ═══════════════════════════════════════════════════
function ensureSvg(){
  if(arrowSvg&&arrowSvg.isConnected)return arrowSvg;
  const old=document.getElementById('cm-svg');if(old)old.remove();
  arrowSvg=null;
  const board=getBoard();if(!board)return null;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.id='cm-svg';
  svg.setAttribute('viewBox','0 0 800 800');
  svg.setAttribute('preserveAspectRatio','none');
  svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:500;overflow:visible';
  svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg','defs'));
  if(getComputedStyle(board).position==='static')board.style.position='relative';
  board.appendChild(svg);
  arrowSvg=svg;
  return svg;
}

function sqXY(s){
  const f=s.charCodeAt(0)-97,r=parseInt(s[1])-1,fl=isFlipped();
  return{x:(fl?7-f:f)*100+50,y:(fl?r:7-r)*100+50};
}

function clearSvg(){
  if(!arrowSvg)return;
  for(const c of[...arrowSvg.childNodes])if(c.tagName!=='defs')arrowSvg.removeChild(c);
}

function drawArrowShape(svg,fromSq,toSq,color,bw,op){
  const f=sqXY(fromSq),t=sqXY(toSq);
  const dx=t.x-f.x,dy=t.y-f.y,d=Math.sqrt(dx*dx+dy*dy);
  if(d<10)return t;
  const nx=dx/d,ny=dy/d,px=-ny,py=nx;
  const hw=bw/2,headW=bw*2.2,headL=bw*2.8,off=18;
  const sx=f.x+nx*off,sy=f.y+ny*off;
  const ex=t.x,ey=t.y;
  const bx=ex-nx*headL,by=ey-ny*headL;
  const pts=[[sx+px*hw,sy+py*hw],[bx+px*hw,by+py*hw],[bx+px*headW,by+py*headW],[ex,ey],[bx-px*headW,by-py*headW],[bx-px*hw,by-py*hw],[sx-px*hw,sy-py*hw]];
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d','M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' L')+' Z');
  path.setAttribute('fill',color);path.setAttribute('opacity',op);
  path.setAttribute('filter','drop-shadow(0 0 2px rgba(0,0,0,0.7))');
  svg.appendChild(path);
  return t;
}

function drawArrows(moves){
  const svg=ensureSvg();if(!svg)return;
  clearSvg();if(!moves.length)return;
  const tp=drawArrowShape(svg,moves[0].from,moves[0].to,'#FFD700',11,0.90);
  if(tp){
    const ring=document.createElementNS('http://www.w3.org/2000/svg','circle');
    ring.setAttribute('cx',tp.x);ring.setAttribute('cy',tp.y);ring.setAttribute('r',30);
    ring.setAttribute('fill','none');ring.setAttribute('stroke','#FFD700');ring.setAttribute('stroke-width',3);
    const a1=document.createElementNS('http://www.w3.org/2000/svg','animate');
    a1.setAttribute('attributeName','r');a1.setAttribute('values','22;40;22');a1.setAttribute('dur','1.8s');a1.setAttribute('repeatCount','indefinite');
    const a2=document.createElementNS('http://www.w3.org/2000/svg','animate');
    a2.setAttribute('attributeName','opacity');a2.setAttribute('values','0.7;0;0.7');a2.setAttribute('dur','1.8s');a2.setAttribute('repeatCount','indefinite');
    ring.appendChild(a1);ring.appendChild(a2);svg.appendChild(ring);
  }
}

function drawOneArrow(move){
  const svg=ensureSvg();if(!svg)return;
  clearSvg();
  drawArrowShape(svg,move.from,move.to,'#ffffff',10,0.88);
  const to=sqXY(move.to);
  const halo=document.createElementNS('http://www.w3.org/2000/svg','circle');
  halo.setAttribute('cx',to.x);halo.setAttribute('cy',to.y);halo.setAttribute('r',40);halo.setAttribute('fill','rgba(255,255,255,0.1)');
  svg.appendChild(halo);
}

// ═══════════════════════════════════════════════════
// PANEL UI
// ═══════════════════════════════════════════════════
function injectStyles(){
  if(document.getElementById('cm-styles'))return;
  const s=document.createElement('style');s.id='cm-styles';
  s.textContent=`
#cm-panel{all:initial;position:fixed!important;bottom:80px!important;right:18px!important;width:288px!important;
box-sizing:border-box!important;
background:#0c0e14!important;border:1px solid rgba(255,215,0,.2)!important;border-radius:12px!important;
box-shadow:0 20px 50px rgba(0,0,0,.8)!important;z-index:2147483647!important;
font-family:-apple-system,'Segoe UI',sans-serif!important;font-size:13px!important;
color:#e2e8f0!important;display:flex!important;flex-direction:column!important;overflow:hidden!important;}

/* ── En-tête 2 lignes ── */
#cm-head{display:flex!important;flex-direction:column!important;gap:6px!important;
padding:9px 12px 7px!important;background:linear-gradient(90deg,rgba(255,215,0,.07),transparent)!important;
border-bottom:1px solid rgba(255,255,255,.06)!important;cursor:grab!important;}
#cm-head-top{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:6px!important;}
#cm-head-bot{display:flex!important;align-items:center!important;gap:6px!important;}
.cm-brand{display:flex!important;align-items:center!important;gap:8px!important;min-width:0!important;flex:1!important;}
.cm-chess-ico{font-size:20px!important;flex-shrink:0!important;filter:drop-shadow(0 0 6px rgba(255,215,0,.8))!important;animation:cmGlow 2.8s ease-in-out infinite!important;}
@keyframes cmGlow{0%,100%{filter:drop-shadow(0 0 4px rgba(255,215,0,.5))}50%{filter:drop-shadow(0 0 12px rgba(255,215,0,1))}}
.cm-brand-txt{min-width:0!important;overflow:hidden!important;}
.cm-name{font-size:11px!important;font-weight:700!important;letter-spacing:1px!important;text-transform:uppercase!important;color:#FFD700!important;white-space:nowrap!important;}
.cm-stat{font-size:9px!important;color:rgba(226,232,240,.4)!important;margin-top:1px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}
.cm-stat.ok{color:#4ade80!important;}
.cm-head-actions{display:flex!important;align-items:center!important;gap:4px!important;flex-shrink:0!important;}
#cm-depth-sel{flex:1!important;min-width:0!important;background:rgba(255,255,255,.05)!important;border:1px solid rgba(255,215,0,.15)!important;border-radius:6px!important;color:rgba(226,232,240,.7)!important;font-size:9px!important;padding:3px 5px!important;cursor:pointer!important;outline:none!important;}
#cm-depth-sel option{background:#0c0e14!important;}
.cm-btn{width:26px!important;height:26px!important;flex-shrink:0!important;border:none!important;border-radius:6px!important;cursor:pointer!important;font-size:11px!important;display:flex!important;align-items:center!important;justify-content:center!important;transition:background .15s!important;line-height:1!important;padding:0!important;}
#cm-btn-pause{background:rgba(255,215,0,.08)!important;color:#FFD700!important;border:1px solid rgba(255,215,0,.2)!important;}
#cm-btn-pause:hover{background:rgba(255,215,0,.2)!important;}
#cm-btn-recalc{background:rgba(96,165,250,.08)!important;color:#60a5fa!important;border:1px solid rgba(96,165,250,.2)!important;font-size:14px!important;}
#cm-btn-recalc:hover{background:rgba(96,165,250,.22)!important;}
#cm-btn-min{background:rgba(255,255,255,.05)!important;color:rgba(226,232,240,.5)!important;border:1px solid rgba(255,255,255,.1)!important;font-size:14px!important;font-weight:300!important;}
#cm-btn-min:hover{background:rgba(255,255,255,.12)!important;color:#e2e8f0!important;}
#cm-btn-close{background:rgba(248,113,113,.1)!important;color:#f87171!important;border:1px solid rgba(248,113,113,.25)!important;font-size:12px!important;font-weight:700!important;}
#cm-btn-close:hover{background:rgba(248,113,113,.25)!important;}
#cm-panel.minimized #cm-body{display:none!important;}
#cm-panel.minimized #cm-eval{display:none!important;}
#cm-panel.minimized #cm-head{border-bottom:none!important;}
#cm-btn-color{flex:1!important;height:26px!important;width:auto!important;padding:0 8px!important;font-size:11px!important;white-space:nowrap!important;background:rgba(255,255,255,.06)!important;color:#e2e8f0!important;border:1px solid rgba(255,255,255,.15)!important;border-radius:6px!important;cursor:pointer!important;display:flex!important;align-items:center!important;justify-content:center!important;transition:background .15s!important;}
#cm-btn-color:hover{background:rgba(255,255,255,.14)!important;}
#cm-btn-color.white{background:rgba(255,255,255,.12)!important;border-color:rgba(255,255,255,.4)!important;color:#fff!important;}
#cm-btn-color.black{background:rgba(30,30,30,.5)!important;border-color:rgba(200,200,200,.3)!important;color:#ccc!important;}

/* ── Corps ── */
#cm-body{padding:8px 10px 6px!important;display:flex!important;flex-direction:column!important;gap:5px!important;min-height:44px!important;}
.cm-badge{font-size:10px!important;font-weight:600!important;padding:5px 8px!important;border-radius:6px!important;text-align:center!important;letter-spacing:.3px!important;cursor:pointer!important;user-select:none!important;transition:opacity .15s!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}
.cm-badge:hover{opacity:.8!important;}
.cm-badge.my{background:rgba(74,222,128,.08)!important;border:1px solid rgba(74,222,128,.2)!important;color:#4ade80!important;}
.cm-badge.opp{background:rgba(148,163,184,.06)!important;border:1px solid rgba(148,163,184,.12)!important;color:rgba(226,232,240,.35)!important;}
.cm-badge.locked.my{background:rgba(74,222,128,.18)!important;border-color:rgba(74,222,128,.5)!important;box-shadow:0 0 6px rgba(74,222,128,.25)!important;}
.cm-badge.locked.opp{background:rgba(148,163,184,.14)!important;border-color:rgba(148,163,184,.35)!important;}
.cm-badge.wt{background:rgba(255,255,255,.1)!important;border-color:rgba(255,255,255,.45)!important;color:#fff!important;}
.cm-badge.bt{background:rgba(40,40,40,.6)!important;border-color:rgba(180,180,180,.35)!important;color:#bbb!important;}

/* ── Cartes de coups ── */
.cm-mv{display:flex!important;align-items:stretch!important;gap:6px!important;padding:6px 8px!important;border-radius:7px!important;border:1px solid rgba(255,255,255,.045)!important;background:rgba(255,255,255,.02)!important;cursor:pointer!important;transition:background .1s,border-color .1s,transform .1s!important;min-width:0!important;box-sizing:border-box!important;}
.cm-mv:hover{background:rgba(255,255,255,.05)!important;border-color:rgba(255,255,255,.1)!important;transform:translateX(-1px)!important;}
.cm-mv.best{background:rgba(255,215,0,.045)!important;border-color:rgba(255,215,0,.2)!important;}
.cm-mv.best:hover{background:rgba(255,215,0,.09)!important;border-color:rgba(255,215,0,.35)!important;}
.cm-mv.mate{background:rgba(255,34,34,.07)!important;border-color:rgba(255,34,34,.3)!important;}
.cm-mv.mate .cm-san{color:#ff3333!important;}
.cm-bar{width:4px!important;border-radius:3px!important;flex-shrink:0!important;opacity:.8!important;align-self:stretch!important;}
.cm-info{flex:1!important;min-width:0!important;display:flex!important;flex-direction:column!important;gap:3px!important;}
.cm-top{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:6px!important;min-width:0!important;}
.cm-rank-lbl{font-size:9px!important;font-weight:600!important;letter-spacing:.3px!important;opacity:.75!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;flex:1!important;min-width:0!important;}
.cm-san{font-family:'SF Mono','Fira Code',Consolas,monospace!important;font-size:13px!important;font-weight:700!important;color:#f1f5f9!important;flex-shrink:0!important;white-space:nowrap!important;}
.cm-mv.best .cm-san{color:#FFD700!important;}
.cm-bot{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:6px!important;min-width:0!important;}
.cm-tag{font-size:9.5px!important;font-weight:500!important;flex:1!important;min-width:0!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;}
.cm-sc{font-family:monospace!important;font-size:9.5px!important;font-weight:700!important;padding:1px 5px!important;border-radius:4px!important;flex-shrink:0!important;white-space:nowrap!important;}
.cm-sc.g{background:rgba(74,222,128,.1)!important;color:#4ade80!important;}
.cm-sc.r{background:rgba(248,113,113,.1)!important;color:#f87171!important;}
.cm-sc.n{background:rgba(148,163,184,.07)!important;color:#94a3b8!important;}
.cm-sc.m{background:rgba(255,34,34,.15)!important;color:#ff3333!important;border:1px solid rgba(255,34,34,.3)!important;}
.cm-empty{text-align:center!important;font-size:11px!important;color:rgba(226,232,240,.25)!important;padding:14px!important;font-style:italic!important;}

/* ── Review Mode (Analyse Stockfish) ── */
.cm-review-header{display:flex!important;flex-direction:column!important;gap:4px!important;padding-bottom:7px!important;border-bottom:1px solid rgba(255,255,255,.07)!important;margin-bottom:5px!important;}
.cm-review-badge{font-size:9px!important;font-weight:600!important;padding:3px 8px!important;border-radius:5px!important;background:rgba(96,165,250,.08)!important;border:1px solid rgba(96,165,250,.18)!important;color:#60a5fa!important;text-align:center!important;letter-spacing:.4px!important;}
.cm-review-sel{display:flex!important;align-items:center!important;gap:6px!important;padding:5px 7px!important;border-radius:7px!important;border:1px solid rgba(255,255,255,.07)!important;}
.cm-review-sel-icon{font-size:11px!important;font-weight:800!important;flex-shrink:0!important;min-width:18px!important;text-align:center!important;font-family:monospace!important;}
.cm-review-sel-san{font-family:'SF Mono',Consolas,monospace!important;font-size:13px!important;font-weight:700!important;color:#f1f5f9!important;flex-shrink:0!important;}
.cm-review-sel-lbl{font-size:9.5px!important;font-weight:500!important;flex:1!important;text-align:right!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}
.cm-review-summary{display:flex!important;gap:8px!important;}
.cm-review-side{display:flex!important;align-items:center!important;gap:4px!important;flex:1!important;min-width:0!important;}
.cm-rs-lbl{font-size:10px!important;flex-shrink:0!important;opacity:.45!important;}
.cm-rc{display:flex!important;gap:5px!important;flex-wrap:wrap!important;align-items:center!important;min-width:0!important;}
.cm-rc-item{font-size:9.5px!important;font-weight:700!important;white-space:nowrap!important;font-family:monospace!important;}
.cm-rc-ok{font-size:9px!important;color:#4ade80!important;}

/* ── Barre d'évaluation ── */
#cm-eval{display:flex!important;align-items:center!important;gap:8px!important;padding:6px 12px 8px!important;border-top:1px solid rgba(255,255,255,.045)!important;}
#cm-eval-lbl{font-family:monospace!important;font-size:10px!important;font-weight:700!important;width:40px!important;flex-shrink:0!important;text-align:right!important;color:#94a3b8!important;}
#cm-eval-track{flex:1!important;height:4px!important;background:rgba(248,113,113,.22)!important;border-radius:2px!important;overflow:hidden!important;min-width:0!important;}
#cm-eval-bar{height:100%!important;width:50%!important;background:linear-gradient(90deg,#4ade80,#86efac)!important;border-radius:2px!important;transition:width .4s!important;}
`;
  document.head.appendChild(s);
}

function createPanel(){
  if(overlayEl)return;
  injectStyles();
  overlayEl=document.createElement('div');
  overlayEl.id='cm-panel';
  overlayEl.innerHTML=`
    <div id="cm-head">
      <div id="cm-head-top">
        <div class="cm-brand">
          <span class="cm-chess-ico">♟</span>
          <div class="cm-brand-txt">
            <div class="cm-name">Tempo</div>
            <div class="cm-stat" id="cm-stat">Chargement…</div>
          </div>
        </div>
        <div class="cm-head-actions">
          <button class="cm-btn" id="cm-btn-min" title="Réduire">─</button>
          <button class="cm-btn" id="cm-btn-pause" title="Pause">⏸</button>
          <button class="cm-btn" id="cm-btn-recalc" title="Recalculer">↺</button>
          <button class="cm-btn" id="cm-btn-close" title="Fermer">✕</button>
        </div>
      </div>
      <div id="cm-head-bot">
        <select id="cm-depth-sel" title="Profondeur">
          <option value="2">⚡ Rapide</option>
          <option value="3">⚙ Normal</option>
          <option value="4" selected>🧠 Fort</option>
          <option value="5">🔬 Expert</option>
        </select>
        <button id="cm-btn-color" title="Couleur joueur (Auto)">⚪ Auto</button>
      </div>
    </div>
    <div id="cm-body"><div class="cm-empty">En attente d'une partie…</div></div>
    <div id="cm-eval">
      <span id="cm-eval-lbl">0.00</span>
      <div id="cm-eval-track"><div id="cm-eval-bar"></div></div>
    </div>`;
  document.body.appendChild(overlayEl);

  // ── Boutons ──────────────────────────────────────
  document.getElementById('cm-btn-close').addEventListener('click', (e)=>{
    e.stopPropagation();
    panelHidden=true;
    overlayEl.style.setProperty('display','none','important');
  });

  document.getElementById('cm-btn-min').addEventListener('click', (e)=>{
    e.stopPropagation();
    panelMinimized=!panelMinimized;
    overlayEl.classList.toggle('minimized',panelMinimized);
    document.getElementById('cm-btn-min').textContent=panelMinimized?'□':'─';
    document.getElementById('cm-btn-min').title=panelMinimized?'Agrandir':'Réduire';
  });

  document.getElementById('cm-btn-recalc').addEventListener('click', (e)=>{
    e.stopPropagation();
    forceRecalibrate();
  });

  const colorStates=[null,'white','black'];
  const colorLabels=['⚪ Auto','♔ Blanc','♚ Noir'];
  const colorTitles=['Couleur joueur (Auto)','Vous jouez Blanc','Vous jouez Noir'];
  const colorClasses=['','white','black'];
  let colorIdx=0;
  document.getElementById('cm-btn-color').addEventListener('click',(e)=>{
    e.stopPropagation();
    colorIdx=(colorIdx+1)%3;
    manualColor=colorStates[colorIdx];
    const btn=document.getElementById('cm-btn-color');
    btn.textContent=colorLabels[colorIdx];
    btn.title=colorTitles[colorIdx];
    btn.className='cm-btn '+colorClasses[colorIdx];
    playerColor=manualColor||(isFlipped()?'black':'white');
    lastAnalysedFen=null;
    renderMoves(currentMoves,lastTurn);
  });

  document.getElementById('cm-btn-pause').addEventListener('click', (e)=>{
    e.stopPropagation();
    const btn=document.getElementById('cm-btn-pause');
    if(loopTimer){
      clearInterval(loopTimer);loopTimer=null;
      btn.textContent='▶';setStatus('En pause',false);clearSvg();
    }else{
      startLoop();btn.textContent='⏸';
    }
  });

  document.getElementById('cm-depth-sel').addEventListener('change',()=>{
    lastAnalysedFen=null;doAnalyse();
  });

  // ── Drag fluide avec requestAnimationFrame ───────
  const head=document.getElementById('cm-head');
  let drag=false,startX,startY,origLeft,origTop,rafId;

  head.addEventListener('mousedown',(e)=>{
    if(e.target.closest('button,select'))return;
    e.preventDefault();
    drag=true;
    startX=e.clientX;startY=e.clientY;
    const r=overlayEl.getBoundingClientRect();
    origLeft=r.left;origTop=r.top;
    overlayEl.style.setProperty('right','auto','important');
    overlayEl.style.setProperty('bottom','auto','important');
    overlayEl.style.setProperty('left',origLeft+'px','important');
    overlayEl.style.setProperty('top',origTop+'px','important');
    head.style.cursor='grabbing';
  });

  document.addEventListener('mousemove',(e)=>{
    if(!drag)return;
    cancelAnimationFrame(rafId);
    rafId=requestAnimationFrame(()=>{
      const nx=Math.max(0,Math.min(window.innerWidth-overlayEl.offsetWidth,origLeft+e.clientX-startX));
      const ny=Math.max(0,Math.min(window.innerHeight-overlayEl.offsetHeight,origTop+e.clientY-startY));
      overlayEl.style.setProperty('left',nx+'px','important');
      overlayEl.style.setProperty('top',ny+'px','important');
    });
  });

  document.addEventListener('mouseup',()=>{
    if(!drag)return;
    drag=false;head.style.cursor='grab';cancelAnimationFrame(rafId);
    // Sauvegarder la position pour la persistance entre pages
    try{
      const r=overlayEl.getBoundingClientRect();
      localStorage.setItem('cm-panel-pos',JSON.stringify({left:r.left,top:r.top}));
    }catch(e){}
  });

  // Restaurer la dernière position sauvegardée
  try{
    const saved=JSON.parse(localStorage.getItem('cm-panel-pos'));
    if(saved&&saved.left>=0&&saved.top>=0&&
       saved.left+288<=window.innerWidth&&saved.top+100<=window.innerHeight){
      overlayEl.style.setProperty('left',saved.left+'px','important');
      overlayEl.style.setProperty('top',saved.top+'px','important');
      overlayEl.style.setProperty('right','auto','important');
      overlayEl.style.setProperty('bottom','auto','important');
    }
  }catch(e){}
}

function setStatus(txt,ok=true){
  const el=document.getElementById('cm-stat');if(!el)return;
  el.textContent=txt;el.className='cm-stat'+(ok?' ok':'');
}

function updateEval(score){
  const bar=document.getElementById('cm-eval-bar'),lbl=document.getElementById('cm-eval-lbl');
  if(!bar)return;
  bar.style.width=((Math.max(-500,Math.min(500,score))+500)/1000*100)+'%';
  const d=(score/100).toFixed(2);
  lbl.textContent=score>0?'+'+d:d;
  lbl.style.color=score>50?'#4ade80':score<-50?'#f87171':'#94a3b8';
}

const RC=['#FFD700'];

const REVIEW_CLASS_INFO={
  best:       {label:'Meilleur coup',color:'#81B64C',icon:'★'},
  great_find: {label:'Excellent !',  color:'#749BBF',icon:'!!'},
  good:       {label:'Bon coup',     color:'#96BC4B',icon:'!'},
  book:       {label:'Théorique',    color:'#D5A47D',icon:'📖'},
  inaccuracy: {label:'Imprécision',  color:'#F0C15F',icon:'?!'},
  mistake:    {label:'Erreur',       color:'#FFA459',icon:'?'},
  blunder:    {label:'Gaffe !!',     color:'#FA412D',icon:'??'},
};

function renderMoves(moves,turn){
  const body=document.getElementById('cm-body');if(!body)return;

  // ── En-tête Review : classifications Stockfish de chess.com ──
  let reviewHtml='';
  if(reviewData&&reviewData.moves.length){
    const sel=reviewData.moves.find(m=>m.isSelected);
    const {summary}=reviewData;
    const fmt=(side,cls)=>{
      const n=summary[side][cls]||0;if(!n)return'';
      const info=REVIEW_CLASS_INFO[cls];
      return`<span class="cm-rc-item" style="color:${info.color}" title="${info.label}">${info.icon} ${n}</span>`;
    };
    const wRow=['blunder','mistake','inaccuracy','good','great_find','best'].map(c=>fmt('white',c)).filter(Boolean).join('');
    const bRow=['blunder','mistake','inaccuracy','good','great_find','best'].map(c=>fmt('black',c)).filter(Boolean).join('');
    let selHtml='';
    if(sel){
      const si=sel.info;
      if(si){
        selHtml=`<div class="cm-review-sel" style="border-color:${si.color}50;background:${si.color}12">
          <span class="cm-review-sel-icon" style="color:${si.color}">${si.icon}</span>
          <span class="cm-review-sel-san">${sel.san}</span>
          <span class="cm-review-sel-lbl" style="color:${si.color}">${si.label}</span>
        </div>`;
      }else{
        selHtml=`<div class="cm-review-sel">
          <span class="cm-review-sel-san">${sel.san}</span>
          <span class="cm-review-sel-lbl" style="color:#4ade80">✓ Correct</span>
        </div>`;
      }
    }
    reviewHtml=`<div class="cm-review-header">
      <div class="cm-review-badge">📊 Analyse Stockfish</div>
      ${selHtml}
      <div class="cm-review-summary">
        <div class="cm-review-side"><span class="cm-rs-lbl">♔</span><div class="cm-rc">${wRow||'<span class="cm-rc-ok">✓</span>'}</div></div>
        <div class="cm-review-side"><span class="cm-rs-lbl">♚</span><div class="cm-rc">${bRow||'<span class="cm-rc-ok">✓</span>'}</div></div>
      </div>
    </div>`;
  }

  // ── Analyse moteur Tempo ──
  if(!moves.length){body.innerHTML=reviewHtml+'<div class="cm-empty">Aucun coup légal</div>';return;}
  const onReview=isReviewPage();
  const mine=onReview||(turn===playerColor);
  let badgeClass,badgeText,badgeTip;
  if(onReview){
    badgeClass=turn==='white'?'wt':'bt';
    badgeText=turn==='white'?'♔ Analyse — Blanc joue':'♚ Analyse — Noir joue';
    badgeTip='Mode Review — analyse les deux camps';
  }else if(forcedTurn==='w'){
    badgeClass='wt locked';badgeText='🔒 ♔ Blanc joue';
    badgeTip='Verrouillé sur Blanc — cliquer pour Noir';
  }else if(forcedTurn==='b'){
    badgeClass='bt locked';badgeText='🔒 ♚ Noir joue';
    badgeTip='Verrouillé sur Noir — cliquer pour libérer';
  }else{
    badgeClass=mine?'my':'opp';
    badgeText=mine?'🟢 Votre tour':'⏳ Tour adverse';
    badgeTip='Cliquer : Auto → ♔ Blanc → ♚ Noir';
  }
  if(!mine){
    body.innerHTML=reviewHtml+`<div class="cm-badge ${badgeClass}" id="cm-turn-badge" title="${badgeTip}">${badgeText}</div>`;
  }else{
    body.innerHTML=reviewHtml+`
      <div class="cm-badge ${badgeClass}" id="cm-turn-badge" title="${badgeTip}">${badgeText}</div>
      ${moves.map((m,i)=>`
        <div class="cm-mv best${m.isMate?' mate':''}" data-i="${i}">
          <div class="cm-bar" style="background:#FFD700"></div>
          <div class="cm-info">
            <div class="cm-top">
              <span class="cm-rank-lbl" style="color:#FFD700">★ Meilleur coup</span>
              <span class="cm-san">${m.isMate?'♚ ':''}${m.san}</span>
            </div>
            <div class="cm-bot">
              <span class="cm-tag" style="color:${m.tag.color}">${m.tag.icon} ${m.tag.label}</span>
              <span class="cm-sc ${m.isMate?'m':m.score>50?'g':m.score<-50?'r':'n'}">${m.isMate?'M'+m.mateIn:(m.score>0?'+':'')+(m.score/100).toFixed(2)}</span>
            </div>
          </div>
        </div>`).join('')}`;
    body.querySelectorAll('.cm-mv').forEach(el=>{
      const i=+el.dataset.i;
      el.addEventListener('mouseenter',()=>drawOneArrow(moves[i]));
      el.addEventListener('mouseleave',()=>drawArrows(currentMoves));
    });
  }
  const badge=document.getElementById('cm-turn-badge');
  if(badge) badge.addEventListener('click',()=>{
    if(!forcedTurn)forcedTurn='w';
    else if(forcedTurn==='w')forcedTurn='b';
    else forcedTurn=null;
    lastAnalysedFen=null;
    doAnalyse();
  });
}

// ═══════════════════════════════════════════════════
// REVIEW PAGE — Parsing des classifications Stockfish chess.com
// ═══════════════════════════════════════════════════
function isReviewPage(){
  return !!(document.querySelector('.move-by-move-component')||
            document.querySelector('[class*="move-by-move"]'));
}

function parseReviewData(){
  const nodes=document.querySelectorAll('[data-node]');
  if(!nodes.length)return null;
  const moves=[],summary={white:{},black:{}};
  for(const node of nodes){
    const dn=node.getAttribute('data-node');
    if(!dn)continue;
    const ply=parseInt(dn.split('-')[1]);
    const isWhite=node.classList.contains('white-move');
    const hl=node.querySelector('.node-highlight-content');
    if(!hl)continue;
    const san=hl.textContent.trim();
    if(!san)continue;
    // Classification via l'id du <g> SVG dans l'icône d'annotation
    const svgG=node.querySelector('.node-annotation-icon svg g[id]');
    const cls=svgG?svgG.id:null;
    const isSelected=hl.classList.contains('selected');
    const info=cls?REVIEW_CLASS_INFO[cls]:null;
    moves.push({ply,isWhite,san,classification:cls,info,isSelected});
    if(cls){
      const side=isWhite?'white':'black';
      summary[side][cls]=(summary[side][cls]||0)+1;
    }
  }
  return moves.length?{moves,summary}:null;
}

function watchReview(){
  let t;
  const refresh=()=>{
    clearTimeout(t);
    t=setTimeout(()=>{
      reviewData=isReviewPage()?parseReviewData():null;
      renderMoves(currentMoves,lastTurn);
    },80);
  };
  const attachObs=(root)=>{
    if(root._cmRevWatched)return;
    root._cmRevWatched=true;
    // Observer les changements de classe (ajout/retrait de 'selected')
    new MutationObserver(muts=>{
      if(muts.some(m=>m.type==='attributes'&&m.attributeName==='class'))refresh();
    }).observe(root,{attributes:true,attributeFilter:['class'],subtree:true});
    // Observer aussi les ajouts de nœuds (partie en cours de chargement)
    new MutationObserver(()=>refresh()).observe(root,{childList:true,subtree:true});
    refresh();
  };
  const find=()=>{
    const c=document.querySelector('.move-by-move-move-list-container')||
              document.querySelector('wc-move-list')||
              document.querySelector('[class*="move-by-move"]');
    if(c)attachObs(c);
  };
  find();
  new MutationObserver(()=>find()).observe(document.body,{childList:true,subtree:false});
}

// ═══════════════════════════════════════════════════
// ANALYSE — analyse TOUTE position, chaque coup
// ═══════════════════════════════════════════════════
function doAnalyse(){
  if(!workerReady||isAnalyzing)return;
  const fen=extractFEN();
  if(!fen)return;

  detectColor();
  lastTurn=fen.split(' ')[1]==='w'?'white':'black';

  if(fen===lastAnalysedFen)return;

  // Nouvelle partie → re-détecter la couleur
  const posPart=fen.split(' ')[0];
  if(posPart==='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'&&!manualColor)lockedPlayerColor=null;

  positionHistory.push(fen);
  if(positionHistory.length>40)positionHistory.shift();

  lastAnalysedFen=fen;
  isAnalyzing=true;
  pendingId++;

  setStatus('Calcul…',true);
  clearTimeout(analyseTimeout);
  analyseTimeout=setTimeout(()=>{
    if(isAnalyzing){
      isAnalyzing=false;lastAnalysedFen=null;
      setStatus('Timeout — clic ↺',false);
    }
  },25000);

  const baseDepth=+(document.getElementById('cm-depth-sel')?.value||4);
  // En finale (pas de dame) → +1 profondeur, moins de pièces = calcul rapide quand même
  const pos=fen.split(' ')[0];
  const isEndgame=!pos.includes('Q')&&!pos.includes('q');
  const depth=isEndgame?Math.min(baseDepth+1,6):baseDepth;
  worker.postMessage({fen,depth,id:pendingId,gameHistory:positionHistory});
}

function forceRecalibrate(){
  isAnalyzing=false;
  lastAnalysedFen=null;
  lastValidMap=null;
  forcedTurn=null;
  lastPosPart=null;
  positionHistory=[];
  if(!manualColor){lockedPlayerColor=null;colorDetectCount=0;lastColorDetect=null;}
  clearTimeout(analyseTimeout);
  pendingId++;
  clearSvg();

  const btn=document.getElementById('cm-btn-recalc');
  if(btn){
    btn.style.transition='transform 0.5s ease';
    btn.style.transform='rotate(360deg)';
    setTimeout(()=>{btn.style.transform='';btn.style.transition='';},500);
  }
  setStatus('Recalibrage…',false);
  setTimeout(doAnalyse,100);
}

function startLoop(){
  if(loopTimer)clearInterval(loopTimer);
  loopTimer=setInterval(()=>{detectColor();doAnalyse();},300);
  detectColor();doAnalyse();
}

// ═══════════════════════════════════════════════════
// OBSERVER — ciblé sur le board uniquement
// ═══════════════════════════════════════════════════
function observeDOM(){
  let t;
  const trigger=(delay=250)=>{clearTimeout(t);t=setTimeout(()=>{detectColor();doAnalyse();},delay);};

  const observeRoot=(root,shallow=false)=>{
    // Ajout/suppression de pièces
    new MutationObserver(mutations=>{
      const ok=mutations.some(m=>[...m.addedNodes,...m.removedNodes].some(n=>
        n.nodeType===1&&!String(n.id||'').startsWith('cm')&&
        (String(n.className||'').includes('piece')||String(n.nodeName).includes('piece'))
      ));
      if(ok)trigger(60);
    }).observe(root,{childList:true,subtree:!shallow});

    // Changement de classe sur une pièce (chess.com déplace via class square-XX)
    new MutationObserver(mutations=>{
      const ok=mutations.some(m=>
        !String(m.target.id||'').startsWith('cm')&&
        String(m.target.className||'').includes('piece')
      );
      if(ok)trigger(60);
    }).observe(root,{attributes:true,attributeFilter:['class'],subtree:!shallow});
  };

  const watchBoard=()=>{
    const boardEl=getBoard();if(!boardEl)return false;

    // Observer le DOM standard
    observeRoot(boardEl);

    // Observer le shadow DOM si présent (Mac / chess.com récent)
    if(boardEl.shadowRoot)observeRoot(boardEl.shadowRoot);

    // Attributs du board : tour + détecter les changements d'orientation
    new MutationObserver((muts)=>{
      // Si chess.com set/modifie l'attribut flipped ou orientation → invalider le verrou couleur
      const orientChanged=muts.some(m=>
        m.attributeName==='flipped'||m.attributeName==='orientation'||
        m.attributeName==='side'||m.attributeName==='data-orientation'
      );
      if(orientChanged&&!manualColor){
        lockedPlayerColor=null;colorDetectCount=0;lastColorDetect=null;
      }
      trigger(80);
    }).observe(boardEl,{
      attributes:true,
      attributeFilter:['class','flipped','data-turn','turn','fen','data-fen','orientation','side','data-orientation']
    });
    return true;
  };

  if(!watchBoard()){
    const wait=new MutationObserver(()=>{if(watchBoard())wait.disconnect();});
    wait.observe(document.body,{childList:true,subtree:true});
  }

  // Surveiller la liste des coups pour détecter les changements de tour
  const watchMoveList=()=>{
    for(const sel of[
      '.move-list','.vertical-move-list','.moves-component',
      '[class*="move-list"]','[class*="moves"]'
    ]){
      const ml=document.querySelector(sel);
      if(ml&&!ml._cmWatched){
        ml._cmWatched=true;
        new MutationObserver(()=>trigger(100)).observe(ml,{childList:true,subtree:true,attributes:true,attributeFilter:['class','data-ply']});
      }
    }
  };
  watchMoveList();
  // Retry si la move-list n'est pas encore dans le DOM
  new MutationObserver(()=>watchMoveList()).observe(document.body,{childList:true,subtree:false});
}

chrome.runtime.onMessage.addListener(msg=>{
  if(msg.type==='TOGGLE_PANEL'&&overlayEl){
    panelHidden=!panelHidden;
    overlayEl.style.setProperty('display',panelHidden?'none':'flex','important');
    // Recalibrage automatique à chaque réouverture (partie déjà en cours)
    if(!panelHidden)forceRecalibrate();
  }
  if(msg.type==='ANALYZE_NOW')forceRecalibrate();
});

// ═══════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════
function init(){
  createPanel();
  initWorker();
  observeDOM();
  watchReview();
  startLoop();
  console.log('[Tempo v1.0] ✓');
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
else setTimeout(init,0);
