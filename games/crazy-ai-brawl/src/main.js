"use strict";

(() => {
  const byId = (id) => document.getElementById(id);
  const Screen = Object.freeze({ Menu: "menu", Single: "single-menu", Lobby: "lobby", Stage: "stage-screen", Battle: "battle" });
  const Mode=Object.freeze({Quick:"quick",Duel:"duel",Versus:"versus",Practice:"practice",Endurance:"endurance",Tutorial:"tutorial"});
  const Action = Object.freeze({ Left:"left", Right:"right", Jump:"jump", Down:"down", Jab:"jab", Special:"special", Shield:"shield" });
  const Bindings = Object.freeze([
    {action:Action.Left,label:"左移",keys:[["KeyA"],["ArrowLeft"],["KeyF"],["Digit4"]]},
    {action:Action.Right,label:"右移",keys:[["KeyD"],["ArrowRight"],["KeyH"],["Digit6"]]},
    {action:Action.Jump,label:"跳跃",keys:[["KeyW"],["ArrowUp"],["KeyT"],["Digit8"]]},
    {action:Action.Down,label:"下蹲 / 下落",keys:[["KeyS"],["ArrowDown"],["KeyG"],["Digit5"]]},
    {action:Action.Jab,label:"普攻",keys:[["KeyJ"],["Numpad0","Comma"],["KeyU"],["Digit1"]]},
    {action:Action.Special,label:"特技",keys:[["KeyK"],["Numpad1","Period"],["KeyI"],["Digit2"]]},
    {action:Action.Shield,label:"防御",keys:[["ShiftLeft","ShiftRight"],["Numpad2","Slash"],["KeyO"],["Digit3"]]},
  ]);
  const SeatCount=Arena.SeatColors.length;
  const KeyChoices=[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].filter(letter=>letter!=="P").map(letter=>"Key"+letter).concat(
    Array.from({length:10},(_,i)=>"Digit"+i),Array.from({length:10},(_,i)=>"Numpad"+i),
    ["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","ShiftLeft","ShiftRight","Space","Comma","Period","Slash","Semicolon","BracketLeft","BracketRight"]);
  const KeyNames={ArrowLeft:"←",ArrowRight:"→",ArrowUp:"↑",ArrowDown:"↓",ShiftLeft:"左 Shift",ShiftRight:"右 Shift",
    Space:"空格",Comma:",",Period:".",Slash:"/",Semicolon:";",BracketLeft:"[",BracketRight:"]"};
  const SettingsKey="crazy-ai-brawl.settings";
  const settings=readSettings();
  let SeatKeys=[];
  let GameCodes=new Set();
  const JumpChordMs=62;
  const pendingJumps=Array(SeatCount).fill(null);
  const Layouts = Object.freeze({
    [Mode.Quick]: { humans:1, total:4, configurable:true, back:Screen.Single },
    [Mode.Duel]: { humans:1, total:2, configurable:false, back:Screen.Single },
    [Mode.Versus]: { humans:2, total:4, configurable:true, back:Screen.Menu },
    [Mode.Practice]: {humans:1,total:2,configurable:false,back:Screen.Menu},
    [Mode.Endurance]: {humans:1,total:1,configurable:false,back:Screen.Single},
    [Mode.Tutorial]: {humans:1,total:2,configurable:false,back:Screen.Menu},
  });
  const StepSeconds = 1/120;
  const held = new Set(), pressed = new Set(), chorded = new Set();
  const roster = byId("roster");
  const coinDock = byId("pick-coins");
  const slotArea = byId("slots");
  const fighterCount = byId("fighter-count");
  const stocks=byId("stocks");
  const humansSelect=byId("human-count");
  const duration=byId("duration");
  const ruleSelect=byId("rule");
  const itemFrequency=byId("item-frequency");
  const battleStatus=byId("battle-status");
  const resultStats=byId("result-stats");
  const canvas = byId("arena");
  const stageNext = byId("stage-next");
  const overlay = byId("match-overlay");
  const pauseButton = byId("pause");
  const resumeButton = byId("resume");
  const rematchButton = byId("rematch");
  const touchControls = byId("touch-controls");
  const rosterRows = [];
  const stageRows = [];
  const hudRows = [];
  const icons = new Map();
  const fighterLookup = new Map(Arena.Fighters.map(fighter=>[fighter.id,fighter]));

  let activePanel = Screen.Menu;
  let mode = Mode.Quick;
  let slots=[];
  let humanCount=1;
  let runningStage;
  let lesson;
  let activeSlot = 0;
  let draggedSlot = null;
  let selectedStage = Arena.Stages[0];
  let match;
  let drawBattle;
  let paused = false;
  let frame = 0;
  let lastFrameTime = 0;
  let accumulator = 0;
  let sound;
  let muted=!!settings.muted;

  function readSettings(){
    try{return JSON.parse(localStorage.getItem(SettingsKey))??{};}catch{return {};}
  }

  function saveSettings(){
    try{localStorage.setItem(SettingsKey,JSON.stringify(settings));}catch{/* 浏览器禁用本地存储时保留本次会话设置。 */}
  }

  function keyName(code){
    if(code.startsWith("Numpad")) return "小键盘 "+code.slice(6);
    return KeyNames[code]??code.replace(/^(Key|Digit)/,"");
  }

  function loadKeys(){
    const primary=Array.from({length:SeatCount},(_,seat)=>Object.fromEntries(Bindings.map(({action,keys})=>{
      const saved=settings.keys?.[seat]?.[action];
      return [action,KeyChoices.includes(saved)?saved:keys[seat][0]];
    })));
    const used=new Set(primary.flatMap(Object.values));
    SeatKeys=primary.map((table,seat)=>Object.fromEntries(Bindings.map(({action,keys})=>{
      const code=table[action];
      const alternatives=code===keys[seat][0]?keys[seat].slice(1).filter(key=>!used.has(key)):[];
      return [action,[code,...alternatives]];
    })));
    GameCodes=new Set(SeatKeys.flatMap(table=>Object.values(table).flat()));
  }

  function formatTime(seconds){
    const whole=Math.max(0,Math.floor(seconds));
    return Math.floor(whole/60)+":"+String(whole%60).padStart(2,"0");
  }

  function element(tag, className = "", text = "") {
    const node = document.createElement(tag);
    if (className) node.className = className;
    node.textContent = text;
    return node;
  }

  function option(value, label) {
    const node = element("option","",label);
    node.value = value;
    return node;
  }

  function showPanel(screen, focusId) {
    for (const key of Object.values(Screen)) byId(key).hidden = key !== screen;
    activePanel = screen;
    window.scrollTo(0,0);
    if (focusId) byId(focusId).focus({ preventScroll:true });
  }

  function slotLabel(slot,index) {
    if (slot.seat) return slot.seat+"P";
    return mode===Mode.Practice||mode===Mode.Tutorial ? "陪练" : "CPU "+(index+1-humanCount);
  }

  // 默认电脑自动避开已定阵容，玩家指定的重复角色仍可用于同角色对战。
  function pickDefaultBots() {
    const taken = new Set(slots.filter(slot=>slot.seat || slot.custom).map(slot=>slot.fighterId));
    for (const slot of slots) {
      if (slot.seat || slot.custom) continue;
      if (!slot.fighterId || taken.has(slot.fighterId)) {
        const distinct = Arena.Fighters.find(fighter=>!taken.has(fighter.id));
        if (distinct) slot.fighterId = distinct.id;
      }
      taken.add(slot.fighterId);
    }
  }

  function configureSlots(total) {
    const prior=slots;
    slots=Array.from({length:total},(_,index)=>{
      const seat=index<humanCount?index+1:0;
      if(prior[index]?.seat===seat) return prior[index];
      const cpu=Arena.Fighters[(index+1)%Arena.Fighters.length];
      return {seat,fighterId:seat?"":cpu.id,level:7,custom:false};
    });
    activeSlot = Math.min(activeSlot,slots.length-1);
    pickDefaultBots();
    renderSlots();
  }

  function enterMode(chosenMode) {
    mode = chosenMode;
    const layout = Layouts[mode];
    slots=[];
    activeSlot=0;
    humanCount=layout.humans;
    humansSelect.value=String(humanCount);
    humansSelect.parentElement.hidden=mode!==Mode.Versus;
    fighterCount.value=String(layout.total);
    [...fighterCount.options].forEach(entry=>entry.disabled=Number(entry.value)<humanCount);
    fighterCount.parentElement.hidden=!layout.configurable;
    syncRules();
    configureSlots(layout.total);
    showPanel(Screen.Lobby);
    coinDock.querySelector("button")?.focus({ preventScroll:true });
  }

  function syncRules(){
    const normal=mode===Mode.Quick||mode===Mode.Duel||mode===Mode.Versus;
    const timed=normal&&ruleSelect.value===Arena.Rule.Time;
    ruleSelect.parentElement.hidden=!normal;
    stocks.parentElement.hidden=mode===Mode.Practice||mode===Mode.Tutorial||timed;
    duration.parentElement.hidden=!timed;
    itemFrequency.parentElement.hidden=mode===Mode.Practice||mode===Mode.Tutorial;
  }

  function pickHumans(){
    humanCount=Number(humansSelect.value);
    [...fighterCount.options].forEach(entry=>entry.disabled=Number(entry.value)<humanCount);
    fighterCount.value=String(Math.max(humanCount,Number(fighterCount.value)));
    configureSlots(Number(fighterCount.value));
  }

  function chooseFighter(fighterId, index) {
    if (!slots[index]) return;
    slots[index].fighterId = fighterId;
    slots[index].custom = true;
    pickDefaultBots();
    const pending = slots.findIndex((slot)=>slot.seat>0 && !slot.fighterId);
    activeSlot = pending >= 0 ? pending : index;
    byId("selection-status").textContent = slotLabel(slots[index], index) + " 已选择 " + fighterLookup.get(fighterId).name;
    renderSlots();
  }

  function describeRoster() {
    const selected = slots[activeSlot];
    const seat = slotLabel(selected, activeSlot);
    for (const {fighter, tile, chips} of rosterRows) {
      const markers = slots.flatMap((slot,index)=>slot.fighterId===fighter.id ? [{slot,index}] : []);
      chips.replaceChildren();
      for (const {slot,index} of markers) {
        const mark = element("span","",slot.seat ? slot.seat+"P" : "C"+(index+1-humanCount));
        mark.style.setProperty("--seat-color",Arena.SeatColors[index]);
        chips.append(mark);
      }
      tile.setAttribute("aria-label",seat + "选择 " + fighter.name + "，" + fighter.skill + "，" + fighter.upSkill);
      tile.setAttribute("aria-pressed",String(selected.fighterId === fighter.id));
    }
    stageNext.disabled = slots.some(slot=>!slot.fighterId);
  }

  function markActiveSlot() {
    for (const [index,token] of [...coinDock.children].entries()) token.setAttribute("aria-pressed", String(index===activeSlot));
    for (const [index,card] of [...slotArea.children].entries()) card.dataset.current = String(index===activeSlot);
    describeRoster();
  }

  function renderSlots() {
    coinDock.replaceChildren();
    slotArea.replaceChildren();
    for (const [index, slot] of slots.entries()) {
      const name = slotLabel(slot,index);
      const color = Arena.SeatColors[index];
      const token = element("button","coin",name);
      token.type = "button";
      token.draggable = true;
      token.style.setProperty("--seat-color",color);
      token.setAttribute("aria-label","为 " + name + " 选人");
      token.addEventListener("click",()=>{
        activeSlot = index;
        markActiveSlot();
      });
      token.addEventListener("dragstart",event=>{
        activeSlot = draggedSlot = index;
        event.dataTransfer.effectAllowed = "copy";
        event.dataTransfer.setData("text/plain",String(index));
        markActiveSlot();
      });
      token.addEventListener("dragend",()=>{
        draggedSlot = null;
        rosterRows.forEach(({tile})=>delete tile.dataset.drop);
      });
      coinDock.append(token);

      const slotCard = element("article");
      slotCard.style.setProperty("--seat-color",color);
      const header = element("div","slot-head");
      header.append(element("span","slot-seat",name));
      if (!slot.seat && mode !== Mode.Practice) {
        const label = element("label","","等级");
        const level = element("select","select select-xs difficulty");
        level.setAttribute("aria-label",name+" 难度");
        for (let n=1;n<=20;n++) level.append(option(n,String(n)));
        level.value = slot.level;
        level.addEventListener("change",()=> { slot.level=Number(level.value); });
        label.append(level);
        header.append(label);
      }
      const picked = element("div","slot-picked");
      if (slot.fighterId) {
        const image = element("img");
        image.src = icons.get(slot.fighterId);
        image.alt = "";
        picked.append(image,element("strong","",fighterLookup.get(slot.fighterId).name));
      } else {
        picked.append(element("span","unpicked","待选"));
      }
      slotCard.append(header,picked);
      slotArea.append(slotCard);
    }
    markActiveSlot();
  }

  function populateRoster() {
    for (const fighter of Arena.Fighters) {
      icons.set(fighter.id,BrawlerArt.portrait(fighter));
      const tile = element("button","card");
      tile.type = "button";
      tile.dataset.fighter = fighter.id;
      tile.style.setProperty("--fighter",fighter.color);
      const img = element("img");
      img.src = StationArt.spriteFor(fighter.id).url;
      img.alt = "";
      img.draggable=false;
      const chips = element("span","coin-stack");
      chips.setAttribute("aria-hidden","true");
      const copy = element("span","card-body");
      copy.append(element("span","card-title",fighter.name),element("small","",fighter.skill+" · ↑ "+fighter.upSkill));
      tile.append(img,chips,copy);
      tile.addEventListener("click",()=>chooseFighter(fighter.id,activeSlot));
      tile.addEventListener("dragover",event=>{
        if (draggedSlot===null) return;
        event.preventDefault();
        event.dataTransfer.dropEffect="copy";
        tile.dataset.drop="true";
      });
      tile.addEventListener("dragleave",event=>{
        if (!tile.contains(event.relatedTarget)) delete tile.dataset.drop;
      });
      tile.addEventListener("drop",event=>{
        if (draggedSlot===null) return;
        event.preventDefault();
        chooseFighter(fighter.id,draggedSlot);
        draggedSlot = null;
        delete tile.dataset.drop;
      });
      roster.append(tile);
      rosterRows.push({fighter,tile,chips});
    }
    for (const id of ["single","versus","training","tutorial"]) byId(id).disabled = false;
  }

  function createStages() {
    for (const stage of Arena.Stages) {
      const tile = element("button");
      tile.type="button";
      tile.dataset.stage=stage.id;
      const thumb = element("canvas");
      thumb.width=420;
      thumb.height=214;
      thumb.setAttribute("aria-hidden","true");
      StationArt.paintStage(thumb,stage);
      tile.append(thumb,element("strong","",stage.name));
      tile.addEventListener("click",()=>{
        selectedStage=stage;
        stageRows.forEach(({stage:entry,tile:row})=>row.setAttribute("aria-pressed",String(entry===selectedStage)));
      });
      tile.setAttribute("aria-pressed",String(stage===selectedStage));
      byId("stages").append(tile);
      stageRows.push({stage,tile});
    }
  }

  function updateBindingsTable() {
    byId("control-rows").replaceChildren();
    for (const {label,action} of Bindings) {
      const row = element("tr");
      const heading = element("th","",label);
      heading.scope="row";
      row.append(heading);
      for(const table of SeatKeys){
        const cell=element("td");
        cell.append(element("kbd","kbd",keyName(table[action][0])));
        row.append(cell);
      }
      byId("control-rows").append(row);
    }
    byId("move-rows").replaceChildren();
    for (const {name,reference,skill,upSkill} of Arena.Fighters) {
      const row = element("tr");
      const heading = element("th","",name);
      heading.scope="row";
      row.append(heading,element("td","",reference),element("td","",skill),element("td","",upSkill));
      byId("move-rows").append(row);
    }
  }

  function drawKeySettings(){
    const seat=Number(byId("keyboard-seat").value);
    const container=byId("key-fields");
    container.replaceChildren();
    const primary=SeatKeys.map(table=>Object.fromEntries(Bindings.map(({action})=>[action,table[action][0]])));
    for(const {label,action} of Bindings){
      const labelNode=element("label","",label);
      const select=element("select","select select-sm");
      select.setAttribute("aria-label",(seat+1)+"P "+label);
      const used=new Set(primary.flatMap((table,index)=>Object.entries(table).filter(([key])=>index!==seat||key!==action).map(([,code])=>code)));
      for(const code of KeyChoices){
        const entry=option(code,keyName(code));
        entry.disabled=used.has(code);
        select.append(entry);
      }
      select.value=primary[seat][action];
      select.addEventListener("change",()=>{
        primary[seat][action]=select.value;
        settings.keys=primary;
        saveSettings();
        loadKeys();
        updateBindingsTable();
        drawKeySettings();
        container.querySelectorAll("select")[Bindings.findIndex(row=>row.action===action)]?.focus({preventScroll:true});
      });
      labelNode.append(select);
      container.append(labelNode);
    }
  }

  function clearInput() {
    held.clear();
    pressed.clear();
    chorded.clear();
    pendingJumps.fill(null);
  }

  function hold(code) {
    if (!held.has(code)) {
      pressed.add(code);
      const now = performance.now();
      SeatKeys.forEach((keys,seat)=>{
        if (keys[Action.Jump].includes(code)) pendingJumps[seat] = now;
        const pending = pendingJumps[seat];
        const attack = keys[Action.Jab].includes(code) || keys[Action.Special].includes(code);
        // 在按键事件发生时认定组合键，确保两个键在同一帧内抬起也能触发。
        if (attack && pending !== null && now - pending < JumpChordMs && keys[Action.Jump].some(key=>held.has(key))) {
          chorded.add(code);
          pendingJumps[seat] = null;
        }
      });
    }
    held.add(code);
  }

  function commandFor(keys, seat) {
    const down = (action)=>keys[action].some(code=>held.has(code));
    const tapped = (action)=>keys[action].some(code=>pressed.has(code));
    const pending = pendingJumps[seat];
    const jab = tapped(Action.Jab), special = tapped(Action.Special);
    const waiting = pending !== null && down(Action.Jump) && performance.now() - pending < JumpChordMs;
    const up = keys[Action.Jab].some(code=>chorded.has(code)) || keys[Action.Special].some(code=>chorded.has(code));
    const jump = pending !== null && !waiting;
    if (jump) pendingJumps[seat] = null;
    return {
      direction:Number(down(Action.Right)||tapped(Action.Right))-Number(down(Action.Left)||tapped(Action.Left)),
      up,down:down(Action.Down),
      jump,jab,special,shield:down(Action.Shield),
      dodge:tapped(Action.Left)||tapped(Action.Right)||tapped(Action.Shield),
    };
  }

  function setupTouch() {
    const inputs = [["←",Action.Left],["→",Action.Right],["↓",Action.Down],["跳",Action.Jump],
      ["攻",Action.Jab],["技",Action.Special],["防",Action.Shield]];
    for (const [glyph,action] of inputs) {
      const bind = Bindings.find(entry=>entry.action===action);
      const code=()=>SeatKeys[0][action][0];
      const button = element("button","btn btn-sm",glyph);
      button.type="button";
      button.setAttribute("aria-label",bind.label);
      button.addEventListener("pointerdown",event=>{
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        hold(code());
      });
      for (const name of ["pointerup","pointercancel","lostpointercapture"]) {
        button.addEventListener(name,()=>held.delete(code()));
      }
      touchControls.append(button);
    }
  }

  function makeHud() {
    const hud = byId("hud");
    hudRows.length=0;
    hud.replaceChildren();
    for(const fighter of match.fighters){
      const {index,model}=fighter;
      const article=element("article");
      article.style.setProperty("--seat-color",Arena.SeatColors[index]);
      const life=element("span","stocks");
      const meter=element("div","meter");
      const portrait=element("img");
      portrait.src=icons.get(model.id);
      portrait.alt="";
      const score=element("b");
      meter.append(portrait,score);
      article.append(life,meter,element("span","seat-label",slotLabel(fighter,index)));
      hud.append(article);
      hudRows.push({article,life,score,portrait,fighterId:model.id,lastStocks:-1,lastDamage:-1});
    }
    touchControls.hidden=humanCount!==1;
  }

  function updateHud(){
    const timed=match.rule===Arena.Rule.Time;
    const endless=match.rule===Arena.Rule.Endurance;
    battleStatus.hidden=!timed&&!endless;
    const status=endless?"击破 "+match.defeated:timed?(match.duration?formatTime(Math.ceil(match.duration-match.clock)):formatTime(match.clock)):"";
    if(battleStatus.textContent!==status) battleStatus.textContent=status;
    match.fighters.forEach((fighter,index)=>{
      const {stocks,damage,respawn}=fighter;
      const row=hudRows[index];
      if(row.fighterId!==fighter.model.id){
        row.fighterId=fighter.model.id;
        row.portrait.src=icons.get(row.fighterId);
      }
      if (stocks!==row.lastStocks) {
        const unlimited=match.practice||timed;
        row.life.textContent=unlimited?"∞":stocks===0?"出局":stocks>7?"×"+stocks:"◆".repeat(stocks);
        row.life.setAttribute("aria-label",unlimited?"无限生命":stocks?"剩余 "+stocks+" 条命":"出局");
        row.article.dataset.out=String(stocks===0);
        row.lastStocks=stocks;
      }
      const value=respawn>0 && stocks>0 ? 0 : Math.round(damage);
      if (value!==row.lastDamage) {
        row.score.textContent=value+"%";
        row.score.style.setProperty("--damage",value>=120 ? "#ff9a79" : value>=60 ? "#ffda84" : "");
        row.lastDamage=value;
      }
    });
  }

  function startSound() {
    if (muted || !window.AudioContext) return;
    sound ??= new AudioContext();
    if (sound.state==="suspended") sound.resume().catch(()=>{});
  }

  const soundShapes = new Map([
    [Arena.Effect.Hit,[234,65,.087,"triangle",.078]],
    [Arena.Effect.Block,[480,197,.077,"square",.032]],
    [Arena.Effect.KO,[196,40,.25,"triangle",.13]],
    [Arena.Effect.Cast,[141,75,.07,"triangle",.026]],
    [Arena.Effect.Pickup,[410,856,.19,"sine",.070]],
    [Arena.Effect.Drop,[605,347,.22,"sine",.058]],
    [Arena.Effect.Explode,[270,58,.23,"triangle",.10]],
    [Arena.Effect.Dodge,[250,150,.12,"triangle",.045]],
    [Arena.Effect.Toss,[350,210,.09,"triangle",.045]],
    [Arena.Effect.Wave,[380,690,.16,"triangle",.055]],
    [Arena.Effect.Count,[333,330,.105,"square",.027]],
    [Arena.Effect.Go,[660,524,.21,"triangle",.068]],
  ]);

  function playEffect(event) {
    if (muted || sound?.state!=="running" || !soundShapes.has(event.kind)) return;
    const [start,end,length,type,volume]=soundShapes.get(event.kind);
    const oscillator=sound.createOscillator();
    const gain=sound.createGain();
    const time=sound.currentTime;
    oscillator.type=type;
    oscillator.frequency.setValueAtTime(start,time);
    oscillator.frequency.exponentialRampToValueAtTime(end,time+length);
    gain.gain.setValueAtTime(.001,time);
    gain.gain.exponentialRampToValueAtTime(volume,time+.009);
    gain.gain.exponentialRampToValueAtTime(.001,time+length);
    oscillator.connect(gain).connect(sound.destination);
    oscillator.start(time);
    oscillator.stop(time+length+.01);
  }

  function endBattle() {
    cancelAnimationFrame(frame);
    clearInput();
    showPanel(mode===Mode.Tutorial?Screen.Menu:Screen.Lobby,mode===Mode.Tutorial?"tutorial":"stage-next");
  }

  function openTutorial(){
    mode=Mode.Tutorial;
    humanCount=1;
    slots=[{fighterId:Arena.Fighters[0].id,seat:1},{fighterId:Arena.Fighters[2].id,seat:0}];
    startBattle();
  }

  function selectedRule(){
    if(mode===Mode.Practice) return Arena.Rule.Practice;
    if(mode===Mode.Tutorial) return Arena.Rule.Tutorial;
    if(mode===Mode.Endurance) return Arena.Rule.Endurance;
    return ruleSelect.value;
  }

  function startBattle() {
    startSound();
    cancelAnimationFrame(frame);
    clearInput();
    runningStage=mode===Mode.Tutorial?Arena.Stages[0]:selectedStage;
    match=Arena.create(slots,{stage:runningStage,stocks:Number(stocks.value),rule:selectedRule(),
      duration:Number(duration.value),itemFrequency:Number(itemFrequency.value)});
    drawBattle=StationArt.run(canvas,runningStage);
    paused=false;
    StationArt.clearEffects();
    const prefix=mode===Mode.Tutorial?"教程 · ":mode===Mode.Practice?"练习 · ":mode===Mode.Endurance?"耐力赛 · ":"";
    byId("battle-stage").textContent=prefix+runningStage.name;
    canvas.setAttribute("aria-label",runningStage.name+"对战场地");
    lesson=mode===Mode.Tutorial?{index:0,startX:match.fighters[0].x}:null;
    renderLesson();
    makeHud();
    updateHud();
    overlay.hidden=true;
    pauseButton.disabled=false;
    pauseButton.textContent="暂停";
    showPanel(Screen.Battle,"arena");
    drawBattle(match,0);
    lastFrameTime=performance.now();
    accumulator=0;
    frame=requestAnimationFrame(tick);
  }

  function showOverlay(title,detail,isResult) {
    clearInput();
    byId("result-title").textContent=title;
    byId("result-detail").textContent=detail;
    resumeButton.hidden=isResult;
    rematchButton.hidden=!isResult;
    if(!isResult) resultStats.hidden=true;
    byId("return-lobby").textContent=isResult?"返回选人":"结束对战";
    overlay.hidden=false;
    (isResult ? rematchButton : resumeButton).focus({preventScroll:true});
  }

  function pause() {
    if (activePanel!==Screen.Battle || paused || match.status===Arena.Mode.Over) return;
    paused=true;
    cancelAnimationFrame(frame);
    pauseButton.textContent="继续";
    showOverlay("已暂停","",false);
  }

  function resume() {
    if (!paused) return;
    startSound();
    clearInput();
    paused=false;
    overlay.hidden=true;
    pauseButton.textContent="暂停";
    canvas.focus({preventScroll:true});
    accumulator=0;
    lastFrameTime=performance.now();
    frame=requestAnimationFrame(tick);
  }

  function drawRanks(ranks){
    const timed=match.rule===Arena.Rule.Time;
    const table=element("table","table table-xs");
    const head=element("thead"), body=element("tbody"), headings=element("tr");
    const labels=["名次","斗士","击倒","死亡","自行出界"];
    if(timed) labels.push("净胜");
    for(const label of labels) headings.append(element("th","",label));
    head.append(headings);
    for(const {fighter,rank,score} of ranks){
      const row=element("tr");
      const values=[rank,slotLabel(fighter,fighter.index)+" · "+fighter.model.name,fighter.knockouts,fighter.deaths,fighter.selfDestructs];
      if(timed) values.push(score);
      for(const value of values) row.append(element("td","",String(value)));
      body.append(row);
    }
    table.append(head,body);
    resultStats.replaceChildren(table);
    resultStats.hidden=false;
  }

  function finish(){
    const {winner,ranks,time,defeated}=match.result;
    if(match.rule===Arena.Rule.Endurance){
      const best=Math.max(settings.best??0,defeated);
      settings.best=best;
      saveSettings();
      resultStats.hidden=true;
      showOverlay("击破 "+defeated+" 人","用时 "+formatTime(time)+" · 纪录 "+best+" 人",true);
    }else{
      const title=winner?winner.model.name+" 获胜":"平局";
      drawRanks(ranks);
      showOverlay(title,(match.rule===Arena.Rule.Time?"时间到 · ":"")+"用时 "+formatTime(time),true);
    }
    pauseButton.disabled=true;
  }

  function lessonLabel(action){return keyName(SeatKeys[0][action][0]);}

  const Lessons=Object.freeze([
    {hint:()=>`按 ${lessonLabel(Action.Left)} 或 ${lessonLabel(Action.Right)} 移动`,done:player=>Math.abs(player.x-lesson.startX)>70},
    {hint:()=>`按 ${lessonLabel(Action.Jump)} 跳跃`,kind:Arena.Effect.Jump},
    {hint:()=>`接近顶点时再按 ${lessonLabel(Action.Jump)}，完成二段跳`,kind:Arena.Effect.Jump,test:event=>event.double},
    {hint:()=>`落地站稳，近乎同时按 ${lessonLabel(Action.Jump)}＋${lessonLabel(Action.Jab)} 上勾拳`,kind:Arena.Effect.Cast,test:event=>event.move===Arena.Move.Uppercut},
    {hint:()=>`按 ${lessonLabel(Action.Special)} 使用特技`,kind:Arena.Effect.Cast,test:event=>event.move===match.fighters[0].model.special},
    {hint:()=>`近乎同时按 ${lessonLabel(Action.Jump)}＋${lessonLabel(Action.Special)} 使用上特技`,kind:Arena.Effect.Cast,test:event=>event.move===match.fighters[0].model.rise},
    {hint:()=>`落地后按住 ${lessonLabel(Action.Shield)} 防御`,done:player=>player.guard},
    {hint:()=>`举盾时按 ${lessonLabel(Action.Left)} 或 ${lessonLabel(Action.Right)} 闪避`,kind:Arena.Effect.Dodge},
    {hint:()=>`走近脉冲弹，按 ${lessonLabel(Action.Jab)} 拾取`,kind:Arena.Effect.Pickup,test:event=>!!event.item,item:true},
    {hint:()=>`再次按 ${lessonLabel(Action.Jab)} 投出，配合上方向可以向上投`,kind:Arena.Effect.Toss},
  ]);

  function renderLesson(){
    const hint=byId("tutorial-hint");
    hint.hidden=!lesson;
    if(!lesson) return;
    const current=Lessons[lesson.index];
    hint.textContent=current?current.hint():"教程完成。对手未落地时追击会逐步提高伤害。";
    if(current?.item){
      const player=match.fighters[0];
      const index=Math.max(0,player.platform);
      const p=match.platforms[index];
      Arena.placeItem(match,Arena.ItemKind.Bomb,Arena.clamp(player.x+58,p.x+21,p.x+p.w-21),p.y-20,index,Infinity);
    }
  }

  function advanceLesson(){
    if(!lesson) return;
    const current=Lessons[lesson.index];
    if(!current) return;
    const player=match.fighters[0];
    const success=current.done?.(player)||match.events.some(event=>event.fighter===player&&event.kind===current.kind&&(!current.test||current.test(event)));
    if(success){
      lesson.index++;
      renderLesson();
    }
  }

  // 物理使用固定步长，动画可随显示器刷新。按下的动作只提交一次。
  function tick(now) {
    if (activePanel!==Screen.Battle || paused) return;
    const dt=Math.min(.075,(now-lastFrameTime)/1000);
    lastFrameTime=now;
    accumulator+=dt;
    while (accumulator>=StepSeconds && match.status!==Arena.Mode.Over) {
      Arena.step(match,SeatKeys.map(commandFor),StepSeconds);
      pressed.clear();
      chorded.clear();
      accumulator-=StepSeconds;
    }
    advanceLesson();
    for (const event of match.events) {
      StationArt.addEffect(event);
      playEffect(event);
    }
    match.events.length=0;
    drawBattle(match,dt);
    updateHud();
    if (match.status===Arena.Mode.Over) {
      finish();
    } else {
      frame=requestAnimationFrame(tick);
    }
  }

  document.addEventListener("keydown",event=>{
    if (activePanel!==Screen.Battle) return;
    if ((event.code==="Escape" || event.code==="KeyP") && match.status!==Arena.Mode.Over) {
      event.preventDefault();
      if (!event.repeat) paused ? resume() : pause();
      return;
    }
    if (paused || !GameCodes.has(event.code)) return;
    event.preventDefault();
    if (!event.repeat) hold(event.code);
  });
  document.addEventListener("keyup",({code})=>held.delete(code));
  window.addEventListener("blur",clearInput);
  document.addEventListener("visibilitychange",()=>{ if (document.hidden) pause(); });

  byId("single").addEventListener("click",()=>showPanel(Screen.Single,"quick"));
  byId("single-back").addEventListener("click",()=>showPanel(Screen.Menu,"single"));
  byId("quick").addEventListener("click",()=>enterMode(Mode.Quick));
  byId("duel").addEventListener("click",()=>enterMode(Mode.Duel));
  byId("endurance").addEventListener("click",()=>enterMode(Mode.Endurance));
  byId("tutorial").addEventListener("click",openTutorial);
  byId("versus").addEventListener("click",()=>enterMode(Mode.Versus));
  byId("training").addEventListener("click",()=>enterMode(Mode.Practice));
  byId("lobby-back").addEventListener("click",()=>showPanel(Layouts[mode].back,Layouts[mode].back===Screen.Menu ? "versus" : "quick"));
  fighterCount.addEventListener("change",()=>configureSlots(Number(fighterCount.value)));
  humansSelect.addEventListener("change",pickHumans);
  ruleSelect.addEventListener("change",syncRules);
  itemFrequency.addEventListener("change",()=>{
    settings.frequency=Number(itemFrequency.value);
    saveSettings();
  });
  stageNext.addEventListener("click",()=>showPanel(Screen.Stage,"start"));
  byId("stage-back").addEventListener("click",()=>showPanel(Screen.Lobby,"stage-next"));
  byId("start").addEventListener("click",startBattle);
  byId("show-help").addEventListener("click",()=>byId("help").showModal());
  byId("show-key-settings").addEventListener("click",()=>{
    byId("help").close();
    drawKeySettings();
    byId("key-settings").showModal();
  });
  byId("keyboard-seat").addEventListener("change",drawKeySettings);
  byId("restore-keys").addEventListener("click",()=>{
    delete settings.keys;
    saveSettings();
    loadKeys();
    updateBindingsTable();
    drawKeySettings();
  });
  byId("key-settings").addEventListener("close",()=>byId("help").showModal());
  byId("return-lobby").addEventListener("click",endBattle);
  pauseButton.addEventListener("click",()=>paused ? resume() : pause());
  resumeButton.addEventListener("click",resume);
  rematchButton.addEventListener("click",startBattle);
  byId("mute").addEventListener("click",event=>{
    muted=!muted;
    settings.muted=muted;
    saveSettings();
    event.currentTarget.setAttribute("aria-pressed",String(muted));
    event.currentTarget.textContent=muted ? "静音" : "音效";
    startSound();
  });

  for(let n=1;n<=30;n++) stocks.append(option(n,String(n)));
  stocks.value=Arena.StockCount;
  ["关闭","很少","较少","中等","较多","频繁"].forEach((label,index)=>itemFrequency.append(option(index,label)));
  itemFrequency.value=String(settings.frequency??3);
  byId("mute").setAttribute("aria-pressed",String(muted));
  byId("mute").textContent=muted?"静音":"音效";
  loadKeys();
  updateBindingsTable();
  setupTouch();
  Promise.all([
    StationArt.loadPortraits(Arena.Fighters,PortraitSources),
    globalThis.RetroFlashArt?.preload(),
  ]).then(()=>{
    StationArt.paintMenu(byId("title-canvas"),Arena.Stages[0]);
    createStages();
    populateRoster();
  }).catch(error=>{
    console.error(error);
    byId("art-error").hidden=false;
  });
})();
