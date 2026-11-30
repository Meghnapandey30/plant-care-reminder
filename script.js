/* PlantCare — frontend application with browser storage */
const STORAGE_KEY = "plantcare_plants_v2";
const plantPhotos = {
  "Indoor foliage":"https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=800&q=85",
  "Succulent":"https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=800&q=85",
  "Flowering plant":"https://images.unsplash.com/photo-1494972308805-463bc619d34e?auto=format&fit=crop&w=800&q=85",
  "Herb":"https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?auto=format&fit=crop&w=800&q=85",
  "Outdoor plant":"https://images.unsplash.com/photo-1497250681960-ef046c08a56e?auto=format&fit=crop&w=800&q=85"
};
const fallbackPhoto = plantPhotos["Indoor foliage"];
const $ = id => document.getElementById(id);
let plants = loadPlants();
let toastTimer;

function loadPlants(){
  try {
    // Keep plants created by the user's earlier version of this project.
    let data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!Array.isArray(data)) {
      const olderData = JSON.parse(localStorage.getItem("plants") || "[]");
      data = Array.isArray(olderData) ? olderData.map((p, i) => ({
        id: p.id || `legacy-${Date.now()}-${i}`,
        name: p.name || "My plant",
        type: p.type || "Indoor foliage",
        waterDate: p.waterDate || todayISO(),
        interval: Number(p.interval || 5),
        sunlight: p.sunlight || "Bright indirect",
        notes: p.notes || ""
      })) : [];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
    return data;
  } catch {
    return [];
  }
}
function savePlants(){localStorage.setItem(STORAGE_KEY,JSON.stringify(plants))}
function todayISO(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function dateObj(value){const [y,m,d]=value.split("-").map(Number);return new Date(y,m-1,d)}
function dayDiff(value){return Math.round((dateObj(value)-dateObj(todayISO()))/86400000)}
function addDays(value,n){const d=dateObj(value);d.setDate(d.getDate()+Number(n));return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function formatDate(value){return dateObj(value).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}
function safe(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function photo(plant){return plantPhotos[plant.type]||fallbackPhoto}
function status(plant){const n=dayDiff(plant.waterDate);if(n<0)return{label:`${-n} day${n===-1?"":"s"} overdue`,cls:"overdue",text:"Watering overdue"};if(n===0)return{label:"Due today",cls:"due",text:"Water today"};if(n<=7)return{label:`In ${n} day${n===1?"":"s"}`,cls:"",text:`Water on ${formatDate(plant.waterDate)}`};return{label:"On schedule",cls:"",text:`Next: ${formatDate(plant.waterDate)}`}}
function empty(title,msg){return `<div class="empty-state"><span class="empty-icon">🌱</span><strong>${title}</strong><p>${msg}</p></div>`}
function card(p){const s=status(p);return `<article class="plant-card"><img class="plant-image" src="${photo(p)}" alt="${safe(p.name)} plant" loading="lazy" onerror="this.src='${fallbackPhoto}'"><div class="plant-card-body"><div class="plant-card-top"><div><h3>${safe(p.name)}</h3><p class="plant-type">${safe(p.type)}</p></div><span class="status-pill ${s.cls}">${s.label}</span></div><p class="care-line">💧 ${s.text}</p><p class="care-line">☀ ${safe(p.sunlight||"Bright indirect")}</p>${p.notes?`<p class="care-line">✎ ${safe(p.notes)}</p>`:""}<div class="card-actions"><button class="small-action" data-action="water" data-id="${p.id}">✓ Mark watered</button><button class="small-action delete" data-action="delete" data-id="${p.id}">Delete</button></div></div></article>`}
function render(){
 const today=plants.filter(p=>dayDiff(p.waterDate)===0).length,late=plants.filter(p=>dayDiff(p.waterDate)<0).length,next=plants.filter(p=>dayDiff(p.waterDate)>0&&dayDiff(p.waterDate)<=7).length;
 $("totalPlants").textContent=plants.length;$("todayTasks").textContent=today;$("upcomingTasks").textContent=next;$("overdueTasks").textContent=late;$("navDueCount").textContent=today+late;
 $("todayLabel").textContent=new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"}).toUpperCase();
 $("dateChip").textContent=new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"});
 $("dashboardPlantGrid").innerHTML=plants.length?plants.slice(0,3).map(card).join(""):empty("Your garden is waiting","Add your first plant and start building your little green space.");
 renderPlants();renderReminders();
}
function renderPlants(){const q=$("plantSearch").value.trim().toLowerCase(),list=plants.filter(p=>(p.name+" "+p.type).toLowerCase().includes(q));$("allPlantGrid").innerHTML=list.length?list.map(card).join(""):empty(q?"No plants found":"No plants added yet",q?"Try another plant name or category.":"Your plant collection will appear here after you add a plant.")}
function renderReminders(){
 const due=plants.filter(p=>dayDiff(p.waterDate)===0).length,late=plants.filter(p=>dayDiff(p.waterDate)<0).length,up=plants.filter(p=>dayDiff(p.waterDate)>0).length;
 $("reminderSummary").innerHTML=`<div><strong>${due}</strong><span>Due today</span></div><div><strong>${late}</strong><span>Overdue</span></div><div><strong>${up}</strong><span>Upcoming</span></div>`;
 const list=[...plants].sort((a,b)=>a.waterDate.localeCompare(b.waterDate));
 $("reminderList").innerHTML=list.length?list.map(p=>{const s=status(p);return `<article class="reminder-item"><img class="reminder-thumb" src="${photo(p)}" alt="" onerror="this.src='${fallbackPhoto}'"><div class="reminder-info"><strong>${safe(p.name)}</strong><span>${s.text} · ${formatDate(p.waterDate)}</span></div><span class="status-pill ${s.cls}">${s.label}</span><button class="small-action" data-action="water" data-id="${p.id}">Done</button></article>`}).join(""):empty("No reminders just yet","Add a plant to create its first care reminder.");
}
function showView(name){document.querySelectorAll(".view").forEach(v=>v.classList.remove("active-view"));$(name+"View").classList.add("active-view");document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===name));const titles={dashboard:"Good day, plant lover 🌿",plants:"Your growing collection 🌱",reminders:"A little care, right on time 💧"};$("pageTitle").textContent=titles[name];window.scrollTo({top:0,behavior:"smooth"});if(name==="plants")renderPlants();if(name==="reminders")renderReminders()}
function openDialog(){$("plantForm").reset();$("formError").textContent="";$("waterDate").value=todayISO();$("plantDialog").showModal();$("plantName").focus()}
function closeDialog(){$("plantDialog").close()}
function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2500)}
function addPlant(e){e.preventDefault();const name=$("plantName").value.trim(),date=$("waterDate").value;if(!name||!date){$("formError").textContent="Please enter a plant name and watering date.";return}if(date<todayISO()){$("formError").textContent="Choose today or a future date for the next watering.";return}
 plants.push({id:(crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random())),name,type:$("plantType").value,waterDate:date,interval:Number($("waterInterval").value),sunlight:$("sunlight").value,notes:$("plantNotes").value.trim()});savePlants();render();closeDialog();showView("dashboard");toast(name+" has been added to your garden 🌱")}
function waterPlant(id){const p=plants.find(x=>x.id===id);if(!p)return;const base=p.waterDate<todayISO()?todayISO():p.waterDate;p.waterDate=addDays(base,p.interval||5);savePlants();render();toast(p.name+" marked as watered. Next reminder updated!")}
function deletePlant(id){const p=plants.find(x=>x.id===id);if(!p||!confirm(`Remove ${p.name} from your garden?`))return;plants=plants.filter(x=>x.id!==id);savePlants();render();toast(p.name+" was removed.")}
document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.go)));
["topAddButton","heroAddButton","plantsAddButton"].forEach(id=>$(id).addEventListener("click",openDialog));
$("closeDialog").addEventListener("click",closeDialog);$("cancelDialog").addEventListener("click",closeDialog);$("plantForm").addEventListener("submit",addPlant);$("plantSearch").addEventListener("input",renderPlants);
document.addEventListener("click",e=>{const b=e.target.closest("[data-action]");if(!b)return;if(b.dataset.action==="water")waterPlant(b.dataset.id);if(b.dataset.action==="delete")deletePlant(b.dataset.id)});
$("waterDate").value=todayISO();render();
