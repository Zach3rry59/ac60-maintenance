import {liftResponse,restingPhaseShort} from './ac60-contactors.js';
import {protectQ2} from './ac60-q2.js';
import {AC60DiagnosticModel} from './ac60-electrical.js';

const interruptingCommands=new Set(['stop','estop','estop-right','estop-left','guard-left','guard-right','power']);
const wiringFaultIds = new Set(["feed-wire","eject-wire","up-wire","down-wire"]);
const workshopPins=new Set(['FEED_OUT','EJECT_OUT','LI1','LI2','X2_33','X2_42','KM4_21','KM3_21']);
const validPatches=patches=>Array.isArray(patches)&&patches.length<=4&&patches.every(pair=>
  Array.isArray(pair)&&pair.length===2&&pair[0]!==pair[1]&&pair.every(pin=>workshopPins.has(pin)))
  && new Set(patches.flat()).size===patches.length*2;
const MID = 0.5;
const MAX_STACK = 5;
const OUTLET = 1.6;
const EPSILON = 0.000001;
const travelTime = { conveyor: 3.2, lift: 2.8, dogs: 0.8 };
const near = (a, b) => Math.abs(a - b) <= EPSILON;
const phases = {
  unstack: ["Prendre appui sous la pile", "Escamoter les taquets", "Descendre la pile jusqu’à S10", "Retenir les palettes supérieures", "Descendre la palette jusqu’à S11", "Évacuer la palette"],
  stack: ["Amener la palette jusqu’à B5", "Monter au contact de la pile", "Escamoter les taquets", "Monter jusqu’à S9", "Retenir la nouvelle pile", "Ramener l’élévateur jusqu’à S11"]
};

function initialState() {
  return {
    productionRequested:true, reverser:null,q2:null,service:{},appliances:{}, driveSelector: 'electric', power: true, estop: false, armed: true, running: false, auto: false,
    conveyor: null, lift: null, dogs: null, extended: true, dogExtension: 1,
    height: 0, position: 0, stack: 2, carried: false, stockLift: 0,
    underSensor: false, exitSensor: false, cycleType: "unstack", stepMode: false,
    stepIndex: 0, stepTotal: 6, stepLabel: "", waitingForStep: false, cycleComplete: false, cycles: 0,
    phaseLabel: "Prêt", faultIds: [], faultId: null, blockedCommand: null,
    commandedLift: null, commandedConveyor: null, commandedDogs: null,
    controlPowered: true, safetyHealthy: true, drivePowered: true, wirePatches:[],
    openGuards: [], heldControls: []
  };
}

/**
 * @param {(state: ReturnType<typeof initialState>) => void} onChange
 * @param {(event: {time:number, label:string, detail:string, kind:string}) => void} onEvent
 */
