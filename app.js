(() => {
  "use strict";
  const STORAGE_KEY = "ellodi-care-tracker-v1";
  const $ = (id) => document.getElementById(id);
  const today = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
  let entries = loadEntries();
  let foods = loadFoods();
  let period = "day";
  let anchor = today();
  let activeTab = "overview";

  function loadEntries(){ try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; } }
  function loadFoods(){ try { return JSON.parse(localStorage.getItem("ellodi-food-library-v1") || "[]"); } catch { return []; } }
  function saveFoods(){ localStorage.setItem("ellodi-food-library-v1", JSON.stringify(foods)); renderFoodLibrary(); }
  function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); renderAll(); }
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
    return [e.dose&&`Dose: ${e.dose}`,e.route&&`Route: ${e.route}`].filter(Boolean).join(" · ");
  }
  function renderAll(){renderOverview();renderLists();renderSearch();renderFoodLibrary();$("anchorDate").value=anchor;document.querySelectorAll(".period-button").forEach(b=>b.classList.toggle("active",b.dataset.period===period));}
  function renderOverview(){
    const list=currentEntries(),[a,b]=bounds();
    $("rangeTitle").textContent=period==="day"?"Daily snapshot":period==="week"?"Weekly snapshot":"Monthly snapshot";
    $("rangeSubtitle").textContent=rangeLabel();
    $("activityRange").textContent=period==="day"?"Selected day":period==="week"?"Selected week":"Selected month";
    $("foodCount").textContent=list.filter(e=>e.type==="food").length;
    $("reactionCount").textContent=list.filter(e=>e.type==="reaction").length;
    $("bmCount").textContent=list.filter(e=>e.type==="bm").length;
    $("medCount").textContent=list.filter(e=>e.type==="med").length;
    $("activityList").innerHTML=list.length?list.map(activityHTML).join(""):'<div class="empty-state">Nothing logged in this period yet. Use Quick Log to add the first entry.</div>';
  }
  function activityHTML(e){return `<div class="activity-item"><span class="type-dot ${e.type}"></span><time class="activity-time">${esc(prettyTime(e.time))}</time><div class="activity-main"><b>${esc(titleFor(e))}</b><p>${esc(detailFor(e))}${e.notes?" · "+esc(e.notes):""}</p></div></div>`;}
  function cardHTML(e){return `<article class="record-card"><span class="type-dot ${e.type}"></span><div class="record-content"><div class="record-meta"><time>${esc(dateTime(e))}</time><span class="record-type">${esc(typeName(e.type))}</span></div><h4>${esc(titleFor(e))}</h4>${detailFor(e)?`<p>${esc(detailFor(e))}</p>`:""}${e.notes?`<p class="notes">${esc(e.notes)}</p>`:""}</div><div class="record-actions"><button class="mini-button" data-edit="${esc(e.id)}">Edit</button><button class="mini-button" data-delete="${esc(e.id)}">Delete</button></div></article>`;}
  function renderLists(){const list=currentEntries();for(const [type,id] of [["food","foodList"],["reaction","reactionList"],["bm","bmList"],["med","medList"]]){const subset=list.filter(e=>e.type===type);$(id).innerHTML=subset.length?subset.map(cardHTML).join(""):'<div class="panel empty-state">No entries in this date range.</div>';}}
  function allSearchText(e){return [e.date,e.time,e.type,...Object.values(e)].join(" ").toLowerCase();}
  function renderSearch(){const q=$("globalSearch").value.trim().toLowerCase();if(!q){$("searchResults").innerHTML='<p class="muted">Search all saved entries, not just the selected date range.</p>';$("searchCount").textContent="";return;}const found=entries.filter(e=>allSearchText(e).includes(q)).sort(sortNewest).slice(0,60);$("searchCount").textContent=`${found.length} match${found.length===1?"":"es"}${found.length===60?" (first 60)":""}`;$("searchResults").innerHTML=found.length?found.map(e=>`<div class="search-result"><time>${esc(dateTime(e))}</time><div><b>${esc(titleFor(e))} · ${esc(typeName(e.type))}</b><p>${esc(detailFor(e))} ${esc(e.notes||"")}</p></div></div>`).join(""):'<p class="empty-state">No matching entries found.</p>';}

  const foodStatuses = {untested:"Untested",introduced:"Introduced",tolerated:"Tolerated",suspected:"Suspected trigger",confirmed:"Confirmed trigger"};
  function renderFoodLibrary(){
    const summary=Object.entries(foodStatuses).map(([key,label])=>`<div class="library-stat"><b>${foods.filter(f=>f.status===key).length}</b><span>${esc(label)}</span></div>`).join("");
    $("librarySummary").innerHTML=summary;
    const query=($("librarySearch").value||"").trim().toLowerCase();
    const shown=foods.filter(f=>(f.name+" "+(f.notes||"")).toLowerCase().includes(query)).sort((a,b)=>a.name.localeCompare(b.name));
    $("libraryCount").textContent=`${shown.length} food${shown.length===1?"":"s"}`;
    $("foodLibraryList").innerHTML=shown.length?shown.map(f=>`<article class="library-card"><div><h4>${esc(f.name)}</h4><span class="status-pill status-${esc(f.status)}">${esc(foodStatuses[f.status]||"Untested")}</span>${f.date?`<p>First introduced: ${esc(prettyDate(f.date))}</p>`:""}${f.notes?`<p>${esc(f.notes)}</p>`:""}</div><div class="library-actions"><select aria-label="Change status for ${esc(f.name)}" data-food-status="${esc(f.id)}">${Object.entries(foodStatuses).map(([k,v])=>`<option value="${k}" ${f.status===k?"selected":""}>${esc(v)}</option>`).join("")}</select><button class="mini-button" data-food-edit="${esc(f.id)}">Edit</button><button class="mini-button" data-food-delete="${esc(f.id)}">Delete</button></div></article>`).join(""):'<div class="panel empty-state">No foods saved yet. Add foods as you introduce them, or use this library to build a history of foods Ellodi has tried.</div>';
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
  $("entryForm").addEventListener("submit",ev=>{ev.preventDefault();const e=readForm();if(!e.date||!e.time)return;const i=entries.findIndex(x=>x.id===e.id);if(i>=0)entries[i]=e;else entries.push(e);$("entryDialog").close();save();});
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
  $("exportJsonBtn").addEventListener("click",()=>download(new Blob([JSON.stringify({app:"Ellodi Care Tracker",version:2,exportedAt:new Date().toISOString(),entries,foods},null,2)],{type:"application/json"}),`ellodi-tracker-backup-${today()}.json`));
  $("exportJsonBtn").addEventListener("contextmenu",ev=>ev.preventDefault());
  $("importJsonBtn").addEventListener("click",()=>$("importFile").click());
  $("importFile").addEventListener("change",async ev=>{const file=ev.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!Array.isArray(data.entries))throw new Error();if(confirm(`Restore ${data.entries.length} journal entries and ${(data.foods||[]).length} foods? This replaces the current data in this browser.`)){entries=data.entries;foods=Array.isArray(data.foods)?data.foods:[];localStorage.setItem("ellodi-food-library-v1",JSON.stringify(foods));save();alert("Backup restored.");}}catch{alert("That file doesn't look like a valid tracker backup.");}ev.target.value="";});
  renderAll();
})();