(function(){
  if(window._cmBridgeRunning)return;
  window._cmBridgeRunning=true;
  console.log('[CM BRIDGE] Démarrage du bridge page-context');

  function findGame(){
    // 1. window.game
    if(window.game){
      const f=getFen(window.game);
      if(f){console.log('[CM BRIDGE] game trouvé: window.game, fen=',f);return window.game;}
      else console.log('[CM BRIDGE] window.game existe mais pas de FEN, keys=',Object.keys(window.game).slice(0,10));
    } else {
      console.log('[CM BRIDGE] window.game = undefined');
    }

    // 2. chess-board element properties
    const cb=document.querySelector('chess-board');
    console.log('[CM BRIDGE] <chess-board> element:', cb ? 'trouvé' : 'absent');
    if(cb){
      const jsKeys=[];
      for(const p of ['game','_game','controller','_controller','chessboard','gameSetup','liveGame','_board','board']){
        const g=cb[p];
        if(g!==undefined){
          jsKeys.push(p);
          const f=getFen(g);
          if(f){console.log('[CM BRIDGE] game trouvé: chess-board.'+p+', fen=',f);return g;}
        }
      }
      console.log('[CM BRIDGE] props JS testées sur chess-board:', jsKeys.length?jsKeys:'aucune trouvée');
      console.log('[CM BRIDGE] attributs chess-board:', [...cb.attributes].map(a=>a.name+'='+a.value.slice(0,30)));
    }

    // 3. Autres globaux
    const tried=[];
    for(const n of ['chessboard','gameSetup','liveGame','ChessboardController','gameController','liveController']){
      const g=window[n];
      if(g!==undefined){
        tried.push(n);
        const f=getFen(g);
        if(f){console.log('[CM BRIDGE] game trouvé: window.'+n+', fen=',f);return g;}
      }
    }
    console.log('[CM BRIDGE] globals testés:', tried.length?tried:'aucun');

    // 4. Scan brute-force de toutes les propriétés window
    console.log('[CM BRIDGE] scan brute-force window...');
    const candidates=[];
    for(const key of Object.keys(window)){
      try{
        const g=window[key];
        if(g&&typeof g==='object'&&!Array.isArray(g)){
          const f=getFen(g);
          if(f)candidates.push({key,fen:f});
        }
      }catch(e){}
    }
    if(candidates.length){
      console.log('[CM BRIDGE] candidats trouvés par scan:',JSON.stringify(candidates.map(c=>({key:c.key,fen:c.fen.slice(0,30)}))));
      return window[candidates[0].key];
    }
    console.warn('[CM BRIDGE] aucun game object avec FEN trouvé nulle part');
    return null;
  }

  function getFen(g){
    if(!g||typeof g!=='object')return null;
    if(typeof g.fen==='string'&&g.fen.includes('/'))return g.fen;
    for(const m of['getFEN','getFen','getPosition','getCurrentFen','fen']){
      if(typeof g[m]==='function'){
        try{const r=g[m]();if(r&&typeof r==='string'&&r.includes('/'))return r;}catch(e){}
      }
    }
    return null;
  }

  function norm(v,vals){
    if(v==null)return false;
    return vals.some(x=>v===x||String(v).toLowerCase()===x);
  }

  let _registeredOn=null;
  let _dispatchCount=0;

  function dispatch(){
    try{
      const g=findGame();
      if(!g){console.log('[CM BRIDGE] dispatch: aucun game object trouvé');return;}

      const fen=getFen(g);
      if(!fen){console.log('[CM BRIDGE] dispatch: game trouvé mais FEN null');return;}

      const rawTurn=typeof g.getTurn==='function'?g.getTurn():undefined;
      const turn=norm(rawTurn,['white','w'])?'w':norm(rawTurn,['black','b'])?'b':null;

      const rawAs=typeof g.getPlayingAs==='function'?g.getPlayingAs():undefined;
      const playingAs=norm(rawAs,['white'])?'white':norm(rawAs,['black'])?'black':null;

      let historyFENs=[];
      try{
        const h=typeof g.getHistoryFENs==='function'?g.getHistoryFENs(false):[];
        if(Array.isArray(h))historyFENs=h;
      }catch(e){}

      _dispatchCount++;
      console.log('[CM BRIDGE] dispatch #'+_dispatchCount+' fen='+fen.slice(0,40)+' turn='+turn+' playingAs='+playingAs+' history='+historyFENs.length);

      document.dispatchEvent(new CustomEvent('cm-fen-bridge',{
        detail:{fen,turn,playingAs,historyFENs}
      }));

      if(_registeredOn!==g&&typeof g.on==='function'){
        _registeredOn=g;
        for(const ev of['move','game','load','position','game:loaded','game:move']){
          try{g.on(ev,()=>{console.log('[CM BRIDGE] event natif:',ev);dispatch();});}catch(e){}
        }
        console.log('[CM BRIDGE] souscrit aux événements natifs chess.com');
      }
    }catch(e){console.error('[CM BRIDGE] erreur dispatch:',e);}
  }

  // Polling rapide au démarrage
  let fastCount=0;
  const fastTimer=setInterval(()=>{
    const g=findGame();
    if(g){
      const f=getFen(g);
      if(f){dispatch();clearInterval(fastTimer);console.log('[CM BRIDGE] game trouvé après',fastCount,'tentatives');return;}
    }
    if(++fastCount>=40){
      clearInterval(fastTimer);
      console.warn('[CM BRIDGE] game object introuvable après 10s — abandon du fast poll');
    }
  },250);

  // Polling normal
  let _last=null;
  setInterval(()=>{
    try{
      const g=findGame();if(!g)return;
      const f=getFen(g);
      if(f&&f!==_last){_last=f;dispatch();}
    }catch(e){}
  },400);

  setTimeout(dispatch,600);
  setTimeout(dispatch,2000);

  console.log('[CM BRIDGE] init complet, polling démarré');
})();