export function createSimulation(onChange = () => {}, onEvent = () => {}, onCommand = () => {}) {
  const state = initialState();
  let targetHeight = 0;
  let targetPosition = 0;
  let unloading = false;
  let needsReturn = false;
  let exercise = false;
  let wiring = null;
  let hidden = [];
  const heldBy=new Map();
  const commandGuards=new Set();
  const electrical = AC60DiagnosticModel;

  function log(label, detail, kind = "info") {
    onEvent({ time: Date.now(), label, detail, kind });
  }

  function refuse(detail) {
    log("Commande indisponible", detail, "warning");
    return false;
  }

  const loaded = () => state.carried && near(state.position, 0);
  const dogsSeated = () => near(state.dogExtension, 0) || near(state.dogExtension, 1);

  function settle() {
    if(state.q2&&state.power)protectQ2(state.q2);
    state.controlPowered = electrical.controlPowered(state);
    state.safetyHealthy = electrical.safetyHealthy(state);
    state.drivePowered = electrical.drivePowered(state);
    if(state.reverser&&!state.lift&&!state.blockedCommand)state.reverser.active='';
    const pair=state.reverser;
    if(pair&&!pair.tripped&&!pair.open&&!pair.active&&state.armed&&state.controlPowered&&state.safetyHealthy&&restingPhaseShort(pair)){
      pair.tripped=true;pair.events.push('Q6 déclenché sur liaison entre phases par un contact fermé au repos.');
    }
    const blocked = state.blockedCommand;
    state.commandedLift = blocked === "up" || blocked === "down" ? blocked : state.lift;
    state.commandedConveyor = blocked === "feed" || blocked === "eject" ? blocked : state.conveyor;
    state.commandedDogs = blocked === "extend" || blocked === "retract" ? blocked : state.dogs;
    state.running = Boolean(state.conveyor || state.lift || state.dogs || blocked);
    state.underSensor = loaded() && state.height <= .05;
    state.exitSensor = state.carried && state.position >= .98 && state.position <= 1.20;
    state.stockLift = loaded() && !state.extended ? Math.max(0, (state.height - MID) / (1 - MID)) : 0;
  }

  function halt() {
    state.auto = false;
    state.waitingForStep = false;
    state.conveyor = null;
    state.lift = null;
    state.dogs = null;
    state.blockedCommand = null;
    settle();
  }

  // Keep an issued output active until Stop, Q1 or S4. Only a responding
  // actuator may change the pallet position, lift height or dog extension.
  function noResponse(direction, label, detail) {
    if ((!state.faultIds.length && !Object.keys(state.service).length && !Object.keys(state.appliances).length) || electrical.responds(state,direction)) return false;
    state.blockedCommand = direction;
    state.phaseLabel = label;
    log(label, detail);
    return true;
  }

  function presentPallet(notify = true) {
    if (state.carried || needsReturn) return false;
    if (state.stack >= MAX_STACK) return refuse("Le magasin est plein. Dépilez une palette pour libérer une place.");
    state.carried = true;
    state.position = 1;
    settle();
    log("Nouvelle palette", "Une palette est présentée en bout de convoyeur, devant B6.");
    if (notify) onChange(state);
    return true;
  }

  function conveyor(direction, depart = false) {
    if (!near(state.height, 0)) return refuse("Ramenez l’élévateur en position basse avant de déplacer la palette.");
    if (!dogsSeated()) return refuse("Terminez d’abord la manœuvre des taquets.");
    const feed = direction === "feed";
    if (!state.carried) {
      if (!feed || needsReturn) return refuse("Aucune palette libre sur les rouleaux.");
      if (!presentPallet(false)) return false;
    }
    targetPosition = feed ? 0 : depart || unloading || state.position >= 1 ? OUTLET : 1;
    if (near(state.position, targetPosition)) return refuse("La palette est déjà sous l’élévateur (B5).");
    if (noResponse(direction, (feed ? "Amenée" : "Évacuation") + " demandée · convoyeur immobile",
      "L’ordre est maintenu. La palette reste à la même position sur les rouleaux.")) return true;
    state.conveyor = direction;
    state.phaseLabel = feed ? "Amenée de la palette" : "Évacuation de la palette";
    log(state.phaseLabel, feed ? "Q0.2.6 commande le variateur U3. Le convoyeur M1 amène la palette vers B5."
      : "Q0.2.7 commande le variateur U3. Le convoyeur M1 entraîne la palette vers la sortie.");
    return true;
  }

  function lift(direction, requestedHeight) {
    if (!dogsSeated()) return refuse("Terminez la manœuvre des taquets avant de déplacer l’élévateur.");
    if (state.carried && !near(state.position, 0) && !near(state.position, 1)) {
      return refuse("Terminez d’abord le déplacement de la palette sur le convoyeur.");
    }
    const up = direction === "up";
    targetHeight = requestedHeight ?? (up ? 1 : 0);
    if (up && loaded() && state.extended && state.stack > 0) targetHeight = Math.min(targetHeight, MID);
    if (!up && !state.extended && (state.stack > 0 || unloading)) {
      targetHeight = Math.max(targetHeight, loaded() ? MID : 1);
    }
    if (up ? state.height >= targetHeight - EPSILON : state.height <= targetHeight + EPSILON) {
      if (up && near(targetHeight, MID)) return refuse("L’élévateur soutient la pile. Escamotez les taquets pour poursuivre.");
      if (!up && targetHeight > 0) return refuse("Sortez les taquets pour retenir la pile avant de poursuivre la descente.");
      return refuse(up ? "Fin de course haute S9 déjà atteinte." : "Fin de course basse S11 déjà atteinte.");
    }
    if(state.reverser){
      const pair=state.reverser,r=liftResponse(state,direction);pair.active=r.active;
      if(r.burn){pair[r.burn].damaged=true;pair.events.push(r.burn+' · bobine 12 V coupée après excitation sous 24 V.');}
      if(r.trip){pair.tripped=true;pair.events.push('Q6 déclenché sur liaison franche entre phases dans le circuit fermé.');}
      if(r.motion!==direction){
        state.blockedCommand=direction;
        state.phaseLabel=r.motion?'Rotation inverse détectée · essai interrompu':'Ordre de '+(up?'montée':'descente')+' · plateau immobile';
        return true;
      }
    }
    if (noResponse(direction, (up ? "Montée" : "Descente") + " demandée · élévateur immobile",
      (up ? "Q0.2.8" : "Q0.2.9") + " est commandée. La position du plateau ne change pas.")) return true;
    state.lift = direction;
    state.phaseLabel = up ? "Montée de l’élévateur" : "Descente de l’élévateur";
    log(state.phaseLabel, up ? "Q0.2.8 excite KM3. Le moteur M3 entraîne l’élévateur vers le haut."
      : "Q0.2.9 excite KM4. Le moteur M3 entraîne l’élévateur vers le bas.");
    return true;
  }

  function dogs(direction) {
    const extend = direction === "extend";
    if (near(state.dogExtension, extend ? 1 : 0)) {
      return refuse(extend ? "Les deux taquets sont déjà sortis." : "Les deux taquets sont déjà escamotés.");
    }
    if (!extend && state.stack > 0 && state.carried && !loaded()) {
      return refuse("Libérez le convoyeur avant de prendre une autre palette dans le magasin.");
    }
    if (!extend && state.stack > 0 && !near(state.height, loaded() ? MID : 1) && state.extended) {
      return refuse("Faites monter l’élévateur au contact de la pile avant d’escamoter les taquets.");
    }
    if (extend && state.stockLift > EPSILON && !near(state.height, 1)) {
      return refuse("Rejoignez S9 ou S10 pour aligner la pile et les taquets.");
    }
    if (noResponse(direction, (extend ? "Sortie" : "Retrait") + " demandé · taquets immobiles",
      "L’ordre pneumatique est maintenu. La position des taquets ne change pas.")) return true;
    state.dogs = direction;
    state.phaseLabel = extend ? "Sortie des taquets" : "Escamotage des taquets";
    log(state.phaseLabel, extend ? "Q0.2.0 alimente YV0 pour sortir les deux taquets."
      : "Q0.2.1 alimente YV1 pour escamoter les deux taquets.");
    return true;
  }

  function move(step, action, ...args) {
    if (!action(...args)) return false;
    state.stepIndex = step;
    state.stepLabel = phases[state.cycleType][step - 1] || "Revenir en position de départ";
    state.waitingForStep = false;
    state.cycleComplete = false;
    state.auto = true;
    return true;
  }

  function nextUnstack() {
    if (!unloading) {
      if (state.carried) return refuse("Une palette libre occupe le convoyeur. Évacuez-la ou choisissez Empilage.");
      if (!state.stack) return refuse("Le magasin est vide. Choisissez Empilage pour le regarnir.");
      if (!near(state.height, 1)) return move(1, lift, "up", 1);
      return move(2, dogs, "retract");
    }
    if (!state.extended) {
      if (state.height > MID + EPSILON) return move(3, lift, "down", MID);
      return move(4, dogs, "extend");
    }
    if (state.height > EPSILON) return move(5, lift, "down", 0);
    return move(6, conveyor, "eject", true);
  }

  function nextStack() {
    if (needsReturn) return move(6, lift, "down", 0);
    if (state.stack >= MAX_STACK) return refuse("Le magasin est plein. Choisissez Dépilage pour libérer une place.");
    if (!loaded()) {
      if (!near(state.dogExtension, 1)) return move(0, dogs, "extend");
      if (!near(state.height, 0)) return move(0, lift, "down", 0);
      return move(1, conveyor, "feed");
    }
    if (state.extended) {
      if (state.height < MID - EPSILON) return move(2, lift, "up", MID);
      return move(3, dogs, "retract");
    }
    if (!near(state.height, 1)) return move(4, lift, "up", 1);
    return move(5, dogs, "extend");
  }

  function advance() {
    return state.cycleType === "unstack" ? nextUnstack() : nextStack();
  }

  function completeCycle(type) {
    state.auto = false;
    state.waitingForStep = false;
    state.cycleComplete = type === state.cycleType;
    if (state.cycleComplete) state.cycles++;
    state.phaseLabel = type === "unstack" ? "Dépilage terminé" : "Empilage terminé";
    const stock = state.stack === 1 ? "1 palette retenue." : state.stack + " palettes retenues.";
    log(state.phaseLabel, type === "unstack" ? "La palette a quitté le convoyeur. " + stock : stock, "success");
  }

  function initialize(ids) {
    Object.assign(state, initialState(), {driveSelector:state.driveSelector,q2:state.q2,reverser:state.reverser,service:state.service,appliances:state.appliances,cycles:state.cycles});
    heldBy.clear();
    unloading = false;
    needsReturn = false;
    targetHeight = 0;
    targetPosition = 0;
    if (exercise) {
      state.faultIds = ids.slice();
      state.faultId = ids[0] ?? null;
      state.armed = false;
      state.phaseLabel = "En attente de réarmement";
    }
    settle();
  }

  function setFaults(ids) {
    if (!Array.isArray(ids) || ids.some(id => !electrical.fault(id))) return false;
    exercise = true;
    hidden = [...new Set(ids)];
    initialize([...new Set([...hidden,...(wiring?.ids || [])])]);
    applyWiringFaults(wiring?.ids || []);
    onChange(state);
    return true;
  }

  // Physical wires stay on the drawing. A concealed defect only changes the
  // electrical model. Introducing an incident preserves the pallet position.
  function setHiddenFaults(ids) {
    if (!Array.isArray(ids) || ids.some(id => !electrical.fault(id))) return false;
    hidden = [...new Set(ids)];
    halt();
    state.armed = false;
    state.phaseLabel = state.power ? 'En attente de réarmement' : 'Hors tension';
    applyWiringFaults(wiring?.ids || []);
    onChange(state);
    return true;
  }

  function repairFault(id) {
    if (!hidden.includes(id)) return false;
    halt();
    state.power = false;
    state.armed = false;
    hidden = hidden.filter(active => active !== id);
    applyWiringFaults(wiring?.ids || []);
    state.phaseLabel = "Hors tension";
    settle();
    onChange(state);
    return true;
  }

  function setFault(id) {
    if (id!==null) return setFaults([id]);
    for (const active of state.faultIds.slice()) repairFault(active);
    return true;
  }

  function run(action) {
    if (['s8-electric','s8-air','s8-hydraulic'].includes(action)) {
      const mode=action.slice(3);
      if (state.driveSelector!==mode) {
        halt();
        state.driveSelector=mode;
        state.phaseLabel=mode==='electric'?'KE50 · élévateur électrique':'Option de levage sélectionnée absente du poste KE50';
      }
      return true;
    }
    if (state.driveSelector!=='electric' && ['up','down','cycle','step'].includes(action))
      return refuse('Ce poste est équipé du KE50. Ramenez S8 au centre pour le levage.');
    if (action === "restart") {
      initialize(state.faultIds);
      if (hidden.length||state.reverser?.tripped||state.reverser?.open) state.armed = false;
      applyWiringFaults(wiring?.ids || []);
      log("Simulation réinitialisée", exercise ? "La machine retrouve la situation de départ de l’exercice." : "Deux palettes en magasin. L’élévateur est en bas et le convoyeur est libre.");
      return true;
    }
    if (action === "unstack" || action === "stack") {
      if (state.running) return refuse("Arrêtez le mouvement avant de changer de cycle.");
      if (action === state.cycleType) return true;
      state.cycleType = action;
      state.waitingForStep = false;
      state.cycleComplete = false;
      state.stepIndex = 0;
      state.stepLabel = "";
      log("Choix du cycle", action === "unstack" ? "Dépiler puis évacuer une palette." : "Amener puis empiler une palette.");
      return true;
    }
    if (action === "stepMode" || action === "continuousMode") {
      state.stepMode = action === "stepMode";
      if (!state.stepMode) state.waitingForStep = false;
      return true;
    }
    if (['guard-left','guard-right','estop-right','estop-left'].includes(action)) {
      const id = {'guard-left':'S2','guard-right':'S3','estop-right':'S6','estop-left':'S7'}[action];
      halt();
      state.armed = false;
      const opening = !state.openGuards.includes(id);
      state.openGuards = opening ? [...state.openGuards,id] : state.openGuards.filter(x=>x!==id);
      state.phaseLabel = !state.power ? 'Hors tension' : state.openGuards.length || state.estop ? 'Chaîne de sécurité ouverte' : 'À réarmer';
      log(id + (opening ? ' ouvert' : ' refermé'), state.phaseLabel);
      return true;
    }
    if (action === "power" || action === "estop") {
      halt();
      state.armed = false;
      if (action === "power") {
        state.power = !state.power;
        log(state.power ? "Q1 fermé" : "Q1 ouvert", state.power ? "Sectionneur fermé. Contrôlez les voyants et réarmez avec S5."
          : "L’alimentation et les commandes de mouvement sont coupées.", state.power ? "info" : "warning");
      } else {
        state.estop = !state.estop;
        log(state.estop ? "Arrêt d’urgence S4" : "S4 déverrouillé", state.estop ? "La chaîne de sécurité est ouverte. KM1 et YV10 retombent."
          : "Réarmez la chaîne de sécurité avec S5 avant toute nouvelle manœuvre.", state.estop ? "warning" : "info");
      }
      state.phaseLabel = !state.power ? "Hors tension" : state.estop ? "Arrêt d’urgence" : "À réarmer";
      return true;
    }
    if (action === "stop") {
      if (!state.running && !state.waitingForStep) return refuse("Les mouvements sont déjà à l’arrêt.");
      halt();
      state.phaseLabel = "En pause";
      log("Mouvement arrêté", "Les positions sont conservées. Reprenez en manuel ou poursuivez le cycle.");
      return true;
    }
    if (!state.power) return refuse("Fermez le sectionneur Q1 pour alimenter la machine.");
    if (!state.controlPowered) return refuse("Le pupitre reste éteint. La commande ne répond pas.");
    if (state.estop) return refuse("Déverrouillez d’abord l’arrêt d’urgence S4.");
    if (action === "reset") {
      if(state.reverser?.tripped||state.reverser?.open)return refuse('Réarmement indisponible. Le contact 13–14 de Q6 est ouvert.');
      if (state.armed) return refuse("La chaîne de sécurité est déjà réarmée.");
      if (!state.safetyHealthy) return refuse("Le réarmement ne tient pas. La puissance reste coupée.");
      state.armed = true;
      state.phaseLabel = "Prêt";
      log("Réarmement S5", "KA1 autorise KM1 et YV10. La machine attend une nouvelle commande.", "success");
      return true;
    }
    if (!state.armed) return refuse("Appuyez sur S5 pour réarmer la chaîne de sécurité.");
    if (state.running) return refuse("Arrêtez le mouvement en cours ou attendez sa fin.");
    if (action === "cycle" || action === "step") {
      const accepted = advance();
      if (accepted && action === "step") state.stepMode = true;
      return accepted;
    }

    let accepted = false;
    if (action === "feed" || action === "eject") accepted = conveyor(action);
    if (action === "up" || action === "down") accepted = lift(action);
    if (action === "extend" || action === "retract") accepted = dogs(action);
    if (accepted) {
      state.waitingForStep = false;
      state.cycleComplete = false;
      state.stepIndex = 0;
      state.stepLabel = "";
    }
    return accepted;
  }

  function dispatch(action) {
    for(const guard of commandGuards){
      const reason=guard(action,state);
      if(reason)return refuse(reason);
    }
    if (wiring?.forbidden && (action === 'restart' || (action === 'power' && !state.power))) {
      return refuse("Corrigez la liaison hors schéma sur la platine avant de fermer Q1.");
    }
    const accepted = run(action);
    if ((accepted || action === 'stop') && interruptingCommands.has(action)) state.productionRequested=false;
    if (accepted && action==='cycle') state.productionRequested=true;
    settle();
    if (accepted) {onCommand(action,state);onChange(state);}
    return accepted;
  }

  // The keyboard, pointer and HMI all drive the same rising edge. Releasing
  // the command releases its button, not the latched order in the controller.
  function setControl(action, pressed, source=action) {
    let sources=heldBy.get(action);
    if (pressed) {
      if(sources){sources.add(source);return false;}
      heldBy.set(action,new Set([source]));
      state.heldControls = [...state.heldControls,action];
      const accepted = dispatch(action);
      if (!accepted) onChange(state);
      return accepted;
    }
    if(!sources?.delete(source)||sources.size)return false;
    heldBy.delete(action);
    state.heldControls = state.heldControls.filter(x=>x!==action);
    onChange(state);
    return true;
  }

  function finishConveyor() {
    const feed = state.conveyor === "feed";
    state.conveyor = null;
    if (!feed && near(state.position, OUTLET)) {
      state.carried = false;
      state.position = 0;
      if (unloading) completeCycle("unstack");
      else {
        state.phaseLabel = "Palette évacuée";
        log(state.phaseLabel, "La palette a quitté le convoyeur. B6 est libéré.", "success");
      }
      unloading = false;
      return;
    }
    state.phaseLabel = feed ? "Palette sous l’élévateur" : "Palette en sortie";
    log(state.phaseLabel, feed ? "Le capteur B5 détecte la palette. M1 s’arrête."
      : "Le capteur B6 détecte la palette. M1 s’arrête.", "success");
  }

  function finishLift() {
    state.lift = null;
    const high = near(state.height, 1);
    const low = near(state.height, 0);
    state.phaseLabel = high ? "Élévateur en haut" : low ? "Élévateur en bas" : "Élévateur au transfert";
    log(state.phaseLabel, high ? "S9 détecte la position haute." : low ? "S11 détecte la position basse."
      : "S10 détecte la position intermédiaire.", "success");
    if (low && needsReturn) {
      needsReturn = false;
      completeCycle("stack");
    }
  }

  function finishDogs() {
    state.extended = state.dogs === "extend";
    state.dogs = null;
    state.phaseLabel = state.extended ? "Taquets sortis" : "Taquets escamotés";
    log(state.phaseLabel, state.extended ? "B1 et B2 confirment les taquets sortis."
      : "B3 et B4 confirment les taquets escamotés.", "success");
    if (!near(state.height, 1)) return;
    if (!state.extended && !state.carried && state.stack > 0) {
      state.stack--;
      state.carried = true;
      state.position = 0;
      unloading = true;
      needsReturn = false;
      log("Pile sur l’élévateur", "La palette inférieure repose sur le plateau. L’élévateur porte la pile jusqu’au transfert à S10.");
    } else if (state.extended && loaded()) {
      state.stack++;
      state.carried = false;
      unloading = false;
      needsReturn = true;
      log("Palette retenue", "Les taquets supportent maintenant " + state.stack + (state.stack === 1 ? " palette." : " palettes."), "success");
    }
  }

  function tick(seconds) {
    if (!state.running || state.blockedCommand || !Number.isFinite(seconds) || seconds <= 0) return;
    let remaining = seconds;
    while (remaining > 0 && state.running && !state.blockedCommand) {
      let duration;
      let finish;
      if (state.conveyor) {
        const previous = state.position;
        // Modèle pédagogique de R1, consigne linéaire et vitesse maximale historique.
        const speed=Math.max(0,Math.min(100,state.appliances.R1?.setting??100))/100;
        if(!speed)break;
        duration = Math.abs(targetPosition - previous) * travelTime.conveyor / speed;
        state.position = remaining >= duration ? targetPosition : previous + Math.sign(targetPosition - previous) * remaining * speed / travelTime.conveyor;
        if (state.conveyor === "eject" && targetPosition === OUTLET && previous < .98 && state.position >= .98) {
          log("Passage devant B6", "B6 détecte la palette en sortie, M1 poursuit son évacuation.");
        }
        finish = finishConveyor;
      } else if (state.lift) {
        duration = Math.abs(targetHeight - state.height) * travelTime.lift;
        state.height = remaining >= duration ? targetHeight : state.height + Math.sign(targetHeight - state.height) * remaining / travelTime.lift;
        finish = finishLift;
      } else {
        const target = state.dogs === "extend" ? 1 : 0;
        duration = Math.abs(target - state.dogExtension) * travelTime.dogs;
        state.dogExtension = remaining >= duration ? target : state.dogExtension + Math.sign(target - state.dogExtension) * remaining / travelTime.dogs;
        finish = finishDogs;
      }
      if (remaining < duration) break;
      remaining -= duration;
      finish();
      settle();
      if (state.auto) {
        if (state.stepMode) {
          state.auto = false;
          state.waitingForStep = true;
        } else if (!advance()) {
          halt();
        }
      }
      settle();
    }
    settle();
    onChange(state);
  }

  // A damaged lead belongs to the machine. Keep its effects separate from
  // scenario faults, even if both interrupt the very same circuit.
  function refreshService() {
    if(state.running || state.waitingForStep){
      halt();
      state.phaseLabel = 'Intervention en cours';
    }
    state.productionRequested=false;
    applyWiringFaults(wiring?.ids || []);
    onChange(state);
  }

  function applyWiringFaults(ids) {
    state.faultIds = [...new Set([...ids,...hidden,...electrical.serviceFaults(state)])];
    state.wirePatches=(wiring?.patches||[]).map(pair=>[...pair]);
    state.faultId = state.faultIds[0] ?? null;
    if(!electrical.controlPowered(state)||!electrical.safetyHealthy(state))state.armed=false;
    settle();
  }

  /** Connect the four physical conductors of the workshop to the electrical model. */
  function configureWiring(ids, {isolate = false, forbidden = false, patches = []} = {}) {
    if (!Array.isArray(ids) || !ids.every(id => wiringFaultIds.has(id))||!validPatches(patches)) return false;
    const contacts = [...new Set(ids)];
    const changed=wiring ? (contacts.length!==wiring.ids.length || contacts.some(id=>!wiring.ids.includes(id)) ||
      JSON.stringify(patches)!==JSON.stringify(wiring.patches)) : Boolean(contacts.length || patches.length);
    if (state.power && (isolate || forbidden || changed)) run("power");
    wiring = {ids:contacts, forbidden:Boolean(forbidden||patches.length),patches:patches.map(pair=>[...pair])};
    applyWiringFaults(contacts);
    onChange(state);
    return true;
  }

  function snapshot() {
    return {version:1, hiddenFaultIds:hidden.slice(), state:{...state,appliances:structuredClone(state.appliances),service:structuredClone(state.service),reverser:state.reverser?structuredClone(state.reverser):null,q2:state.q2?structuredClone(state.q2):null, openGuards:state.openGuards.slice(), heldControls:[], faultIds:state.faultIds.slice()}, targetHeight, targetPosition,
      unloading, needsReturn, exercise, wiring:wiring && {...wiring, ids:wiring.ids.slice()}};
  }

  function restore(saved) {
    if (!saved || saved.version !== 1 || !saved.state) return false;
    const restored = saved.state, defaults = initialState();
    const flags = ["power","estop","armed","auto","extended","carried","stepMode","waitingForStep","cycleComplete"];
    const choices = {conveyor:[null,"feed","eject"], lift:[null,"up","down"], dogs:[null,"extend","retract"],
      blockedCommand:[null,"feed","eject","up","down","extend","retract"], cycleType:["stack","unstack"]};
    const between = (n,low,high) => Number.isFinite(n) && n >= low && n <= high;
    if (restored.cycles != null && (!Number.isSafeInteger(restored.cycles) || restored.cycles<0)) return false;
    if (!flags.every(key => typeof restored[key] === "boolean") ||
        !Object.entries(choices).every(([key,allowed]) => allowed.includes(restored[key])) ||
        !between(restored.height,0,1) || !between(restored.position,0,OUTLET) || !between(restored.dogExtension,0,1) ||
        !between(saved.targetHeight,0,1) || !between(saved.targetPosition,0,OUTLET) ||
        !Number.isInteger(restored.stack) || !between(restored.stack,0,MAX_STACK) ||
        !Number.isInteger(restored.stepIndex) || !between(restored.stepIndex,0,6) ||
        typeof restored.phaseLabel !== "string" || typeof restored.stepLabel !== "string" ||
        (restored.service!=null && (typeof restored.service!=='object' || Array.isArray(restored.service) ||
          Object.values(restored.service).some(x=>!x || !(x.cut===true||x.loose===true)))) ||
        !Array.isArray(restored.faultIds) || !restored.faultIds.every(id => electrical.fault(id)) ||
        (saved.hiddenFaultIds!==undefined && (!Array.isArray(saved.hiddenFaultIds)||!saved.hiddenFaultIds.every(id=>electrical.fault(id)))) ||
        (restored.openGuards!==undefined && (!Array.isArray(restored.openGuards)||!restored.openGuards.every(id=>['S2','S3','S6','S7'].includes(id)))) ||
        (saved.wiring && (!Array.isArray(saved.wiring.ids) || !saved.wiring.ids.every(id => wiringFaultIds.has(id))||
          !validPatches(saved.wiring.patches??[])))) return false;
    for (const key of Object.keys(defaults)) state[key] = restored[key] ?? defaults[key];
    state.productionRequested=restored.productionRequested ?? (restored.power && restored.armed && !restored.estop && !restored.openGuards?.length && restored.phaseLabel!=='En pause' && (restored.running || restored.cycleComplete));
    if(state.reverser)state.reverser=structuredClone(state.reverser);
    if(state.q2)state.q2=structuredClone(state.q2);
    state.appliances=structuredClone(state.appliances);
    state.service=structuredClone(state.service);
    if (!['air','electric','hydraulic'].includes(state.driveSelector)) state.driveSelector='electric';
    state.faultIds = restored.faultIds.slice();
    state.faultId = state.faultIds[0] ?? null;
    targetHeight = saved.targetHeight;
    targetPosition = saved.targetPosition;
    unloading = Boolean(saved.unloading);
    needsReturn = Boolean(saved.needsReturn);
    exercise = Boolean(saved.exercise);
    const patches=(saved.wiring?.patches||[]).map(pair=>[...pair]);
    wiring = saved.wiring ? {ids:saved.wiring.ids.slice(), forbidden:Boolean(saved.wiring.forbidden||patches.length),patches} : null;
    hidden = [...new Set(saved.hiddenFaultIds ?? restored.faultIds.filter(id=>!wiring?.ids.includes(id)))];
    state.openGuards = [...new Set(restored.openGuards || [])];
    heldBy.clear();
    state.heldControls = [];
    applyWiringFaults(wiring?.ids || []);
    onChange(state);
    return true;
  }

  function guardCommands(check){
    commandGuards.add(check);
    return ()=>commandGuards.delete(check);
  }
  return {state, dispatch, setControl, tick, presentPallet, setFault, setFaults, setHiddenFaults, hiddenFaults:()=>hidden.slice(), repairFault, configureWiring, refreshService, guardCommands, snapshot, restore};
}
