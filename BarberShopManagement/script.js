/* BarberOS — script.js — All App Logic */
"use strict";

// ═══════════════════════════════════════════════════
//  STATE & STORAGE
// ═══════════════════════════════════════════════════
const DB = {
  get: (k)    => { try { return JSON.parse(localStorage.getItem("bos_"+k)) || []; } catch { return []; } },
  getObj:(k)  => { try { return JSON.parse(localStorage.getItem("bos_"+k)) || {}; } catch { return {}; } },
  set: (k,v)  => localStorage.setItem("bos_"+k, JSON.stringify(v)),
  del: (k)    => localStorage.removeItem("bos_"+k),
};
let currentUser    = DB.getObj("user");
let bookingFilter  = "all";
let txMethodFilter = "all";
let analyticsRange = 30;
let reminderDays   = 30;
const sentReminders = new Set();
const chartInstances = {};

// ═══════════════════════════════════════════════════
//  CHART.JS GLOBAL DEFAULTS
// ═══════════════════════════════════════════════════
Chart.defaults.color = "#64748b";
Chart.defaults.borderColor = "rgba(255,255,255,0.05)";
Chart.defaults.font.family = "'Outfit', sans-serif";

// ═══════════════════════════════════════════════════
//  PAGE NAVIGATION
// ═══════════════════════════════════════════════════
function showPage(id) {
  ["landing","login","register","app"].forEach(p => {
    const el = document.getElementById("page-"+p);
    if (el) el.classList.toggle("hidden", p !== id);
  });
}
function showLanding()  { showPage("landing"); }
function showLogin()    { showPage("login"); }
function showRegister() { showPage("register"); }
function toggleHam()    { document.getElementById("hamMenu").classList.toggle("open"); }
function closeHam()     { document.getElementById("hamMenu").classList.remove("open"); }

// ═══════════════════════════════════════════════════
//  AUTH
// ═══════════════════════════════════════════════════
function doLogin() {
  const email = document.getElementById("loginEmail").value.trim();
  const pass  = document.getElementById("loginPass").value;
  if (!email || !pass) { toast("Please enter email and password","error"); return; }
  // Simple local auth — any credentials work for demo
  const user = DB.getObj("user");
  const loggedIn = { shopName: user.shopName || "The Cut Lab", ownerName: user.ownerName || "Raj Sharma", email };
  DB.set("user", loggedIn);
  currentUser = loggedIn;
  if (!DB.get("services").length) seedDemoData();
  launchApp();
}
function doRegister() {
  const shop  = document.getElementById("regShop").value.trim();
  const owner = document.getElementById("regOwner").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const pass  = document.getElementById("regPass").value;
  if (!shop || !owner || !email || !pass) { toast("Please fill all required fields","error"); return; }
  if (pass.length < 6) { toast("Password must be at least 6 characters","error"); return; }
  const user = { shopName: shop, ownerName: owner, email, phone: document.getElementById("regPhone").value };
  DB.set("user", user);
  currentUser = user;
  seedDemoData();
  launchApp();
  toast("Shop created! Welcome to BarberOS 💈","success");
}
function loadDemoAndGo() {
  const user = { shopName: "The Cut Lab", ownerName: "Raj Sharma", email: "demo@barbershop.com" };
  DB.set("user", user);
  currentUser = user;
  seedDemoData();
  launchApp();
}
function doLogout() {
  DB.del("user");
  currentUser = {};
  showLanding();
  toast("Logged out","info");
}

function launchApp() {
  showPage("app");
  document.getElementById("sbShopName").textContent = currentUser.shopName || "My Shop";
  document.getElementById("sbEmail").textContent    = currentUser.email || "";
  document.getElementById("tbName").textContent     = currentUser.ownerName || "Owner";
  document.getElementById("tbAvatar").textContent   = (currentUser.ownerName || "O")[0].toUpperCase();
  document.getElementById("ovDate").textContent     = new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"}) + " · " + (currentUser.shopName || "");
  switchView("overview");
}

// ═══════════════════════════════════════════════════
//  SIDEBAR
// ═══════════════════════════════════════════════════
function openSidebar() {
  document.getElementById("sidebar").classList.add("open");
  document.getElementById("sbOverlay").classList.add("open");
}
function closeSidebar() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sbOverlay").classList.remove("open");
}

// ═══════════════════════════════════════════════════
//  VIEW SWITCHING
// ═══════════════════════════════════════════════════
function switchView(name) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.querySelectorAll(".nav-item[data-view]").forEach(n => n.classList.remove("active"));
  const el = document.getElementById("view-"+name);
  if (el) el.classList.add("active");
  const navEl = document.querySelector(`.nav-item[data-view="${name}"]`);
  if (navEl) navEl.classList.add("active");
  closeSidebar();
  const renders = { overview:"renderOverview", bookings:"renderBookings", customers:"renderCustomers",
                    transactions:"renderTransactions", services:"renderServices",
                    analytics:"renderAnalytics", reminders:"renderReminders" };
  if (renders[name]) window[renders[name]]();
}

