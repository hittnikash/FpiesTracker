(() => {
  "use strict";
  const STORAGE_KEY = "ellodi-care-tracker-v1";
  const $ = (id) => document.getElementById(id);
  const today = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
  let entries = loadEntries();
  let foods = loadFoods();
  let plannedTrials = loadPlans();
  let medicationSchedules = loadMedicationSchedules();
  let bmThresholdHours = Number(localStorage.getItem("ellodi-bm-threshold-hours") || 48);
  let period = "day";
  let anchor = today();
  let activeTab = "overview";

  function loadEntries(){ try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; } }
  function loadFoods(){ try { const v=JSON.parse(localStorage.getItem("ellodi-food-library-v1") || "[]"); return Array.isArray(v)?v:[]; } catch { return []; } }
  function loadPlans(){ try { return JSON.parse(localStorage.getItem("ellodi-weekly-plans-v1") || "[]"); } catch { return []; } }
  function loadMedicationSchedules(){ try { const v=JSON.parse(localStorage.getItem("ellodi-medication-schedules-v1") || "[]"); return Array.isArray(v)?v:[]; } catch { return []; } }
  const researchSource = "FAST 2025 – Weaning Following an FPIES Diagnosis (Groetch et al., 2025)";
  const starterRiskFoods = [
    ...["Lamb","Beef","Pork","Bison","Tree nuts","Seeds","Quinoa","Millet","Amaranth","Broccoli","Cauliflower","Parsnip","Turnip","Beet","Spinach","Zucchini","Tomato","Blueberries","Plum","Raspberries","Grape","Strawberry","Watermelon"].map(name=>({name,risk:"low"})),
    ...["Peanut","Wheat","Corn"].map(name=>({name,risk:"moderate"})),
    ...["Cow's milk","Goat milk","Sheep milk","Soy","Pea milk","Oat milk","Rice milk","Fish","Poultry (chicken, turkey)","Egg","Rice","Oats","Green pea","Sweet potato","Avocado","Banana"].map(name=>({name,risk:"high"}))
  ];
  function ensureRiskLibrary(){let changed=false;starterRiskFoods.forEach(seed=>{if(!foods.some(f=>f.name.toLowerCase()===seed.name.toLowerCase())){foods.push({id:uid(),name:seed.name,status:"untested",risk:seed.risk,outcome:"unknown",source:researchSource,sourceDate:"2025",isReference:true});changed=true;}else{const f=foods.find(x=>x.name.toLowerCase()===seed.name.toLowerCase());if(!f.risk){f.risk=seed.risk;f.source=researchSource;f.sourceDate="2025";f.isReference=true;changed=true;}}});if(changed)localStorage.setItem("ellodi-food-library-v1",JSON.stringify(foods));}
  function saveFoods(){ localStorage.setItem("ellodi-food-library-v1", JSON.stringify(foods)); renderFoodLibrary(); renderPlanner(); }
  function savePlans(){localStorage.setItem("ellodi-weekly-plans-v1",JSON.stringify(plannedTrials));renderPlanner();}
  function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); renderAll(); }
  function saveMedicationSchedules(){localStorage.setItem("ellodi-medication-schedules-v1",JSON.stringify(medicationSchedules));renderMedicationSchedules();}
  function latestBM(){return entries.filter(e=>e.type==="bm").sort(sortNewest)[0]||null;}
  function renderBMReminder(){const sel=$("bmThreshold");if(!sel)return;sel.value=String(bmThresholdHours);const last=latestBM(),status=$("bmReminderStatus");if(!last){status.innerHTML='<span class="status-pill">No bowel movement logged yet</span><p class="small muted">The reminder starts after you log the first bowel movement.</p>';return;}const then=new Date(last.date+"T"+(last.time||"00:00")+":00"),hours=Math.max(0,(Date.now()-then.getTime())/3600000),remaining=bmThresholdHours-hours;status.innerHTML=remaining>0?`<span class="reminder-ok">Last logged ${esc(prettyDate(last.date))} at ${esc(prettyTime(last.time))}</span><p class="small muted">${Math.floor(hours)} hours elapsed · reminder in about ${Math.ceil(remaining)} hours.</p>`:`<span class="reminder-due">Reminder threshold reached</span><p class="small muted">${Math.floor(hours)} hours since the last logged bowel movement. This is a tracking prompt, not a medical assessment.</p>`;}

  function uid(){ return (crypto.randomUUID ? crypto.randomUUID() : Date.now()+"-"+Math.random().toString(16).slice(2)); }
  function esc(v){ return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function prettyDate(d){ if(!d)return ""; return new Date(d+"T12:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}); }
  function prettyTime(t){ if(!t)return ""; const [h,m]=t.split(":").map(Number); const d=new Date(); d.setHours(h,m,0,0); return d.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"}); }
  function dateTime(e){ return `${prettyDate(e.date)} · ${prettyTime(e.time)}`; }
  function startOfWeek(d){const x=new Date(d+"T12:00:00");const day=(x.getDay()+6)%7;x.setDate(x.getDate()-day);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`;}
  function bounds(){if(period==="day")return [anchor,anchor];if(period==="week"){const s=startOfWeek(anchor),d=new Date(s+"T12:00:00");d.setDate(d.getDate()+6);return [s,`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`];}const d=new Date(anchor+"T12:00:00");return [`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-01`,`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${new Date(d.getFullYear(),d.getMonth()+1,0).getDate()}`];}
  function inRange(e,from,to){return e.date>=from&&e.date<=to;}
  function currentEntries(){const [a,b]=bounds();return entries.filter(e=>inRange(e,a,b)).sort(sortNewest);}
  function sortNewest(a,b){return (b.date+" "+b.time).localeCompare(a.date+" "+a.time);}
  function rangeLabel(){const [a,b]=bounds();return a===b?prettyDate(a):`${prettyDate(a)} – ${prettyDate(b)}`;}
  function typeName(t){return ({food:"Food / feed",reaction:"Reaction",bm:"Bowel movement",med:"Medication"})[t]||t;}
  function titleFor(e){return ({food:e.name||"Food / feed",reaction:e.symptoms||"Reaction / symptoms",bm:"Bowel movement",med:e.medName||"Medication"})[e.type]||"Entry";}
  function detailFor(e){
    if(e.type==="food")return [e.kind,e.amount&&`Amount: ${e.amount}`,e.response&&`Response: ${e.response}`].filter(Boolean).join(" · ");
    if(e.type==="reaction")return [e.trigger&&`Possible trigger: ${e.trigger}`,e.onset&&`Onset: ${e.onset}`,e.severity&&`Severity: ${e.severity}`,e.duration&&`Duration: ${e.duration}`].filter(Boolean).join(" · ");
    if(e.type==="bm")return [e.color&&`Color: ${e.color}`,e.consistency&&`Consistency: ${e.consistency}`,e.mucus&&`Mucus: ${e.mucus}`,e.blood&&`Blood: ${e.blood}`].filter(Boolean).join(" · ");
    return [e.dose&&`Dose: ${e.dose}`,e.route&&`Route: ${e.route}`,e.doseStatus&&`Status: ${e.doseStatus}`].filter(Boolean).join(" · ");
  }
  function renderAll(){renderOverview();renderLists();renderSearch();renderFoodLibrary();renderPlanner();$("anchorDate").value=anchor;document.querySelectorAll(".period-button").forEach(b=>b.classList.toggle("active",b.dataset.period===period));}
  function renderOverview(){
    const list=currentEntries(),[a,b]=bounds();
    $("rangeTitle").textContent=period==="day"?"Daily snapshot":period==="week"?"Weekly snapshot":"Monthly snapshot";
    $("rangeSubtitle").textContent=rangeLabel();
    $("activityRange").textContent=period==="day"?"Selected day":period==="week"?"Selected week":"Selected month";
    $("foodCount").textContent=list.filter(e=>e.type==="food").length;
    $("reactionCount").textContent=list.filter(e=>e.type==="reaction").length;
    const lastBM=latestBM();$("bmCount").textContent=lastBM?prettyDate(lastBM.date):"—";
    $("medCount").textContent=list.filter(e=>e.type==="med").length;
    $("activityList").innerHTML=list.length?list.map(activityHTML).join(""):'<div class="empty-state">Nothing logged in this period yet. Use Quick Log to add the first entry.</div>';
  }
  function activityHTML(e){return `<div class="activity-item"><span class="type-dot ${e.type}"></span><time class="activity-time">${esc(prettyTime(e.time))}</time><div class="activity-main"><b>${esc(titleFor(e))}</b><p>${esc(detailFor(e))}${e.notes?" · "+esc(e.notes):""}</p></div></div>`;}
  function cardHTML(e){return `<article class="record-card"><span class="type-dot ${e.type}"></span><div class="record-content"><div class="record-meta"><time>${esc(dateTime(e))}</time><span class="record-type">${esc(typeName(e.type))}</span></div><h4>${esc(titleFor(e))}</h4>${detailFor(e)?`<p>${esc(detailFor(e))}</p>`:""}${e.notes?`<p class="notes">${esc(e.notes)}</p>`:""}</div><div class="record-actions"><button class="mini-button" data-edit="${esc(e.id)}">Edit</button><button class="mini-button" data-delete="${esc(e.id)}">Delete</button></div></article>`;}
  function renderLists(){renderBMReminder();renderMedicationSchedules();const list=currentEntries();for(const [type,id] of [["food","foodList"],["reaction","reactionList"],["bm","bmList"],["med","medList"]]){const subset=list.filter(e=>e.type===type);$(id).innerHTML=subset.length?subset.map(cardHTML).join(""):'<div class="panel empty-state">No entries in this date range.</div>';}}
  function allSearchText(e){return [e.date,e.time,e.type,...Object.values(e)].join(" ").toLowerCase();}
  function renderSearch(){const q=$("globalSearch").value.trim().toLowerCase();if(!q){$("searchResults").innerHTML='<p class="muted">Search all saved entries, not just the selected date range.</p>';$("searchCount").textContent="";return;}const found=entries.filter(e=>allSearchText(e).includes(q)).sort(sortNewest).slice(0,60);$("searchCount").textContent=`${found.length} match${found.length===1?"":"es"}${found.length===60?" (first 60)":""}`;$("searchResults").innerHTML=found.length?found.map(e=>`<div class="search-result"><time>${esc(dateTime(e))}</time><div><b>${esc(titleFor(e))} · ${esc(typeName(e.type))}</b><p>${esc(detailFor(e))} ${esc(e.notes||"")}</p></div></div>`).join(""):'<p class="empty-state">No matching entries found.</p>';}

  const foodStatuses = {untested:"Untested",introduced:"Introduced",tolerated:"Tolerated",suspected:"Suspected trigger",confirmed:"Confirmed trigger"};
  function renderFoodLibrary(){
    const summary=Object.entries(foodStatuses).map(([key,label])=>`<div class="library-stat"><b>${foods.filter(f=>f.status===key).length}</b><span>${esc(label)}</span></div>`).join("");
    $("librarySummary").innerHTML=summary;
    const query=($("librarySearch").value||"").trim().toLowerCase();
    const shown=foods.filter(f=>(f.name+" "+(f.notes||"")).toLowerCase().includes(query)).sort((a,b)=>a.name.localeCompare(b.name));
    $("libraryCount").textContent=`${shown.length} food${shown.length===1?"":"s"}`;
    $("foodLibraryList").innerHTML=shown.length?shown.map(f=>`<article class="library-card"><div><h4>${esc(f.name)}</h4><span class="status-pill status-${esc(f.status)}">${esc(foodStatuses[f.status]||"Untested")}</span>${f.risk?`<span class="small muted"> · Research group: ${esc(f.risk)}</span>`:""}${f.outcome&&f.outcome!=="unknown"?`<p><span class="outcome-dot outcome-${esc(f.outcome)}"></span>${esc(({green:"No reaction observed",orange:"Uncertain symptoms",red:"Reaction recorded"})[f.outcome]||f.outcome)}</p>`:""}${f.date?`<p>First introduced: ${esc(prettyDate(f.date))}</p>`:""}${f.notes?`<p>${esc(f.notes)}</p>`:""}</div><div class="library-actions"><select aria-label="Change status for ${esc(f.name)}" data-food-status="${esc(f.id)}">${Object.entries(foodStatuses).map(([k,v])=>`<option value="${k}" ${f.status===k?"selected":""}>${esc(v)}</option>`).join("")}</select><button class="mini-button" data-food-edit="${esc(f.id)}">Edit</button><button class="mini-button" data-food-delete="${esc(f.id)}">Delete</button></div></article>`).join(""):'<div class="panel empty-state">No foods saved yet. Add foods as you introduce them, or use this library to build a history of foods Ellodi has tried.</div>';
  }
  function openFoodDialog(food=null){
    $("foodForm").reset();$("libraryFoodId").value=food?.id||"";
    $("foodDialogTitle").textContent=food?"Edit food":"Add a food";
    $("libraryFoodName").value=food?.name||"";$("libraryFoodStatus").value=food?.status||"untested";
    $("libraryFoodDate").value=food?.date||"";$("libraryFoodNotes").value=food?.notes||"";
    $("foodDialog").showModal();
  }
  $("addLibraryFood").addEventListener("click",()=>openFoodDialog());
  $("foodForm").addEventListener("submit",ev=>{
    ev.preventDefault();
    const id=$("libraryFoodId").value||uid();
    const item={id,name:$("libraryFoodName").value.trim(),status:$("libraryFoodStatus").value,date:$("libraryFoodDate").value,notes:$("libraryFoodNotes").value.trim()};
    const index=foods.findIndex(f=>f.id===id);if(index>=0)foods[index]=item;else foods.push(item);
    $("foodDialog").close();saveFoods();
  });
  $("closeFoodDialog").addEventListener("click",()=>$("foodDialog").close());
  $("cancelFoodDialog").addEventListener("click",()=>$("foodDialog").close());
  $("librarySearch").addEventListener("input",renderFoodLibrary);
  document.addEventListener("change",ev=>{
    const select=ev.target.closest("[data-food-status]");
    if(select){const item=foods.find(f=>f.id===select.dataset.foodStatus);if(item){item.status=select.value;saveFoods();}}
  });
  document.addEventListener("click",ev=>{
    const edit=ev.target.closest("[data-food-edit]"),del=ev.target.closest("[data-food-delete]");
    if(edit){const item=foods.find(f=>f.id===edit.dataset.foodEdit);if(item)openFoodDialog(item);}
    if(del){const item=foods.find(f=>f.id===del.dataset.foodDelete);if(item&&confirm(`Delete ${item.name} from the food library?`)){foods=foods.filter(f=>f.id!==item.id);saveFoods();}}
  });


  const riskLabels={low:"Lower risk",moderate:"Moderate risk",high:"Higher risk"};
  const outcomeLabels={unknown:"Not yet tried",green:"No reaction observed",orange:"Uncertain / unsure",red:"Reaction recorded"};
  function outcomeFromResponse(response){if(["No symptoms noticed","Tolerated"].includes(response))return "green";if(response==="Possible symptoms")return "orange";if(response==="Symptoms followed")return "red";return "unknown";}
  function weekDates(start){return Array.from({length:7},(_,i)=>{const d=new Date(start+"T12:00:00");d.setDate(d.getDate()+i);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;});}
  function renderPlanner(){
    if(!$("plannerWeek"))return;
    const selected=$("plannerWeek").value||startOfWeek(today());if(!$("plannerWeek").value)$("plannerWeek").value=selected;
    const days=weekDates(selected),names=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
    $("weeklySchedule").innerHTML=days.map((date,i)=>{const items=plannedTrials.filter(p=>p.date===date);return `<div class="day-column"><h4>${names[i]}</h4><div class="day-date">${esc(prettyDate(date))}</div>${items.length?items.map(item=>{const f=foods.find(x=>x.id===item.foodId);return `<div class="planned-food ${item.logged?"is-logged":""}"><b>${item.logged?"✓ ":""}${esc(f?.name||item.name)}</b><span class="small muted">${item.logged?"Logged as given · ":"Planned · "}${esc(riskLabels[f?.risk]||"Risk group not set")}</span><select data-plan-outcome="${esc(item.id)}" aria-label="Outcome for ${esc(item.name)}">${Object.entries(outcomeLabels).map(([k,v])=>`<option value="${k}" ${item.outcome===k?"selected":""}>${v}</option>`).join("")}</select><button class="mini-button" data-plan-remove="${esc(item.id)}">Remove</button></div>`;}).join(""):'<p class="small muted">No foods planned</p>'}</div>`;}).join("");
    const grouped={low:[],moderate:[],high:[]};foods.filter(f=>f.risk).forEach(f=>grouped[f.risk]?.push(f));
    $("riskLists").innerHTML=Object.entries(grouped).map(([risk,list])=>`<div class="risk-column ${risk}"><h4>${riskLabels[risk]} · ${list.length}</h4>${list.sort((a,b)=>a.name.localeCompare(b.name)).map(f=>`<div class="risk-food"><span><span class="outcome-dot outcome-${esc(f.outcome||"unknown")}"></span>${esc(f.name)}</span><span class="risk-actions"><select data-outcome-change="${esc(f.id)}" aria-label="Observed outcome for ${esc(f.name)}"><option value="unknown" ${(f.outcome||"unknown")==="unknown"?"selected":""}>Not tried</option><option value="green" ${f.outcome==="green"?"selected":""}>No reaction</option><option value="orange" ${f.outcome==="orange"?"selected":""}>Uncertain</option><option value="red" ${f.outcome==="red"?"selected":""}>Reaction</option></select><select data-risk-change="${esc(f.id)}" aria-label="Risk category for ${esc(f.name)}">${Object.entries(riskLabels).map(([k,v])=>`<option value="${k}" ${f.risk===k?"selected":""}>${v}</option>`).join("")}</select></span></div>`).join("")}<form class="risk-add" data-risk-add="${risk}"><input name="food" placeholder="Add food…" aria-label="Add ${riskLabels[risk]} food"><button type="submit">Add</button></form></div>`).join("");
    $("knownFoods").innerHTML=foods.map(f=>`<option value="${esc(f.name)}">`).join("");
  }
  function addPlan(name,date){let food=foods.find(f=>f.name.toLowerCase()===name.toLowerCase());if(!food){food={id:uid(),name,status:"untested",risk:"",outcome:"unknown",isReference:false};foods.push(food);localStorage.setItem("ellodi-food-library-v1",JSON.stringify(foods));}plannedTrials.push({id:uid(),foodId:food.id,name:food.name,date,outcome:"unknown"});savePlans();}
  $("plannerWeek").value=startOfWeek(today());$("plannerWeek").addEventListener("change",renderPlanner);
  $("planFoodDate").value=today();$("addPlannedFood").addEventListener("click",()=>{const name=$("planFoodName").value.trim(),date=$("planFoodDate").value;if(!name||!date){alert("Enter a food and planned date.");return;}addPlan(name,date);$("planFoodName").value="";});
  document.addEventListener("change",ev=>{const risk=ev.target.closest("[data-risk-change]");if(risk){const f=foods.find(x=>x.id===risk.dataset.riskChange);if(f){f.risk=risk.value;f.isReference=false;saveFoods();}}const observed=ev.target.closest("[data-outcome-change]");if(observed){const f=foods.find(x=>x.id===observed.dataset.outcomeChange);if(f){f.outcome=observed.value;saveFoods();}}const out=ev.target.closest("[data-plan-outcome]");if(out){const p=plannedTrials.find(x=>x.id===out.dataset.planOutcome);if(p){p.outcome=out.value;savePlans();}}});
  document.addEventListener("submit",ev=>{const form=ev.target.closest("[data-risk-add]");if(form){ev.preventDefault();const name=form.elements.food.value.trim();if(!name)return;const risk=form.dataset.risk;let f=foods.find(x=>x.name.toLowerCase()===name.toLowerCase());if(f){f.risk=risk;f.isReference=false;}else foods.push({id:uid(),name,status:"untested",risk,outcome:"unknown",isReference:false});saveFoods();}});
  document.addEventListener("click",ev=>{const remove=ev.target.closest("[data-plan-remove]");if(remove){plannedTrials=plannedTrials.filter(p=>p.id!==remove.dataset.planRemove);savePlans();}});

  function renderMedicationSchedules(){
    const host=$("medicationSchedules");if(!host)return;
    host.innerHTML=medicationSchedules.length?medicationSchedules.map(m=>`<article class="schedule-card ${m.enabled===false?"is-paused":""}"><div class="schedule-card-main"><b>${esc(m.name)}</b><span>${esc(m.dose||"Dose not specified")}</span><small>${(m.times||[]).map(prettyTime).join(" · ")}${m.notes?" · "+esc(m.notes):""}</small></div><span class="soft-tag">${m.enabled===false?"Paused":"Active"}</span><div class="schedule-card-actions"><button class="mini-button" data-med-schedule-edit="${esc(m.id)}">Edit</button><button class="mini-button" data-med-schedule-toggle="${esc(m.id)}">${m.enabled===false?"Resume":"Pause"}</button><button class="mini-button" data-med-schedule-delete="${esc(m.id)}">Delete</button></div></article>`).join(""):'<div class="empty-state">No medication reminders set up yet. Add a medication to create a schedule.</div>';
    const due=$("dueMedicationReminders");const now=new Date(),day=today(),current=now.toTimeString().slice(0,5);let reminders=[];
    medicationSchedules.filter(m=>m.enabled!==false).forEach(m=>(m.times||[]).forEach(time=>{const key=`${m.id}|${day}|${time}`;const logged=entries.some(e=>e.type==="med"&&e.scheduleKey===key);if(!logged&&time<=current)reminders.push({m,time,key});}));
    due.innerHTML=reminders.length?'<h4>Due today</h4>'+reminders.map(x=>`<div class="due-reminder"><div><b>${esc(x.m.name)}</b><small>${esc(x.m.dose||"Dose unspecified")} · scheduled ${esc(prettyTime(x.time))}</small></div><div><button class="mini-button" data-dose-status="given" data-schedule-key="${esc(x.key)}" data-schedule-id="${esc(x.m.id)}">Mark given</button><button class="mini-button" data-dose-status="skipped" data-schedule-key="${esc(x.key)}" data-schedule-id="${esc(x.m.id)}">Skipped</button></div></div>`).join(""):'<p class="small muted">No scheduled doses are currently overdue.</p>';
    $("notificationStatus").textContent=!("Notification" in window)?"Notifications are not supported in this browser.":Notification.permission==="granted"?"Notifications enabled in this browser.":Notification.permission==="denied"?"Notifications blocked in browser settings.":"Notifications not enabled.";
  }
  function openMedicationSchedule(m=null){$("medScheduleForm").reset();$("medScheduleId").value=m?.id||"";$("medScheduleTitle").textContent=m?"Edit medication reminder":"Add medication reminder";$("scheduleMedName").value=m?.name||"";$("scheduleMedDose").value=m?.dose||"";$("scheduleMedTimes").value=(m?.times||[]).join(", ");$("scheduleMedNotes").value=m?.notes||"";$("scheduleMedEnabled").checked=m?.enabled!==false;$("scheduleMedNotify").checked=m?.notify!==false;$("medScheduleDialog").showModal();}
  $("addMedicationSchedule").addEventListener("click",()=>openMedicationSchedule());
  $("closeMedSchedule").addEventListener("click",()=>$("medScheduleDialog").close());$("cancelMedSchedule").addEventListener("click",()=>$("medScheduleDialog").close());
  $("medScheduleForm").addEventListener("submit",ev=>{ev.preventDefault();const name=$("scheduleMedName").value.trim(),times=$("scheduleMedTimes").value.split(",").map(x=>x.trim()).filter(Boolean);if(!times.length||times.some(t=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))){alert("Enter one or more valid 24-hour times, such as 08:00, 20:00.");return;}const id=$("medScheduleId").value||uid(),item={id,name,dose:$("scheduleMedDose").value.trim(),times:[...new Set(times)].sort(),notes:$("scheduleMedNotes").value.trim(),enabled:$("scheduleMedEnabled").checked,notify:$("scheduleMedNotify").checked};const i=medicationSchedules.findIndex(x=>x.id===id);if(i>=0)medicationSchedules[i]=item;else medicationSchedules.push(item);$("medScheduleDialog").close();saveMedicationSchedules();});
  $("enableNotifications").addEventListener("click",async()=>{if("Notification" in window){try{await Notification.requestPermission();renderMedicationSchedules();}catch{}}});
  $("bmThreshold").addEventListener("change",ev=>{bmThresholdHours=Number(ev.target.value)||48;localStorage.setItem("ellodi-bm-threshold-hours",String(bmThresholdHours));renderBMReminder();});
  document.addEventListener("click",ev=>{const edit=ev.target.closest("[data-med-schedule-edit]");const toggle=ev.target.closest("[data-med-schedule-toggle]");const del=ev.target.closest("[data-med-schedule-delete]");const dose=ev.target.closest("[data-dose-status]");if(edit){const m=medicationSchedules.find(x=>x.id===edit.dataset.medScheduleEdit);if(m)openMedicationSchedule(m);}if(toggle){const m=medicationSchedules.find(x=>x.id===toggle.dataset.medScheduleToggle);if(m){m.enabled=m.enabled===false;saveMedicationSchedules();}}if(del){const m=medicationSchedules.find(x=>x.id===del.dataset.medScheduleDelete);if(m&&confirm(`Delete reminders for ${m.name}? Existing dose records will remain.`)){medicationSchedules=medicationSchedules.filter(x=>x.id!==m.id);saveMedicationSchedules();}}if(dose){const m=medicationSchedules.find(x=>x.id===dose.dataset.scheduleId);if(m){const [sid,date,time]=dose.dataset.scheduleKey.split("|");entries.push({id:uid(),type:"med",date,time,medName:m.name,dose:m.dose,route:"By mouth",reason:"Scheduled dose",response:dose.dataset.doseStatus==="skipped"?"Skipped":"Given",doseStatus:dose.dataset.doseStatus,scheduleId:m.id,scheduleKey:dose.dataset.scheduleKey});save();}}});
  function checkMedicationNotifications(){if(!("Notification" in window)||Notification.permission!=="granted")return;const now=new Date(),day=today(),current=now.toTimeString().slice(0,5);medicationSchedules.filter(m=>m.enabled!==false&&m.notify!==false).forEach(m=>(m.times||[]).forEach(time=>{const key=`${m.id}|${day}|${time}`,logged=entries.some(e=>e.type==="med"&&e.scheduleKey===key);if(!logged&&time<=current&&time>=new Date(now.getTime()-10*60000).toTimeString().slice(0,5)){const sentKey="ellodi-notified-"+key;if(!sessionStorage.getItem(sentKey)){new Notification(`Medication reminder: ${m.name}`,{body:`${m.dose||"Dose not specified"} · scheduled ${prettyTime(time)}`});sessionStorage.setItem(sentKey,"1");}}}));}
  setInterval(()=>{checkMedicationNotifications();renderMedicationSchedules();renderBMReminder();},60000);

  const fields={
    food:`<div class="dynamic-grid">
      <label>Food / drink / feed name<input name="name" required placeholder="e.g. breastmilk, pear puree"></label>
      <label>Type<select name="kind"><option>Breastmilk</option><option>Formula</option><option>Solid food</option><option>Water</option><option>Other</option></select></label>
      <label>Amount<input name="amount" placeholder="e.g. 90 mL, 1 tsp, 2 bites"></label>
      <label>Response<select name="response"><option value="">Not recorded / unsure</option><option>No symptoms noticed</option><option>Tolerated</option><option>Possible symptoms</option><option>Symptoms followed</option></select></label>
      <label class="wide">Preparation / ingredients / brand<input name="ingredients" placeholder="Ingredients, brand, preparation, texture…"></label>
    </div>`,
    reaction:`<div class="dynamic-grid">
      <label class="wide">Symptoms observed<input name="symptoms" required placeholder="e.g. repeated vomiting, pallor, unusual tiredness"></label>
      <label>Possible trigger<input name="trigger" placeholder="Food / feed / unknown"></label>
      <label>Symptom onset time<input name="onset" type="time"></label>
      <label>Severity<select name="severity"><option value="">Not rated</option><option>Mild</option><option>Moderate</option><option>Severe</option></select></label>
      <label>Duration<input name="duration" placeholder="e.g. 45 minutes, ongoing"></label>
      <label class="wide">Symptom sequence / appearance<textarea name="sequence" rows="2" placeholder="What happened first? What followed? Appearance, behavior, breathing, color…"></textarea></label>
      <label>Food-to-symptom interval<input name="interval" placeholder="e.g. about 2 hours"></label>
      <label>Recovery / treatment<input name="recovery" placeholder="What helped? When back to baseline?"></label>
    </div>`,
    bm:`<div class="dynamic-grid">
      <label>Color<select name="color"><option value="">Select…</option><option>Yellow / mustard</option><option>Green</option><option>Brown</option><option>Orange</option><option>Black</option><option>White / pale</option><option>Red / blood-tinged</option><option>Other / mixed</option></select></label>
      <label>Consistency<select name="consistency"><option value="">Select…</option><option>Watery</option><option>Loose</option><option>Soft / pasty</option><option>Formed</option><option>Hard / pellet-like</option><option>Stringy</option><option>Jelly-like</option></select></label>
      <label>Mucus<select name="mucus"><option value="">Select…</option><option>None noticed</option><option>Small amount</option><option>Moderate</option><option>Large amount</option><option>Stringy / jelly-like</option></select></label>
      <label>Blood<select name="blood"><option value="">Select…</option><option>None noticed</option><option>Possible</option><option>Visible</option></select></label>
      <label>Amount<input name="amount" placeholder="Small / medium / large"></label>
      <label>Straining / discomfort<input name="discomfort" placeholder="None / mild / notable / details"></label>
    </div>`,
    med:`<div class="dynamic-grid">
      <label>Medication name<input name="medName" required placeholder="e.g. prescribed medication"></label>
      <label>Dose<input name="dose" placeholder="e.g. 2.5 mg, 2 mL"></label>
      <label>Route<select name="route"><option>By mouth</option><option>Other</option></select></label>
      <label>Reason / purpose<input name="reason" placeholder="Optional"></label>
      <label class="wide">Response / side effects<input name="response" placeholder="Optional observations after dose"></label>
    </div>`
  };
  function openForm(type,entry=null){
    $("entryForm").reset();$("entryId").value=entry?.id||"";$("entryType").value=type;
    $("formTitle").textContent=entry?"Edit "+typeName(type):"Add "+typeName(type);
    $("formEyebrow").textContent=entry?"UPDATE ENTRY":"NEW ENTRY";
    $("entryDate").value=entry?.date||anchor;$("entryTime").value=entry?.time||new Date().toTimeString().slice(0,5);
    $("dynamicFields").innerHTML=fields[type];
    if(entry){for(const [key,val] of Object.entries(entry)){const input=document.querySelector(`#dynamicFields [name="${key}"]`);if(input)input.value=val??"";}}
    $("entryDialog").showModal();
  }
  function readForm(){const type=$("entryType").value;const obj={id:$("entryId").value||uid(),type,date:$("entryDate").value,time:$("entryTime").value,notes:$("entryNotes").value.trim()};$("dynamicFields").querySelectorAll("[name]").forEach(el=>obj[el.name]=el.value.trim());return obj;}
  $("entryForm").addEventListener("submit",ev=>{ev.preventDefault();const e=readForm();if(!e.date||!e.time)return;const i=entries.findIndex(x=>x.id===e.id);if(i>=0)entries[i]=e;else entries.push(e);if(e.type==="food"&&e.name){let f=foods.find(x=>x.name.toLowerCase()===e.name.toLowerCase());if(!f){f={id:uid(),name:e.name,status:"introduced",risk:"",outcome:"unknown",isReference:false};foods.push(f);}f.status="introduced";const outcome=outcomeFromResponse(e.response);if(outcome!=="unknown")f.outcome=outcome;f.date=f.date||e.date;localStorage.setItem("ellodi-food-library-v1",JSON.stringify(foods));plannedTrials.forEach(p=>{if(p.foodId===f.id||p.name.toLowerCase()===e.name.toLowerCase()){p.logged=true;if(outcome!=="unknown")p.outcome=outcome;}});localStorage.setItem("ellodi-weekly-plans-v1",JSON.stringify(plannedTrials));}$("entryDialog").close();save();});
  function setTab(tab){activeTab=tab;document.querySelectorAll(".nav-tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+tab));}
  document.querySelectorAll(".nav-tab").forEach(b=>b.addEventListener("click",()=>setTab(b.dataset.tab)));
  document.querySelectorAll("[data-open-type]").forEach(b=>b.addEventListener("click",()=>openForm(b.dataset.openType)));
  $("addEntryTop").addEventListener("click",()=>openForm("food"));$("addEntryOverview").addEventListener("click",()=>openForm("food"));
  document.querySelectorAll(".period-button").forEach(b=>b.addEventListener("click",()=>{period=b.dataset.period;renderAll();}));
  $("anchorDate").value=anchor;$("anchorDate").addEventListener("change",e=>{anchor=e.target.value||today();renderAll();});
  function shiftDate(dir){const d=new Date(anchor+"T12:00:00");if(period==="day")d.setDate(d.getDate()+dir);else if(period==="week")d.setDate(d.getDate()+7*dir);else d.setMonth(d.getMonth()+dir);anchor=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;renderAll();}
  $("prevPeriod").addEventListener("click",()=>shiftDate(-1));$("nextPeriod").addEventListener("click",()=>shiftDate(1));$("todayBtn").addEventListener("click",()=>{anchor=today();renderAll();});
  $("globalSearch").addEventListener("input",renderSearch);
  document.addEventListener("click",ev=>{const edit=ev.target.closest("[data-edit]");const del=ev.target.closest("[data-delete]");if(edit){const e=entries.find(x=>x.id===edit.dataset.edit);if(e)openForm(e.type,e);}if(del){const e=entries.find(x=>x.id===del.dataset.delete);if(e&&confirm(`Delete this ${typeName(e.type).toLowerCase()} entry? This cannot be undone.`)){entries=entries.filter(x=>x.id!==e.id);save();}}});
  $("cancelEntry").addEventListener("click",()=>$("entryDialog").close());document.querySelector(".close-dialog").addEventListener("click",()=>$("entryDialog").close());

  function reportEntries(from,to,q=""){return entries.filter(e=>inRange(e,from,to)&&(!q||allSearchText(e).includes(q.toLowerCase()))).sort((a,b)=>(a.date+" "+a.time).localeCompare(b.date+" "+b.time));}
  function reportRow(e){const details=[detailFor(e),e.type==="food"&&e.ingredients?`Ingredients/preparation: ${e.ingredients}`:"",e.type==="reaction"&&e.sequence?`Sequence: ${e.sequence}`:"",e.type==="reaction"&&e.interval?`Food-to-symptom interval: ${e.interval}`:"",e.type==="reaction"&&e.recovery?`Recovery/treatment: ${e.recovery}`:"",e.type==="bm"&&e.discomfort?`Discomfort: ${e.discomfort}`:"",e.type==="med"&&e.reason?`Reason: ${e.reason}`:"",e.type==="med"&&e.response?`Response: ${e.response}`:"",e.notes].filter(Boolean).join(" | ");return `<tr><td>${esc(dateTime(e))}</td><td>${esc(typeName(e.type))}</td><td><b>${esc(titleFor(e))}</b><br>${esc(details)}</td></tr>`;}
  function generateReport(){
    const from=$("reportFrom").value,to=$("reportTo").value,q=$("reportSearch").value.trim();
    if(!from||!to||from>to){alert("Please choose a valid date range.");return;}
    const list=reportEntries(from,to,q);
    const count=t=>list.filter(e=>e.type===t).length;
    const sections=[["Reactions","reaction"],["Food & feeds","food"],["Bowel movements","bm"],["Medications","med"]];
    let html=`<h3>Ellodi — Care Journal Summary</h3><p><b>Date range:</b> ${esc(prettyDate(from))} through ${esc(prettyDate(to))}<br><b>Entries:</b> ${list.length} total · ${count("reaction")} reactions · ${count("food")} food/feed · ${count("bm")} bowel movements · ${count("med")} medication doses</p>`;
    for(const [label,type] of sections){
      const group=list.filter(e=>e.type===type);
      html+=`<h4>${label} (${group.length})</h4>`;
      if(group.length){
        html+='<table class="report-table"><thead><tr><th style="width:145px">Date & time</th><th style="width:105px">Category</th><th>Details</th></tr></thead><tbody>';
        html+=group.map(reportRow).join("");
        html+='</tbody></table>';
      } else { html+='<p>No entries recorded in this category for this range.</p>'; }
    }
    html+='<p class="small">Prepared from entries saved in this browser. This is a record of observations, not a medical interpretation.</p>';
    $("doctorReport").innerHTML=html;
  }
  $("generateReport").addEventListener("click",generateReport);$("printReport").addEventListener("click",()=>{if(!$("doctorReport").querySelector("table"))generateReport();window.print();});
  $("reportFrom").value= new Date(Date.now()-6*86400000).toISOString().slice(0,10);$("reportTo").value=today();
  $("exportCsv").addEventListener("click",()=>{const from=$("reportFrom").value,to=$("reportTo").value;if(!from||!to||from>to){alert("Please choose a valid date range.");return;}const list=reportEntries(from,to,$("reportSearch").value.trim());const keys=["date","time","type","name","kind","amount","response","ingredients","symptoms","trigger","onset","severity","duration","sequence","interval","recovery","color","consistency","mucus","blood","discomfort","medName","dose","route","reason","notes"];const csv=[keys.join(","),...list.map(e=>keys.map(k=>`"${String(e[k]??"").replace(/"/g,'""')}"`).join(","))].join("\r\n");download(new Blob([csv],{type:"text/csv;charset=utf-8"}),`ellodi-journal-${from}-to-${to}.csv`);});
  function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
  $("exportJsonBtn").addEventListener("click",()=>download(new Blob([JSON.stringify({app:"Ellodi Care Tracker",version:3,exportedAt:new Date().toISOString(),entries,foods,plannedTrials,medicationSchedules,bmThresholdHours},null,2)],{type:"application/json"}),`ellodi-tracker-backup-${today()}.json`));
  $("exportJsonBtn").addEventListener("contextmenu",ev=>ev.preventDefault());
  $("importJsonBtn").addEventListener("click",()=>$("importFile").click());
  $("importFile").addEventListener("change",async ev=>{const file=ev.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!Array.isArray(data.entries))throw new Error();if(confirm(`Restore ${data.entries.length} journal entries and ${(data.foods||[]).length} foods? This replaces the current data in this browser.`)){entries=data.entries;foods=Array.isArray(data.foods)?data.foods:[];plannedTrials=Array.isArray(data.plannedTrials)?data.plannedTrials:[];medicationSchedules=Array.isArray(data.medicationSchedules)?data.medicationSchedules:[];bmThresholdHours=Number(data.bmThresholdHours)||48;localStorage.setItem("ellodi-medication-schedules-v1",JSON.stringify(medicationSchedules));localStorage.setItem("ellodi-bm-threshold-hours",String(bmThresholdHours));localStorage.setItem("ellodi-food-library-v1",JSON.stringify(foods));localStorage.setItem("ellodi-weekly-plans-v1",JSON.stringify(plannedTrials));save();alert("Backup restored.");}}catch{alert("That file doesn't look like a valid tracker backup.");}ev.target.value="";});
  ensureRiskLibrary();
  renderAll();
})();