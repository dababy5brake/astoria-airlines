const pages = [
  ["Home","index.html"],
  ["Flights","flights.html"],
  ["Destinations","destinations.html"],
  ["Fleet","fleet.html"],
  ["Experience","experience.html"],
  ["Loyalty","loyalty.html"],
  ["About","about.html"]
];

const currentPage = location.pathname.split("/").pop() || "index.html";

const header = document.getElementById("site-header");
if(header){
  header.innerHTML = `
    <a href="index.html" class="logo">
      <span class="logo-star">✧</span>
      <div><div class="logo-name">ASTORIA</div>
      <div class="logo-sub">AIRLINES</div></div>
    </a>
    <button class="menu-toggle" onclick="toggleMenu()">☰</button>
    <nav id="main-nav">
      ${pages.map(([name,url]) =>
        `<a class="${currentPage===url?'active':''}" href="${url}">${name.toUpperCase()}</a>`
      ).join("")}
      <a class="account-link" href="account.html">SIGN IN</a>
    </nav>`;
}

const footer = document.getElementById("site-footer");
if(footer){
  footer.innerHTML = `
    <div class="footer-grid">
      <div>
        <div class="logo">
          <span class="logo-star">✧</span>
          <div><div class="logo-name">ASTORIA</div>
          <div class="logo-sub">AIRLINES</div></div>
        </div>
        <br><p>THE WORLD, REFINED.</p>
        <p>Redefining the international journey.</p>
      </div>
      <div><h3>Explore</h3>
        <a href="destinations.html">Destinations</a>
        <a href="fleet.html">Our fleet</a>
        <a href="experience.html">Travel classes</a>
      </div>
      <div><h3>Information</h3>
        <a href="about.html">About Astoria</a>
        <a href="flights.html">Flight search</a>
        <a href="loyalty.html">Loyalty</a>
      </div>
      <div><h3>Your account</h3>
        <a href="account.html">Sign in</a>
        <a href="account.html#register">Register</a>
        <a href="flights.html">Find flights</a>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© 2026 ASTORIA AIRLINES. ALL RIGHTS RESERVED.</span>
      <span>Astoria Airlines is a virtual airline project.</span>
    </div>`;
}

function toggleMenu(){
  document.getElementById("main-nav")?.classList.toggle("open");
}

/* CUSTOM DATE CALENDAR */

function setupCalendar(wrap){
  const button = wrap.querySelector(".date-display");
  const calendar = wrap.querySelector(".calendar");
  const hidden = wrap.querySelector("input[type=hidden]");
  let shown = new Date();
  shown.setDate(1);
  let selected = "";

  function render(){
    const year = shown.getFullYear();
    const month = shown.getMonth();
    const firstDay = new Date(year,month,1).getDay();
    const days = new Date(year,month+1,0).getDate();
    const today = new Date();
    today.setHours(0,0,0,0);

    calendar.innerHTML = `
      <div class="cal-head">
        <button type="button" class="prev">‹</button>
        <span class="cal-month">${shown.toLocaleString("en",{month:"long",year:"numeric"})}</span>
        <button type="button" class="next">›</button>
      </div>
      <div class="cal-grid">
        ${["Su","Mo","Tu","We","Th","Fr","Sa"].map(d=>`<span>${d}</span>`).join("")}
        ${Array(firstDay).fill("<span></span>").join("")}
        ${Array.from({length:days},(_,i)=>{
          const day=i+1;
          const date=new Date(year,month,day);
          const iso=`${year}-${String(month+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
          const disabled=date<today;
          return `<button type="button" class="cal-day ${selected===iso?"selected":""}" data-date="${iso}" ${disabled?"disabled":""}>${day}</button>`;
        }).join("")}
      </div>
      <div class="cal-foot">Select your departure date.</div>`;

    calendar.querySelector(".prev").onclick=()=>{
      shown.setMonth(shown.getMonth()-1);render();
    };
    calendar.querySelector(".next").onclick=()=>{
      shown.setMonth(shown.getMonth()+1);render();
    };

    calendar.querySelectorAll("[data-date]").forEach(day=>{
      day.onclick=()=>{
        selected=day.dataset.date;
        hidden.value=selected;
        button.textContent=new Date(selected+"T12:00:00").toLocaleDateString("en",{day:"numeric",month:"long",year:"numeric"});
        calendar.classList.remove("open");
        render();
      };
    });
  }

  button.addEventListener("click",()=>{
    document.querySelectorAll(".calendar.open").forEach(c=>c.classList.remove("open"));
    calendar.classList.toggle("open");
    render();
  });

  document.addEventListener("click",e=>{
    if(!wrap.contains(e.target)) calendar.classList.remove("open");
  });

  render();
}

document.querySelectorAll("[data-date-picker]").forEach(setupCalendar);

/* FLIGHT SEARCH */

document.querySelectorAll(".flight-form").forEach(form=>{
  form.addEventListener("submit",e=>{
    e.preventDefault();
    const origin=form.querySelector("[name=origin]").value.trim();
    const destination=form.querySelector("[name=destination]").value.trim();
    const date=form.querySelector("[name=date]").value;
    const cabin=form.querySelector("[name=cabin]").value;

    if(!date){
      alert("Please select a departure date.");
      return;
    }
    if(!origin || !destination){
      alert("Please enter both departure and arrival cities.");
      return;
    }
    if(origin.toLowerCase()===destination.toLowerCase()){
      alert("Departure and arrival cities must be different.");
      return;
    }

    const params=new URLSearchParams({origin,destination,date,cabin});
    location.href="flights.html?"+params.toString();
  });
});

/* DISPLAY SEARCH DETAILS */

const result=document.getElementById("search-result");
if(result){
  const q=new URLSearchParams(location.search);
  if(q.has("origin")){
    result.innerHTML=`
      <div class="search-summary">
        <div class="eyebrow">YOUR SEARCH</div>
        <h2>${escapeText(q.get("origin"))} → ${escapeText(q.get("destination"))}</h2>
        <p>Departure: ${escapeText(q.get("date"))}</p>
        <p>Cabin: ${escapeText(q.get("cabin"))}</p>
      </div>
      <p>Flight inventory is not connected yet. These are search details, not a confirmed booking.</p>`;
  }
}

function escapeText(value){
  return String(value||"").replace(/[&<>"']/g,c=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
}

/* ACCOUNT DEMO */

document.querySelectorAll("[data-demo-account]").forEach(form=>{
  form.addEventListener("submit",e=>{
    e.preventDefault();
    alert("Customer account services are not connected yet. Account registration and login will be added with Supabase.");
  });
});