// ═══════════════════════════════════════════════════
//  SEED DEMO DATA
// ═══════════════════════════════════════════════════
function seedDemoData() {
  // Services
  if (!DB.get("services").length) {
    DB.set("services", [
      { id: uid(), name:"Classic Haircut",      price:150, duration:30, category:"haircut",  description:"Clean scissor cut & styling",      isActive:true },
      { id: uid(), name:"Fade + Design",         price:250, duration:45, category:"haircut",  description:"Skin fade with custom design",      isActive:true },
      { id: uid(), name:"Beard Trim",            price:100, duration:20, category:"beard",    description:"Shape, trim and line-up",            isActive:true },
      { id: uid(), name:"Head Shave",            price:120, duration:25, category:"haircut",  description:"Clean razor shave",                  isActive:true },
      { id: uid(), name:"Hair + Beard Combo",    price:300, duration:60, category:"combo",    description:"Full service combo deal",            isActive:true },
      { id: uid(), name:"Hair Color",            price:600, duration:90, category:"grooming", description:"Full hair color treatment",          isActive:true },
      { id: uid(), name:"Kids Haircut",          price:100, duration:20, category:"haircut",  description:"Gentle cut for children",            isActive:true },
      { id: uid(), name:"Dreadlocks",            price:800, duration:120,category:"grooming", description:"Dreadlock installation & styling",   isActive:false },
    ]);
  }

  // Customers
  if (!DB.get("customers").length) {
    const names = [
      ["Arjun Mehta","9811001122"],["Rohan Gupta","9822003344"],["Vikram Nair","9833005566"],
      ["Sanjay Patel","9844007788"],["Amit Kumar","9855009900"],["Rahul Singh","9866001111"],
      ["Deepak Joshi","9877002222"],["Kiran Rao","9899004444"],["Suresh Pillai","9800005555"],["Nikhil Das","9811006666"],
    ];
    const svcs = DB.get("services");
    const customers = names.map(([name,phone]) => {
      const numV = Math.floor(Math.random()*7)+1;
      const visits = Array.from({length:numV},(_,i) => {
        const svc = svcs[Math.floor(Math.random()*4)];
        return { date: daysAgo(Math.floor(Math.random()*90)), service: svc.name, price: svc.price, barber: pick(["Raj","Dev","Sam"]) };
      });
      const spent = visits.reduce((s,v)=>s+v.price,0);
      const last  = visits.sort((a,b)=>new Date(b.date)-new Date(a.date))[0]?.date;
      return { id:uid(), name, phone, email:"", notes:"", visits, lastVisit:last, totalSpent:spent };
    });
    DB.set("customers", customers);
  }

  // Transactions — last 45 days
  if (!DB.get("transactions").length) {
    const svcs = DB.get("services");
    const custs = DB.get("customers");
    const methods = ["cash","cash","upi","upi","card"];
    const txs = [];
    for (let d=45;d>=0;d--) {
      const count = Math.floor(Math.random()*5)+2;
      for (let i=0;i<count;i++) {
        const c   = pick(custs);
        const svc = pick(svcs.slice(0,5));
        txs.push({ id:uid(), customerName:c.name, customerPhone:c.phone, serviceName:svc.name,
                   price:svc.price, paymentMethod:pick(methods), barber:pick(["Raj","Dev","Sam"]),
                   date: daysAgo(d), notes:"" });
      }
    }
    DB.set("transactions", txs);
  }

  // Bookings — today + nearby
  if (!DB.get("bookings").length) {
    const svcs = DB.get("services");
    const custs = DB.get("customers");
    const slots = ["09:00","09:30","10:00","10:30","11:00","11:30","14:00","14:30"];
    const statuses = ["pending","confirmed","completed","cancelled","pending","confirmed"];
    const bookings = custs.slice(0,8).map((c,i) => ({
      id:uid(), customerName:c.name, customerPhone:c.phone, serviceName:svcs[i%svcs.length].name,
      servicePrice:svcs[i%svcs.length].price, barber:pick(["Raj","Dev","Sam"]),
      date: daysAgo(-Math.floor(i/2)), timeSlot:slots[i], status:statuses[i%statuses.length], notes:""
    }));
    DB.set("bookings", bookings);
  }
}

// Helpers
function uid() { return Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
function pick(arr) { return arr[Math.floor(Math.random()*arr.length)]; }
function daysAgo(n) { const d=new Date(); d.setDate(d.getDate()-n); return d.toISOString(); }
function fmtDate(iso) { if(!iso) return "Never"; return new Date(iso).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}); }
function fmtTime(iso) { if(!iso) return ""; return new Date(iso).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}); }
function daysSince(iso) { if(!iso) return null; return Math.floor((Date.now()-new Date(iso))/(1000*60*60*24)); }
function recentDays(n) { const d=new Date(); d.setDate(d.getDate()-n+1); d.setHours(0,0,0,0); return d; }

// ═══════════════════════════════════════════════════
//  OVERVIEW
// ═══════════════════════════════════════════════════
function renderOverview() {
  const txs = DB.get("transactions");
  const bookings = DB.get("bookings");
  const customers = DB.get("customers");
  const today = new Date(); today.setHours(0,0,0,0);
  const todayTxs = txs.filter(t => new Date(t.date) >= today);
  const weekStart = new Date(); weekStart.setDate(today.getDate()-today.getDay()); weekStart.setHours(0,0,0,0);
  const monthStart = new Date(today.getFullYear(),today.getMonth(),1);
  const todayRev  = todayTxs.reduce((s,t)=>s+t.price,0);
  const weekRev   = txs.filter(t=>new Date(t.date)>=weekStart).reduce((s,t)=>s+t.price,0);
  const monthRev  = txs.filter(t=>new Date(t.date)>=monthStart).reduce((s,t)=>s+t.price,0);
  const pending   = bookings.filter(b=>b.status==="pending").length;

  document.getElementById("kpiGrid").innerHTML = `
    ${kpiCard("fa-indian-rupee-sign","Today's Revenue","₹"+todayRev.toLocaleString(),"ki-cyan",todayTxs.length+" services today")}
    ${kpiCard("fa-calendar-check","Bookings Today",bookings.filter(b=>new Date(b.date).toDateString()===new Date().toDateString()).length,"ki-violet",pending+" pending approval")}
    ${kpiCard("fa-users","Total Customers",customers.length,"ki-green","Active customers")}
    ${kpiCard("fa-chart-line","Monthly Revenue","₹"+monthRev.toLocaleString(),"ki-amber","₹"+weekRev.toLocaleString()+" this week")}
  `;

  // Revenue chart (14 days)
  const labels=[], revData=[], cntData=[];
  for(let i=13;i>=0;i--) {
    const d=new Date(); d.setDate(d.getDate()-i); d.setHours(0,0,0,0);
    const e=new Date(d); e.setHours(23,59,59,999);
    const day = txs.filter(t=>{const td=new Date(t.date);return td>=d&&td<=e;});
    labels.push(d.toLocaleDateString("en-IN",{day:"numeric",month:"short"}));
    revData.push(day.reduce((s,t)=>s+t.price,0));
    cntData.push(day.length);
  }
  document.getElementById("chartTotalRev").textContent = "₹"+revData.reduce((a,b)=>a+b,0).toLocaleString()+" total";
  destroyChart("revenueChart");
  const rCtx = document.getElementById("revenueChart").getContext("2d");
  const rGrad = rCtx.createLinearGradient(0,0,0,200);
  rGrad.addColorStop(0,"rgba(0,229,255,0.25)"); rGrad.addColorStop(1,"rgba(0,229,255,0)");
  chartInstances["revenueChart"] = new Chart(rCtx, { type:"line", data:{ labels, datasets:[
    { label:"Revenue", data:revData, borderColor:"#00e5ff", borderWidth:2.5, backgroundColor:rGrad, fill:true, tension:.4, pointRadius:3, pointBackgroundColor:"#00e5ff" },
    { label:"Services", data:cntData, borderColor:"#a855f7", borderWidth:1.5, backgroundColor:"transparent", fill:false, tension:.4, pointRadius:2 },
  ]}, options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ labels:{ font:{size:11}, color:"#64748b" }}},
    scales:{ x:{ grid:{color:"rgba(255,255,255,0.04)"}, ticks:{color:"#64748b",font:{size:10}} }, y:{ grid:{color:"rgba(255,255,255,0.04)"}, ticks:{color:"#64748b",font:{size:10}} } } }
  });

  // Payment pie
  const methods={cash:0,upi:0,card:0,other:0};
  txs.forEach(t=>{ methods[t.paymentMethod]=(methods[t.paymentMethod]||0)+t.price; });
  destroyChart("payChart");
  chartInstances["payChart"] = new Chart(document.getElementById("payChart").getContext("2d"), {
    type:"doughnut",
    data:{ labels:["Cash","UPI","Card","Other"], datasets:[{ data:[methods.cash,methods.upi,methods.card,methods.other],
      backgroundColor:["#00e5ff","#a855f7","#f59e0b","#475569"], borderWidth:0, hoverOffset:6 }] },
    options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ position:"bottom", labels:{ padding:14, font:{size:11}, color:"#94a3b8" }}}}
  });

  // Recent bookings table
  const recent = [...bookings].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,5);
  const tbl = document.getElementById("recentBookingsTable");
  tbl.innerHTML = `<thead><tr><th>Customer</th><th>Service</th><th>Time</th><th>Status</th></tr></thead><tbody>
    ${recent.length ? recent.map(b=>`<tr>
      <td class="td-name"><span class="t-av">${b.customerName[0]}</span>${b.customerName}</td>
      <td>${b.serviceName}</td>
      <td>${b.timeSlot}</td>
      <td><span class="badge badge-${b.status}">${b.status}</span></td>
    </tr>`).join("") : '<tr class="empty-row"><td colspan="4">No bookings yet</td></tr>'}</tbody>`;
}

function kpiCard(icon, label, val, colorClass, sub="") {
  return `<div class="kpi-card">
    <div class="kpi-top"><div class="kpi-icon ${colorClass}"><i class="fa ${icon}"></i></div></div>
    <div class="kpi-val">${val}</div>
    <div class="kpi-lbl">${label}</div>
    ${sub ? `<div class="kpi-sub">${sub}</div>` : ""}
  </div>`;
}

// ═══════════════════════════════════════════════════
//  BOOKINGS
// ═══════════════════════════════════════════════════
function filterBookings(status, btn) {
  bookingFilter = status;
  document.querySelectorAll("#view-bookings .stab").forEach(b=>b.classList.remove("active"));
  if(btn) btn.classList.add("active");
  renderBookings();
}
function renderBookings() {
  let bookings = DB.get("bookings");
  const dateF  = document.getElementById("bookingDateFilter")?.value;
  if (bookingFilter !== "all") bookings = bookings.filter(b=>b.status===bookingFilter);
  if (dateF) bookings = bookings.filter(b=>b.date.startsWith(dateF));
  bookings.sort((a,b)=>new Date(b.date)-new Date(a.date));
  document.getElementById("bookingsCount").textContent = bookings.length+" bookings shown";
  const tbl = document.getElementById("bookingsTable");
  tbl.innerHTML = `<thead><tr><th>Customer</th><th>Service</th><th>Date & Time</th><th>Barber</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead>
  <tbody>${bookings.length ? bookings.map(b=>`<tr>
    <td><span class="t-av">${b.customerName[0]}</span><span class="td-name">${b.customerName}</span><br><small style="color:var(--text3)">${b.customerPhone}</small></td>
    <td>${b.serviceName}</td>
    <td>${fmtDate(b.date)}<br><small style="color:var(--text3)"><i class="fa fa-clock"></i> ${b.timeSlot}</small></td>
    <td>${b.barber||"—"}</td>
    <td class="td-price">₹${b.servicePrice}</td>
    <td><span class="badge badge-${b.status}">${b.status}</span></td>
    <td><div class="td-actions">
      ${b.status==="pending"  ? `<button class="btn-sm btn-confirm" onclick="updateBookingStatus('${b.id}','confirmed')">Confirm</button>` : ""}
      ${(b.status==="pending"||b.status==="confirmed") ? `<button class="btn-sm btn-done" onclick="updateBookingStatus('${b.id}','completed')">Done</button>` : ""}
      ${b.status!=="cancelled"&&b.status!=="completed" ? `<button class="btn-sm btn-cancel" onclick="updateBookingStatus('${b.id}','cancelled')">Cancel</button>` : ""}
      <button class="btn-sm btn-del" onclick="deleteBooking('${b.id}')">Delete</button>
    </div></td>
  </tr>`).join("") : '<tr class="empty-row"><td colspan="7">No bookings found</td></tr>'}</tbody>`;
}
function updateBookingStatus(id, status) {
  const bookings = DB.get("bookings");
  const i = bookings.findIndex(b=>b.id===id);
  if(i>-1){ bookings[i].status=status; DB.set("bookings",bookings); renderBookings(); toast("Booking "+status,"success"); }
}
function deleteBooking(id) {
  if(!confirm("Delete this booking?")) return;
  DB.set("bookings", DB.get("bookings").filter(b=>b.id!==id));
  renderBookings(); toast("Booking deleted","info");
}

// ═══════════════════════════════════════════════════
//  CUSTOMERS
// ═══════════════════════════════════════════════════
function renderCustomers() {
  let customers = DB.get("customers");
  const q = document.getElementById("customerSearch")?.value.toLowerCase().trim();
  if(q) customers = customers.filter(c=>c.name.toLowerCase().includes(q)||c.phone.includes(q));
  document.getElementById("customersCount").textContent = customers.length+" customers";
  const tbl = document.getElementById("customersTable");
  tbl.innerHTML = `<thead><tr><th>Customer</th><th>Phone</th><th>Last Visit</th><th>Visits</th><th>Total Spent</th><th>Actions</th></tr></thead>
  <tbody>${customers.length ? customers.map(c=>`<tr>
    <td><span class="t-av">${c.name[0]}</span><span class="td-name">${c.name}</span>${c.email?`<br><small style="color:var(--text3)">${c.email}</small>`:""}</td>
    <td>${c.phone}</td>
    <td>${fmtDate(c.lastVisit)}</td>
    <td><span style="background:rgba(168,85,247,.12);color:var(--violet);border:1px solid rgba(168,85,247,.2);border-radius:99px;padding:2px 10px;font-size:.75rem;font-weight:700">${c.visits?.length||0}</span></td>
    <td class="td-price">₹${(c.totalSpent||0).toLocaleString()}</td>
    <td><div class="td-actions">
      <button class="btn-sm btn-view" onclick="viewCustomerHistory('${c.id}')">History</button>
      <button class="btn-sm btn-edit" onclick="openModal('editCustomer','${c.id}')">Edit</button>
      <button class="btn-sm btn-del"  onclick="deleteCustomer('${c.id}')">Delete</button>
    </div></td>
  </tr>`).join("") : '<tr class="empty-row"><td colspan="6">No customers found</td></tr>'}</tbody>`;
}
function deleteCustomer(id) {
  if(!confirm("Delete this customer?")) return;
  DB.set("customers", DB.get("customers").filter(c=>c.id!==id));
  renderCustomers(); toast("Customer deleted","info");
}
function saveCustomer(id=null) {
  const name  = document.getElementById("m-cname").value.trim();
  const phone = document.getElementById("m-cphone").value.trim();
  const email = document.getElementById("m-cemail").value.trim();
  const notes = document.getElementById("m-cnotes").value.trim();
  if(!name||!phone){ toast("Name and phone are required","error"); return; }
  const customers = DB.get("customers");
  if(id) {
    const i=customers.findIndex(c=>c.id===id);
    if(i>-1){ customers[i]={...customers[i],name,phone,email,notes}; DB.set("customers",customers); }
    toast("Customer updated","success");
  } else {
    customers.push({id:uid(),name,phone,email,notes,visits:[],lastVisit:null,totalSpent:0});
    DB.set("customers",customers);
    toast("Customer added","success");
  }
  closeModal(); renderCustomers();
}
function viewCustomerHistory(id) {
  const c = DB.get("customers").find(c=>c.id===id);
  if(!c) return;
  const visits = [...(c.visits||[])].sort((a,b)=>new Date(b.date)-new Date(a.date));
  openModal("viewHistory",null,c,visits);
}

// ═══════════════════════════════════════════════════
//  TRANSACTIONS
// ═══════════════════════════════════════════════════
function filterTxMethod(m, btn) {
  txMethodFilter=m;
  document.querySelectorAll("#view-transactions .stab").forEach(b=>b.classList.remove("active"));
  if(btn) btn.classList.add("active");
  renderTransactions();
}
function renderTransactions() {
  let txs = DB.get("transactions");
  const q  = document.getElementById("txSearch")?.value.toLowerCase().trim();
  const sd = document.getElementById("txStartDate")?.value;
  const ed = document.getElementById("txEndDate")?.value;
  if(txMethodFilter!=="all") txs=txs.filter(t=>t.paymentMethod===txMethodFilter);
  if(q)  txs=txs.filter(t=>t.customerName.toLowerCase().includes(q)||t.serviceName.toLowerCase().includes(q));
  if(sd) txs=txs.filter(t=>t.date>=sd);
  if(ed) txs=txs.filter(t=>t.date<=(ed+"T23:59:59"));
  txs.sort((a,b)=>new Date(b.date)-new Date(a.date));
  const total = txs.reduce((s,t)=>s+t.price,0);
  document.getElementById("txCount").textContent = txs.length+" records";

  // KPIs
  const allTxs = DB.get("transactions");
  const todayTxs = allTxs.filter(t=>new Date(t.date).toDateString()===new Date().toDateString());
  const avg = txs.length ? Math.round(total/txs.length) : 0;
  document.getElementById("txKpis").innerHTML =
    kpiCard("fa-indian-rupee-sign","Total Revenue","₹"+total.toLocaleString(),"ki-cyan",txs.length+" records")+
    kpiCard("fa-chart-simple","Today's Revenue","₹"+todayTxs.reduce((s,t)=>s+t.price,0).toLocaleString(),"ki-violet",todayTxs.length+" services")+
    kpiCard("fa-calculator","Avg Ticket","₹"+avg.toLocaleString(),"ki-green","Per transaction")+
    kpiCard("fa-filter","Filtered Records",txs.length,"ki-amber","Showing "+txs.length+" of "+allTxs.length);

  const tbl = document.getElementById("txTable");
  tbl.innerHTML = `<thead><tr><th>Date</th><th>Customer</th><th>Service</th><th>Barber</th><th>Amount</th><th>Payment</th><th>Actions</th></tr></thead>
  <tbody>${txs.length ? txs.map(t=>`<tr>
    <td>${fmtDate(t.date)}<br><small style="color:var(--text3)">${fmtTime(t.date)}</small></td>
    <td><span class="td-name">${t.customerName}</span><br><small style="color:var(--text3)">${t.customerPhone||""}</small></td>
    <td>${t.serviceName}</td>
    <td>${t.barber||"—"}</td>
    <td class="td-price">₹${t.price.toLocaleString()}</td>
    <td><span class="badge badge-${t.paymentMethod||"other"}">${t.paymentMethod||"other"}</span></td>
    <td><button class="btn-sm btn-del" onclick="deleteTx('${t.id}')">Delete</button></td>
  </tr>`).join("") : '<tr class="empty-row"><td colspan="7">No transactions found</td></tr>'}
  </tbody>
  ${txs.length ? `<tfoot><tr><td colspan="4" style="font-size:.78rem;color:var(--text3)">TOTAL (${txs.length} records)</td><td class="td-price" colspan="3">₹${total.toLocaleString()}</td></tr></tfoot>` : ""}`;
}
function deleteTx(id) {
  if(!confirm("Delete this transaction?")) return;
  DB.set("transactions", DB.get("transactions").filter(t=>t.id!==id));
  renderTransactions(); toast("Transaction deleted","info");
}
function saveTx() {
  const name    = document.getElementById("m-tname").value.trim();
  const phone   = document.getElementById("m-tphone").value.trim();
  const svcName = document.getElementById("m-tservice").value.trim();
  const price   = parseFloat(document.getElementById("m-tprice").value);
  const method  = document.getElementById("m-tmethod").value;
  const barber  = document.getElementById("m-tbarber").value;
  const notes   = document.getElementById("m-tnotes").value.trim();
  if(!name||!svcName||isNaN(price)||price<=0){ toast("Fill required fields with a valid price","error"); return; }
  const txs = DB.get("transactions");
  txs.unshift({id:uid(),customerName:name,customerPhone:phone,serviceName:svcName,price,paymentMethod:method,barber,notes,date:new Date().toISOString()});
  DB.set("transactions",txs);
  closeModal(); renderTransactions(); toast("Transaction logged","success");
}

// ═══════════════════════════════════════════════════
//  SERVICES
// ═══════════════════════════════════════════════════
function renderServices() {
  const services = DB.get("services");
  document.getElementById("servicesCount").textContent = services.length+" services";
  const grid = document.getElementById("servicesGrid");
  grid.innerHTML = services.length ? services.map(s=>`
    <div class="svc-card ${!s.isActive?"svc-inactive":""}">
      <div class="svc-top">
        <span class="svc-cat c-${s.category}">${s.category}</span>
        <div class="svc-actions">
          <button class="btn-sm btn-edit" onclick="openModal('editService','${s.id}')">Edit</button>
          <button class="btn-sm btn-del"  onclick="deleteService('${s.id}')">Del</button>
        </div>
      </div>
      <div class="svc-name">${s.name}</div>
      <div class="svc-desc">${s.description||"No description"}</div>
      <div class="svc-footer">
        <span class="svc-price">₹${s.price}</span>
        <span class="svc-dur"><i class="fa fa-clock"></i> ${s.duration} min</span>
      </div>
      ${!s.isActive?`<span class="svc-inactive-tag">Inactive</span>`:""}
    </div>`).join("") : `<div style="grid-column:1/-1;text-align:center;padding:48px;color:var(--text3)">No services added yet</div>`;
}
function saveService(id=null) {
  const name     = document.getElementById("m-sname").value.trim();
  const price    = parseFloat(document.getElementById("m-sprice").value);
  const duration = parseInt(document.getElementById("m-sdur").value)||30;
  const category = document.getElementById("m-scat").value;
  const desc     = document.getElementById("m-sdesc").value.trim();
  const isActive = document.getElementById("m-sactive").checked;
  if(!name||isNaN(price)||price<=0){ toast("Name and valid price required","error"); return; }
  const services = DB.get("services");
  if(id) {
    const i=services.findIndex(s=>s.id===id);
    if(i>-1) services[i]={...services[i],name,price,duration,category,description:desc,isActive};
    toast("Service updated","success");
  } else {
    services.push({id:uid(),name,price,duration,category,description:desc,isActive});
    toast("Service added","success");
  }
  DB.set("services",services); closeModal(); renderServices();
}
function deleteService(id) {
  if(!confirm("Delete this service?")) return;
  DB.set("services", DB.get("services").filter(s=>s.id!==id));
  renderServices(); toast("Service deleted","info");
}

// ═══════════════════════════════════════════════════
//  ANALYTICS
// ═══════════════════════════════════════════════════
function setRange(n, btn) {
  analyticsRange=n;
  document.querySelectorAll("#view-analytics .stab").forEach(b=>b.classList.remove("active"));
  if(btn) btn.classList.add("active");
  renderAnalytics();
}
function renderAnalytics() {
  const txs = DB.get("transactions");
  const since = recentDays(analyticsRange);
  const inRange = txs.filter(t=>new Date(t.date)>=since);
  const total = inRange.reduce((s,t)=>s+t.price,0);
  const avg = inRange.length ? Math.round(total/analyticsRange) : 0;
  // Peak day
  const byDay={};
  inRange.forEach(t=>{ const k=t.date.split("T")[0]; byDay[k]=(byDay[k]||0)+t.price; });
  const peakEntry = Object.entries(byDay).sort((a,b)=>b[1]-a[1])[0];
  const peak = peakEntry ? `₹${peakEntry[1].toLocaleString()} on ${new Date(peakEntry[0]).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}` : "—";

  document.getElementById("analyticsKpis").innerHTML =
    kpiCard("fa-indian-rupee-sign",`Revenue (${analyticsRange}d)`,"₹"+total.toLocaleString(),"ki-cyan","Avg ₹"+avg+"/day")+
    kpiCard("fa-scissors",`Services (${analyticsRange}d)`,inRange.length,"ki-violet","Completed")+
    kpiCard("fa-arrow-trend-up","Peak Day Revenue",peakEntry?`₹${peakEntry[1].toLocaleString()}`:"—","ki-green",peakEntry?new Date(peakEntry[0]).toLocaleDateString("en-IN",{day:"numeric",month:"short"}):"No data")+
    kpiCard("fa-calendar",`Daily Average`,"₹"+avg.toLocaleString(),"ki-amber","Per day this period");

  // Build daily arrays
  const labels=[],revD=[],cntD=[];
  for(let i=analyticsRange-1;i>=0;i--) {
    const d=new Date(); d.setDate(d.getDate()-i); d.setHours(0,0,0,0);
    const e=new Date(d); e.setHours(23,59,59,999);
    const day=inRange.filter(t=>{const td=new Date(t.date);return td>=d&&td<=e;});
    labels.push(d.toLocaleDateString("en-IN",{day:"numeric",month:"short"}));
    revD.push(day.reduce((s,t)=>s+t.price,0)); cntD.push(day.length);
  }
  const interval = analyticsRange>14 ? Math.floor(analyticsRange/8) : 0;

  // Revenue area
  destroyChart("analyticsRevenueChart");
  const arCtx=document.getElementById("analyticsRevenueChart").getContext("2d");
  const arGrad=arCtx.createLinearGradient(0,0,0,200);
  arGrad.addColorStop(0,"rgba(0,229,255,0.28)"); arGrad.addColorStop(1,"rgba(0,229,255,0)");
  chartInstances["analyticsRevenueChart"]=new Chart(arCtx,{type:"line",data:{labels,datasets:[{label:"Revenue",data:revD,borderColor:"#00e5ff",borderWidth:2.5,backgroundColor:arGrad,fill:true,tension:.4,pointRadius:analyticsRange<=14?4:2,pointBackgroundColor:"#00e5ff"}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{color:"rgba(255,255,255,0.04)"},ticks:{color:"#64748b",font:{size:10},maxTicksLimit:10}},y:{grid:{color:"rgba(255,255,255,0.04)"},ticks:{color:"#64748b",font:{size:10}}}}}});

  // Bar - services
  destroyChart("analyticsBarChart");
  const abCtx=document.getElementById("analyticsBarChart").getContext("2d");
  chartInstances["analyticsBarChart"]=new Chart(abCtx,{type:"bar",data:{labels,datasets:[{label:"Services",data:cntD,backgroundColor:"rgba(168,85,247,0.6)",borderColor:"#a855f7",borderWidth:1,borderRadius:4}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},ticks:{color:"#64748b",font:{size:10},maxTicksLimit:10}},y:{grid:{color:"rgba(255,255,255,0.04)"},ticks:{color:"#64748b",font:{size:10}}}}}});

  // Top services pie
  const svcMap={};
  inRange.forEach(t=>{ svcMap[t.serviceName]=(svcMap[t.serviceName]||0)+t.price; });
  const sorted=Object.entries(svcMap).sort((a,b)=>b[1]-a[1]).slice(0,6);
  destroyChart("topServicesChart");
  chartInstances["topServicesChart"]=new Chart(document.getElementById("topServicesChart").getContext("2d"),{type:"doughnut",data:{labels:sorted.map(e=>e[0]),datasets:[{data:sorted.map(e=>e[1]),backgroundColor:["#00e5ff","#a855f7","#f59e0b","#22c55e","#f97316","#ec4899"],borderWidth:0,hoverOffset:5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:"bottom",labels:{padding:10,font:{size:10},color:"#94a3b8",boxWidth:10}}}}});
}

// ═══════════════════════════════════════════════════
//  REMINDERS
// ═══════════════════════════════════════════════════
function setReminderDays(n, btn) {
  reminderDays=n;
  document.querySelectorAll("#view-reminders .stab").forEach(b=>b.classList.remove("active"));
  if(btn) btn.classList.add("active");
  renderReminders();
}
function renderReminders() {
  const customers = DB.get("customers");
  const threshold = new Date(); threshold.setDate(threshold.getDate()-reminderDays);

  const due = customers.map(c=>{
    const ds = daysSince(c.lastVisit);
    let urgency = "new";
    if(ds!==null){ urgency = ds>60?"high":ds>30?"medium":"low"; }
    return {...c, daysSince:ds, urgency};
  }).filter(c=>{
    if(c.lastVisit===null) return true;
    return new Date(c.lastVisit) <= threshold;
  }).sort((a,b)=>{
    const order={high:0,medium:1,low:2,new:3};
    return order[a.urgency]-order[b.urgency];
  });

  document.getElementById("remindersCount").textContent = due.length+" customers due for a visit";

  const counts={high:0,medium:0,low:0,new:0};
  due.forEach(c=>counts[c.urgency]++);
  document.getElementById("urgencyGrid").innerHTML = `
    <div class="urg-card uh"><div class="urg-label"><span class="urg-dot dh"></span>Overdue 60+ days</div><div class="urg-val">${counts.high}</div></div>
    <div class="urg-card um"><div class="urg-label"><span class="urg-dot dm"></span>Overdue 30+ days</div><div class="urg-val">${counts.medium}</div></div>
    <div class="urg-card ul"><div class="urg-label"><span class="urg-dot dl"></span>Visit soon</div><div class="urg-val">${counts.low}</div></div>
    <div class="urg-card un"><div class="urg-label"><span class="urg-dot dn"></span>New customers</div><div class="urg-val">${counts.new}</div></div>`;

  const tbl = document.getElementById("remindersTable");
  tbl.innerHTML = `<thead><tr><th>Customer</th><th>Phone</th><th>Last Visit</th><th>Days Since</th><th>Total Visits</th><th>Total Spent</th><th>Urgency</th><th>Action</th></tr></thead>
  <tbody>${due.length ? due.map(c=>{
    const isSent = sentReminders.has(c.id);
    return `<tr>
      <td><span class="t-av">${c.name[0]}</span><span class="td-name">${c.name}</span></td>
      <td>${c.phone}</td>
      <td>${fmtDate(c.lastVisit)}</td>
      <td style="color:${c.urgency==='high'?'var(--red)':c.urgency==='medium'?'var(--amber)':'var(--green)'};font-weight:700">${c.daysSince!==null?c.daysSince+"d":"—"}</td>
      <td>${c.visits?.length||0}</td>
      <td class="td-price">₹${(c.totalSpent||0).toLocaleString()}</td>
      <td><span class="badge badge-${c.urgency}">${c.urgency}</span></td>
      <td>${isSent
        ? `<span class="btn-sm btn-remind-sent"><i class="fa fa-check"></i> Sent</span>`
        : `<button class="btn-sm btn-remind" onclick="sendReminder('${c.id}')"><i class="fa fa-paper-plane"></i> Remind</button>`
      }</td>
    </tr>`;
  }).join("") : '<tr class="empty-row"><td colspan="8">All customers are up to date!</td></tr>'}</tbody>`;
}
function sendReminder(id) {
  const c = DB.get("customers").find(c=>c.id===id);
  if(!c) return;
  openModal("reminder", null, c);
}

// ═══════════════════════════════════════════════════
//  MODAL SYSTEM
// ═══════════════════════════════════════════════════
function openModal(type, id=null, data=null, extra=null) {
  const overlay = document.getElementById("modalOverlay");
  const title   = document.getElementById("modalTitle");
  const body    = document.getElementById("modalBody");
  overlay.classList.remove("hidden");
  document.body.style.overflow = "hidden";

  const svcs = DB.get("services");
  const svcOptions = svcs.map(s=>`<option value="${s.name}" data-price="${s.price}">${s.name} — ₹${s.price}</option>`).join("");

  if(type==="addBooking") {
    title.textContent = "New Booking";
    const today = new Date().toISOString().split("T")[0];
    body.innerHTML = `<div class="modal-form">
      <div class="field-grid2">
        <div class="field-wrap"><label>Customer Name *</label><input class="field" id="m-bname" placeholder="Arjun Mehta" /></div>
        <div class="field-wrap"><label>Phone *</label><input class="field" id="m-bphone" type="tel" placeholder="9876543210" /></div>
      </div>
      <div class="field-wrap"><label>Service *</label>
        <select class="field" id="m-bservice" onchange="onBookingSvcChange()"><option value="">Select service…</option>${svcOptions}</select>
      </div>
      <div class="field-grid3">
        <div class="field-wrap"><label>Date</label><input class="field" id="m-bdate" type="date" value="${today}" /></div>
        <div class="field-wrap"><label>Time Slot</label>
          <select class="field" id="m-bslot">
            ${["09:00","09:30","10:00","10:30","11:00","11:30","12:00","14:00","14:30","15:00","15:30","16:00","16:30","17:00","18:00","19:00","20:00"]
              .map(t=>`<option>${t}</option>`).join("")}
          </select>
        </div>
        <div class="field-wrap"><label>Barber</label>
          <select class="field" id="m-bbarber">
            <option>Any Available</option><option>Raj</option><option>Dev</option><option>Sam</option>
          </select>
        </div>
      </div>
      <div class="field-wrap"><label>Price (₹)</label><input class="field" id="m-bprice" type="number" min="0" placeholder="Auto-filled" /></div>
      <div class="field-wrap"><label>Notes</label><textarea class="field" id="m-bnotes" rows="2" style="resize:none"></textarea></div>
      <div class="modal-actions">
        <button class="btn-modal-cancel" onclick="closeModal()">Cancel</button>
        <button class="btn-modal-save" onclick="saveBooking()">Create Booking</button>
      </div>
    </div>`;
  }

  else if(type==="addCustomer"||type==="editCustomer") {
    const c = type==="editCustomer" ? DB.get("customers").find(c=>c.id===id) : null;
    title.textContent = c ? "Edit Customer" : "Add Customer";
    body.innerHTML = `<div class="modal-form">
      <div class="field-wrap"><label>Full Name *</label><input class="field" id="m-cname" placeholder="Arjun Mehta" value="${c?.name||""}" /></div>
      <div class="field-grid2">
        <div class="field-wrap"><label>Phone *</label><input class="field" id="m-cphone" type="tel" placeholder="9876543210" value="${c?.phone||""}" /></div>
        <div class="field-wrap"><label>Email</label><input class="field" id="m-cemail" type="email" placeholder="optional" value="${c?.email||""}" /></div>
      </div>
      <div class="field-wrap"><label>Notes</label><textarea class="field" id="m-cnotes" rows="2" style="resize:none">${c?.notes||""}</textarea></div>
      <div class="modal-actions">
        <button class="btn-modal-cancel" onclick="closeModal()">Cancel</button>
        <button class="btn-modal-save" onclick="saveCustomer('${c?.id||""}')">${c?"Save Changes":"Add Customer"}</button>
      </div>
    </div>`;
  }

  else if(type==="viewHistory") {
    const c = data;
    const visits = extra;
    title.textContent = c.name + "'s History";
    body.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:18px;font-size:.85rem">
        <div><span style="color:var(--text3)">Phone</span><br><b>${c.phone}</b></div>
        <div><span style="color:var(--text3)">Total Spent</span><br><b style="color:var(--cyan)">₹${(c.totalSpent||0).toLocaleString()}</b></div>
        <div><span style="color:var(--text3)">Total Visits</span><br><b>${c.visits?.length||0}</b></div>
        <div><span style="color:var(--text3)">Last Visit</span><br><b>${fmtDate(c.lastVisit)}</b></div>
      </div>
      <h4 style="font-size:.78rem;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;margin-bottom:10px">Visit History</h4>
      <div class="visits-list">${visits.length ? visits.map(v=>`
        <div class="visit-item">
          <div><div class="visit-svc">${v.service}</div><div class="visit-meta">${fmtDate(v.date)} · ${v.barber||"Unknown"}</div></div>
          <div class="visit-price">₹${v.price}</div>
        </div>`).join("") : `<div class="no-visits">No visits recorded yet</div>`}
      </div>
      <div class="modal-actions" style="margin-top:16px">
        <button class="btn-modal-save" onclick="closeModal()">Close</button>
      </div>`;
  }

  else if(type==="addTransaction") {
    title.textContent = "Log Transaction";
    body.innerHTML = `<div class="modal-form">
      <div class="field-grid2">
        <div class="field-wrap"><label>Customer Name *</label><input class="field" id="m-tname" placeholder="Arjun Mehta" /></div>
        <div class="field-wrap"><label>Phone</label><input class="field" id="m-tphone" type="tel" placeholder="9876543210" /></div>
      </div>
      <div class="field-wrap"><label>Service *</label>
        <select class="field" id="m-tservice" onchange="onTxSvcChange()"><option value="">Select service…</option>${svcOptions}<option value="other">Other (enter manually)</option></select>
      </div>
      <div class="field-grid3">
        <div class="field-wrap"><label>Price (₹) *</label><input class="field" id="m-tprice" type="number" min="0" placeholder="150" /></div>
        <div class="field-wrap"><label>Payment</label>
          <select class="field" id="m-tmethod"><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="other">Other</option></select>
        </div>
        <div class="field-wrap"><label>Barber</label>
          <select class="field" id="m-tbarber"><option value="">Any</option><option>Raj</option><option>Dev</option><option>Sam</option></select>
        </div>
      </div>
      <div class="field-wrap"><label>Notes</label><textarea class="field" id="m-tnotes" rows="2" style="resize:none"></textarea></div>
      <div class="modal-actions">
        <button class="btn-modal-cancel" onclick="closeModal()">Cancel</button>
        <button class="btn-modal-save" onclick="saveTx()">Log Transaction</button>
      </div>
    </div>`;
  }

  else if(type==="addService"||type==="editService") {
    const s = type==="editService" ? DB.get("services").find(s=>s.id===id) : null;
    title.textContent = s ? "Edit Service" : "Add Service";
    body.innerHTML = `<div class="modal-form">
      <div class="field-wrap"><label>Service Name *</label><input class="field" id="m-sname" placeholder="Classic Haircut" value="${s?.name||""}" /></div>
      <div class="field-grid3">
        <div class="field-wrap"><label>Price (₹) *</label><input class="field" id="m-sprice" type="number" min="0" value="${s?.price||""}" placeholder="150" /></div>
        <div class="field-wrap"><label>Duration (min)</label><input class="field" id="m-sdur" type="number" min="5" value="${s?.duration||30}" /></div>
        <div class="field-wrap"><label>Category</label>
          <select class="field" id="m-scat">
            ${["haircut","beard","grooming","combo","other"].map(c=>`<option value="${c}" ${s?.category===c?"selected":""}>${c}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="field-wrap"><label>Description</label><textarea class="field" id="m-sdesc" rows="2" style="resize:none">${s?.description||""}</textarea></div>
      <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:.88rem;color:var(--text2)">
        <input type="checkbox" id="m-sactive" ${s===null||s?.isActive?"checked":""} style="accent-color:var(--cyan);width:16px;height:16px" />
        Show on booking page (active)
      </label>
      <div class="modal-actions">
        <button class="btn-modal-cancel" onclick="closeModal()">Cancel</button>
        <button class="btn-modal-save" onclick="saveService('${s?.id||""}')">${s?"Save Changes":"Add Service"}</button>
      </div>
    </div>`;
  }

  else if(type==="reminder") {
    const c = data;
    const msg = `Hi ${c.name}! 👋\n\nIt's been a while since your last visit at our shop.\n\nTime for a fresh cut? 💈 We'd love to see you again!\n\nReply to book your slot. 📅`;
    title.textContent = "Send Reminder";
    body.innerHTML = `<div class="modal-form">
      <div style="display:flex;align-items:center;gap:12px;padding:12px;background:var(--bg3);border:1px solid var(--border);border-radius:10px;margin-bottom:4px">
        <span class="t-av" style="width:40px;height:40px;font-size:.9rem">${c.name[0]}</span>
        <div><div style="font-weight:700;color:#fff">${c.name}</div><div style="font-size:.8rem;color:var(--text3)"><i class="fa fa-phone"></i> ${c.phone} · Last visit: ${fmtDate(c.lastVisit)}</div></div>
      </div>
      <div class="field-wrap"><label>Message (WhatsApp / SMS)</label>
        <textarea class="field" id="m-rmsg" rows="5" style="resize:none;font-size:.82rem;line-height:1.6">${msg}</textarea>
      </div>
      <div id="reminderResult"></div>
      <div class="modal-actions">
        <button class="btn-modal-cancel" onclick="closeModal()">Close</button>
        <button class="btn-modal-save" style="background:linear-gradient(135deg,#25d366,#128c7e)" onclick="simulateSend('${c.id}','${c.name}','${c.phone}')"><i class="fab fa-whatsapp"></i> Send via WhatsApp</button>
      </div>
    </div>`;
  }
}

function onBookingSvcChange() {
  const sel  = document.getElementById("m-bservice");
  const opt  = sel.selectedOptions[0];
  const price = opt?.dataset?.price;
  if(price) document.getElementById("m-bprice").value = price;
}
function onTxSvcChange() {
  const sel  = document.getElementById("m-tservice");
  const opt  = sel.selectedOptions[0];
  const price = opt?.dataset?.price;
  if(price) document.getElementById("m-tprice").value = price;
}

function saveBooking() {
  const name  = document.getElementById("m-bname").value.trim();
  const phone = document.getElementById("m-bphone").value.trim();
  const svc   = document.getElementById("m-bservice").value;
  const date  = document.getElementById("m-bdate").value;
  const slot  = document.getElementById("m-bslot").value;
  const barber= document.getElementById("m-bbarber").value;
  const price = parseFloat(document.getElementById("m-bprice").value)||0;
  const notes = document.getElementById("m-bnotes").value.trim();
  if(!name||!phone||!svc||!date||!slot){ toast("Fill all required fields","error"); return; }
  const bookings = DB.get("bookings");
  bookings.unshift({id:uid(),customerName:name,customerPhone:phone,serviceName:svc,servicePrice:price,barber,date:new Date(date).toISOString(),timeSlot:slot,status:"pending",notes});
  DB.set("bookings",bookings);
  closeModal(); renderBookings(); toast("Booking created","success");
}

function simulateSend(cid, name, phone) {
  const msg = document.getElementById("m-rmsg").value;
  sentReminders.add(cid);
  document.getElementById("reminderResult").innerHTML = `
    <div class="notify-box">
      <h4><i class="fab fa-whatsapp"></i> Reminder Simulated Successfully</h4>
      <div class="notify-detail">
        <div>To: <span>${phone}</span></div>
        <div>Recipient: <span>${name}</span></div>
        <div>Channel: <span>WhatsApp (Simulated)</span></div>
        <div>Sent at: <span>${new Date().toLocaleString("en-IN")}</span></div>
        <div style="margin-top:8px;font-size:.78rem;color:var(--text3)">💡 To send real messages, integrate Twilio or WhatsApp Business API.</div>
      </div>
    </div>`;
  document.querySelector(".modal-actions .btn-modal-save").disabled = true;
  document.querySelector(".modal-actions .btn-modal-save").style.opacity = "0.5";
  toast("Reminder sent to "+name,"success");
  setTimeout(()=>{ closeModal(); renderReminders(); }, 2500);
}

function closeModal() {
  document.getElementById("modalOverlay").classList.add("hidden");
  document.body.style.overflow = "";
}
function closeModalOnOverlay(e) {
  if(e.target===document.getElementById("modalOverlay")) closeModal();
}
document.addEventListener("keydown", e => { if(e.key==="Escape") closeModal(); });

// ═══════════════════════════════════════════════════
//  TOAST
// ═══════════════════════════════════════════════════
function toast(msg, type="info") {
  const icons = { success:"fa-circle-check", error:"fa-circle-xmark", info:"fa-circle-info" };
  const el = document.createElement("div");
  el.className = `toast toast-${type}`;
  el.innerHTML = `<i class="fa ${icons[type]||icons.info}"></i><span>${msg}</span>`;
  document.getElementById("toastContainer").appendChild(el);
  setTimeout(()=>{ el.style.animation="toastOut .3s ease forwards"; setTimeout(()=>el.remove(),300); }, 3000);
}

// ═══════════════════════════════════════════════════
//  CHART CLEANUP
// ═══════════════════════════════════════════════════
function destroyChart(id) {
  if(chartInstances[id]) { chartInstances[id].destroy(); delete chartInstances[id]; }
}

// ═══════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════
(function init() {
  if(currentUser && currentUser.email) {
    if(!DB.get("services").length) seedDemoData();
    launchApp();
  } else {
    showLanding();
  }
})();
