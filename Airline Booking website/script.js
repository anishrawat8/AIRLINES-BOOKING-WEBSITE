const CITIES = [
  {code:'DEL',name:'New Delhi',full:'Indira Gandhi International Airport'},
  {code:'BOM',name:'Mumbai',full:'Chhatrapati Shivaji Maharaj International Airport'},
  {code:'BLR',name:'Bengaluru',full:'Kempegowda International Airport'},
  {code:'MAA',name:'Chennai',full:'Chennai International Airport'},
  {code:'CCU',name:'Kolkata',full:'Netaji Subhas Chandra Bose International Airport'},
  {code:'HYD',name:'Hyderabad',full:'Rajiv Gandhi International Airport'},
  {code:'AMD',name:'Ahmedabad',full:'Sardar Vallabhbhai Patel International Airport'},
  {code:'COK',name:'Kochi',full:'Cochin International Airport'},
  {code:'PNQ',name:'Pune',full:'Pune Airport'},
  {code:'GOI',name:'Goa',full:'Goa International Airport'},
  {code:'DXB',name:'Dubai',full:'Dubai International Airport'},
  {code:'SIN',name:'Singapore',full:'Singapore Changi Airport'},
  {code:'LHR',name:'London',full:'Heathrow Airport'},
  {code:'JFK',name:'New York',full:'John F. Kennedy International Airport'},
  {code:'SYD',name:'Sydney',full:'Kingsford Smith Airport'},
  {code:'NRT',name:'Tokyo',full:'Narita International Airport'},
];

// Airlines with brand colors
const AIRLINES = [
  {name:'IndiGo',code:'6E',color:'#2e3192',text:'#fff',emoji:'💙'},
  {name:'Air India',code:'AI',color:'#C41230',text:'#fff',emoji:'❤'},
  {name:'SpiceJet',code:'SG',color:'#e0232e',text:'#fff',emoji:'🌶'},
  {name:'Vistara',code:'UK',color:'#5c2d91',text:'#fff',emoji:'💜'},
  {name:'GoAir',code:'G8',color:'#ef5a2a',text:'#fff',emoji:'🟠'},
  {name:'Emirates',code:'EK',color:'#d71920',text:'#fff',emoji:'🇦🇪'},
  {name:'Singapore Air',code:'SQ',color:'#003b71',text:'#fff',emoji:'🦁'},
  {name:'British Airways',code:'BA',color:'#075AAA',text:'#fff',emoji:'🇬🇧'},
];

// Generate flight data
function generateFlights() {
  const saved = localStorage.getItem('sw_flights');
  if (saved) return JSON.parse(saved);

  const flights = [];
  const routes = [
    ['DEL','BOM'],['DEL','BLR'],['DEL','MAA'],['DEL','CCU'],['BOM','BLR'],
    ['BOM','MAA'],['BOM','GOI'],['BLR','HYD'],['DEL','DXB'],['BOM','DXB'],
    ['DEL','SIN'],['BOM','LHR'],['DEL','LHR'],['DEL','JFK'],['BOM','JFK'],
    ['BOM','NRT'],['DEL','SYD'],['DEL','AMD'],['BOM','PNQ'],['BLR','COK'],
  ];

  routes.forEach((route,ri) => {
    const count = Math.floor(Math.random()*3)+2; // 2-4 flights per route
    for(let i=0;i<count;i++){
      const airline = AIRLINES[Math.floor(Math.random()*AIRLINES.length)];
      const baseHour = Math.floor(Math.random()*20);
      const baseMin = [0,15,30,45][Math.floor(Math.random()*4)];
      const durHours = Math.floor(Math.random()*8)+1;
      const durMins = [0,15,30,45][Math.floor(Math.random()*4)];
      const arrHour = (baseHour + durHours + Math.floor((baseMin+durMins)/60)) % 24;
      const arrMin = (baseMin + durMins) % 60;
      const price = Math.floor(Math.random()*8000)+2500;
      flights.push({
        id:`FL${String(ri*10+i).padStart(4,'0')}`,
        airline:airline.name,
        airlineCode:airline.code,
        airlineColor:airline.color,
        airlineText:airline.text,
        flightNo:`${airline.code}-${Math.floor(Math.random()*900)+100}`,
        from:route[0], to:route[1],
        departTime:`${String(baseHour).padStart(2,'0')}:${String(baseMin).padStart(2,'0')}`,
        arriveTime:`${String(arrHour).padStart(2,'0')}:${String(arrMin).padStart(2,'0')}`,
        duration:`${durHours}h ${durMins>0?durMins+'m':''}`.trim(),
        durationMins:durHours*60+durMins,
        price:price,
        businessPrice:Math.floor(price*2.8),
        firstPrice:Math.floor(price*4.5),
        seats:Math.floor(Math.random()*60)+20,
        stops:Math.random()>0.7?'1stop':'direct',
      });
    }
  });
  localStorage.setItem('sw_flights',JSON.stringify(flights));
  return flights;
}

let allFlights = generateFlights();
let searchResults = [];
let currentSearchParams = {};
let selectedFlight = null;
let currentStep = 1;
let selectedSeats = [];
let passengerData = [];
let currentBooking = null;
let currentUser = null;
let selectedPaymentMethod = 'card';

/* ============================================================
   INIT
   ============================================================ */
function init() {
  // Populate city dropdowns
  const cityOpts = CITIES.map(c=>`<option value="${c.code}">${c.code} – ${c.name}</option>`).join('');
  ['from-city','to-city','f-from','f-to','af-from','af-to'].forEach(id=>{
    const el = document.getElementById(id);
    if(el){ el.innerHTML = `<option value="">Select city</option>${cityOpts}`; }
  });

  // Set min date
  const today = new Date().toISOString().split('T')[0];
  ['dep-date','ret-date','f-date'].forEach(id=>{
    const el = document.getElementById(id);
    if(el) el.min = today;
  });

  // Popular destinations
  renderPopularDestinations();

  // Navbar scroll
  window.addEventListener('scroll',()=>{
    document.getElementById('navbar').classList.toggle('scrolled',window.scrollY>20);
    document.getElementById('scroll-top').classList.toggle('visible',window.scrollY>300);
  });

  // Restore login state
  const savedUser = localStorage.getItem('sw_user');
  if(savedUser){ currentUser = JSON.parse(savedUser); updateNavForUser(); }

  // Admin panel
  renderAdminStats();
  renderAdminFlightsTable();
  renderAdminBookingsTable();
  renderAdminUsersTable();
  renderRecentBookings();
}

/* ============================================================
   PAGE NAVIGATION
   ============================================================ */
function showPage(page) {
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');
  document.querySelectorAll('.nav-links a').forEach(a=>a.classList.remove('active'));
  const navEl = document.getElementById(`nav-${page}`);
  if(navEl) navEl.classList.add('active');
  window.scrollTo({top:0,behavior:'smooth'});
  if(page==='admin'){renderAdminStats();renderAdminFlightsTable();renderAdminBookingsTable();renderAdminUsersTable();renderRecentBookings();}
}

/* ============================================================
   MOBILE MENU
   ============================================================ */
function toggleMobileMenu() {
  document.getElementById('mobile-menu').classList.toggle('open');
}
function closeMobileMenu() {
  document.getElementById('mobile-menu').classList.remove('open');
}

/* ============================================================
   POPULAR DESTINATIONS
   ============================================================ */
function renderPopularDestinations() {
  const pops = [
    {from:'DEL',to:'GOI',price:3499,img:'🏖'},
    {from:'BOM',to:'SIN',price:12499,img:'🦁'},
    {from:'DEL',to:'DXB',price:8999,img:'🕌'},
    {from:'BLR',to:'LHR',price:34999,img:'🎡'},
    {from:'DEL',to:'NRT',price:28999,img:'🗾'},
    {from:'BOM',to:'SYD',price:42999,img:'🦘'},
  ];
  const container = document.getElementById('popular-destinations');
  container.innerHTML = pops.map(p=>{
    const fc = CITIES.find(c=>c.code===p.from);
    const tc = CITIES.find(c=>c.code===p.to);
    return `<div class="card" style="cursor:pointer" onclick="quickSearch('${p.from}','${p.to}')">
      <div style="font-size:2.5rem;margin-bottom:1rem;display:block">${p.img}</div>
      <h3 style="margin-bottom:0.25rem">${tc.name}</h3>
      <p style="font-size:0.82rem;color:var(--sky-gray);margin-bottom:1rem">${fc.name} → ${tc.name}</p>
      <div style="display:flex;align-items:center;justify-content:space-between">
        <span style="font-size:0.78rem;color:var(--sky-gray)">From</span>
        <span style="font-family:'Syne',sans-serif;font-size:1.2rem;font-weight:700;color:var(--sky-gold)">₹${p.price.toLocaleString()}</span>
      </div>
    </div>`;
  }).join('');
}

function quickSearch(from,to) {
  document.getElementById('f-from').value = from;
  document.getElementById('f-to').value = to;
  showPage('flights');
  doFlightSearch();
}

/* ============================================================
   SEARCH FLIGHTS
   ============================================================ */
function setTripType(type,el) {
  document.querySelectorAll('.search-tab').forEach(t=>t.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('return-date-group').style.display = type==='round-trip'?'block':'none';
}

function swapCities() {
  const f = document.getElementById('from-city');
  const t = document.getElementById('to-city');
  [f.value,t.value]=[t.value,f.value];
}

function swapFlightCities() {
  const f = document.getElementById('f-from');
  const t = document.getElementById('f-to');
  [f.value,t.value]=[t.value,f.value];
}

function searchFlights() {
  const from = document.getElementById('from-city').value;
  const to = document.getElementById('to-city').value;
  const date = document.getElementById('dep-date').value;
  const pax = document.getElementById('passengers').value;
  const cls = document.getElementById('travel-class').value;
  if(!from||!to){showToast('Please select departure and arrival cities','error');return;}
  if(from===to){showToast('Origin and destination cannot be the same','error');return;}

  document.getElementById('f-from').value = from;
  document.getElementById('f-to').value = to;
  if(date) document.getElementById('f-date').value = date;
  document.getElementById('f-pax').value = pax;
  document.getElementById('f-class').value = cls;

  showPage('flights');
  doFlightSearch();
}

function doFlightSearch() {
  const from = document.getElementById('f-from').value;
  const to = document.getElementById('f-to').value;
  const pax = parseInt(document.getElementById('f-pax').value)||1;
  const cls = document.getElementById('f-class').value;
  const date = document.getElementById('f-date').value;
  if(!from||!to){showToast('Please select origin and destination','error');return;}
  if(from===to){showToast('Origin and destination cannot be the same','error');return;}

  currentSearchParams = {from,to,pax,cls,date};

  // Show loading
  const resultsEl = document.getElementById('flight-results');
  resultsEl.innerHTML = '<div class="spinner"></div>';

  setTimeout(()=>{
    let results = allFlights.filter(f=>f.from===from&&f.to===to);
    if(results.length===0){
      // Also show reverse + connecting flights suggestion
      results = allFlights.filter(f=>(f.from===from||f.to===to));
      if(results.length===0){
        resultsEl.innerHTML = `<div class="no-results"><span class="emoji">😔</span><h3>No flights found</h3><p>No direct flights available for this route. Try different dates or airports.</p></div>`;
        return;
      }
    }
    searchResults = results;
    currentSearchParams.results = results;
    renderFlightResults(results, from, to, pax, cls);
  },600);
}

function renderFlightResults(flights, from, to, pax, cls) {
  const fromCity = CITIES.find(c=>c.code===from);
  const toCity = CITIES.find(c=>c.code===to);
  const resultsEl = document.getElementById('flight-results');

  if(flights.length===0){
    resultsEl.innerHTML=`<div class="no-results"><span class="emoji">🔍</span><h3>No flights match your filters</h3><p>Try adjusting your filters.</p></div>`;
    return;
  }

  const priceKey = cls==='economy'?'price':cls==='business'?'businessPrice':'firstPrice';
  const classLabel = cls.charAt(0).toUpperCase()+cls.slice(1);

  resultsEl.innerHTML = `
    <div class="results-header">
      <div>
        <h3>${fromCity?fromCity.name:from} → ${toCity?toCity.name:to}</h3>
        <p style="font-size:0.85rem;color:var(--sky-gray);margin-top:0.25rem">${flights.length} flights found · ${pax} passenger(s) · ${classLabel}</p>
      </div>
    </div>
    ${flights.map(f=>flightCardHTML(f,pax,cls,priceKey)).join('')}
  `;
}

function flightCardHTML(f,pax,cls,priceKey) {
  const price = f[priceKey] || f.price;
  const total = price * pax;
  const stopBadge = f.stops==='direct'
    ? `<span class="badge badge-green">Non-stop</span>`
    : `<span class="badge badge-blue">1 Stop</span>`;
  return `
    <div class="flight-card mb-2" id="fc-${f.id}">
      <div class="flight-airline">
        <div class="airline-logo" style="background:${f.airlineColor};color:${f.airlineText}">${f.airlineCode}</div>
        <div>
          <div style="font-weight:600;font-size:0.95rem">${f.airline}</div>
          <div style="font-size:0.78rem;color:var(--sky-gray)">${f.flightNo}</div>
          <div class="mt-1">${stopBadge}</div>
        </div>
      </div>
      <div class="flight-route">
        <div class="route-time">
          <div class="time">${f.departTime}</div>
          <div class="code">${f.from}</div>
        </div>
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:80px">
          <div style="width:100%;position:relative;display:flex;align-items:center">
            <div style="flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--sky-accent),transparent)"></div>
            <span style="position:relative;background:var(--sky-dark);padding:0 0.3rem;font-size:0.9rem;color:var(--sky-accent)">✈</span>
            <div style="flex:1;height:1px;background:linear-gradient(90deg,var(--sky-accent),transparent)"></div>
          </div>
          <div style="font-size:0.72rem;color:var(--sky-gray)">${f.duration}</div>
        </div>
        <div class="route-time">
          <div class="time">${f.arriveTime}</div>
          <div class="code">${f.to}</div>
        </div>
      </div>
      <div class="flight-price">
        <div class="price">₹${price.toLocaleString()}</div>
        <div class="per">per person · ${(cls||'Economy').charAt(0).toUpperCase()+(cls||'Economy').slice(1)}</div>
        ${pax>1?`<div style="font-size:0.8rem;color:var(--sky-gold);margin-top:2px">Total: ₹${total.toLocaleString()}</div>`:''}
        <div class="seats">✓ ${f.seats} seats left</div>
        <div class="flight-meta">
          ${f.seats<10?`<span class="badge badge-red">Only ${f.seats} left!</span>`:''}
        </div>
        <button class="btn btn-primary btn-sm mt-1" onclick="selectFlight('${f.id}','${cls}',${pax})">
          Select →
        </button>
      </div>
    </div>
  `;
}

function applySortFilter() {
  if(!searchResults.length) return;
  let results = [...searchResults];
  const sort = document.getElementById('sort-by').value;
  const stops = document.getElementById('filter-stops').value;
  const cls = document.getElementById('filter-class-f').value;

  if(stops==='direct') results=results.filter(f=>f.stops==='direct');
  if(stops==='1stop') results=results.filter(f=>f.stops==='1stop');

  const priceKey = cls==='economy'||cls==='all'?'price':cls==='business'?'businessPrice':'firstPrice';

  if(sort==='price-asc') results.sort((a,b)=>a[priceKey]-b[priceKey]);
  if(sort==='price-desc') results.sort((a,b)=>b[priceKey]-a[priceKey]);
  if(sort==='duration-asc') results.sort((a,b)=>a.durationMins-b.durationMins);
  if(sort==='depart-asc') results.sort((a,b)=>a.departTime.localeCompare(b.departTime));
  if(sort==='depart-desc') results.sort((a,b)=>b.departTime.localeCompare(a.departTime));

  const c = currentSearchParams;
  renderFlightResults(results,c.from,c.to,c.pax,c.cls==='all'?'economy':c.cls);
}

/* ============================================================
   BOOKING FLOW
   ============================================================ */
function selectFlight(flightId, cls, pax) {
  selectedFlight = allFlights.find(f=>f.id===flightId);
  if(!selectedFlight) return;
  currentSearchParams.cls = cls;
  currentSearchParams.pax = pax;
  currentStep = 1;
  selectedSeats = [];
  passengerData = [];

  // Render flight summary
  renderBookingSummary();

  // Render passenger forms
  renderPassengerForms(pax);

  // Generate seat map
  generateSeatMap();
  document.getElementById('seats-needed').textContent = pax;

  // Update progress
  updateStepUI(1);

  showPage('booking');
  showToast(`✈ ${selectedFlight.flightNo} selected! Complete your booking below.`,'info');
}

function renderBookingSummary() {
  const f = selectedFlight;
  const pax = currentSearchParams.pax||1;
  const cls = currentSearchParams.cls||'economy';
  const priceKey = cls==='economy'?'price':cls==='business'?'businessPrice':'firstPrice';
  const price = f[priceKey]||f.price;

  document.getElementById('selected-flight-summary').innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1rem">
      <div style="display:flex;align-items:center;gap:1rem">
        <div class="airline-logo" style="background:${f.airlineColor};color:${f.airlineText}">${f.airlineCode}</div>
        <div>
          <div style="font-weight:600">${f.airline} · ${f.flightNo}</div>
          <div style="font-size:0.82rem;color:var(--sky-gray)">${f.from} → ${f.to} · ${f.duration} · ${f.departTime}–${f.arriveTime}</div>
        </div>
      </div>
      <div style="text-align:right">
        <div style="font-family:'Syne';font-size:1.3rem;font-weight:700;color:var(--sky-gold)">₹${(price*pax).toLocaleString()}</div>
        <div style="font-size:0.78rem;color:var(--sky-gray)">${pax} pax · ${cls.charAt(0).toUpperCase()+cls.slice(1)}</div>
      </div>
    </div>
  `;
}

function renderPassengerForms(count) {
  const container = document.getElementById('passenger-forms');
  let html = '';
  for(let i=0;i<count;i++){
    html += `
      <div style="border:1px solid var(--card-border);border-radius:12px;padding:1.25rem;margin-bottom:1rem">
        <h4 style="margin-bottom:1rem;font-size:0.95rem;color:var(--sky-bright)">Passenger ${i+1}</h4>
        <div class="passenger-grid">
          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input type="text" class="form-control" id="p${i}-name" placeholder="As on passport">
          </div>
          <div class="form-group">
            <label class="form-label">Age</label>
            <input type="number" class="form-control" id="p${i}-age" placeholder="25" min="1" max="120">
          </div>
          <div class="form-group">
            <label class="form-label">Gender</label>
            <select class="form-control" id="p${i}-gender">
              <option value="">Select</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>
        ${i===0?`<div class="form-group mt-2"><label class="form-label">Email (for confirmation)</label><input type="email" class="form-control" id="p0-email" placeholder="you@email.com"></div>`:''}
      </div>
    `;
  }
  container.innerHTML = html;
}

function generateSeatMap() {
  const map = document.getElementById('seat-map');
  const rows = 20;
  const cols = ['A','B','C','D','E','F'];
  let html = '';

  // Randomise occupied seats
  const occupied = new Set();
  for(let i=0;i<40;i++){
    const r = Math.floor(Math.random()*rows)+1;
    const c = cols[Math.floor(Math.random()*6)];
    occupied.add(`${r}${c}`);
  }

  for(let r=1;r<=rows;r++){
    html += `<div class="seat-row"><div class="seat-row-num">${r}</div>`;
    cols.forEach((col,ci)=>{
      if(ci===3) html += `<div class="seat-aisle"></div>`;
      const seatId = `${r}${col}`;
      const isOcc = occupied.has(seatId);
      const isFirst = r<=2;
      let cls = isOcc?'occupied':(isFirst?'first-class':'available');
      html += `<div class="seat ${cls}" id="seat-${seatId}" onclick="${isOcc?'':'toggleSeat(\''+seatId+'\')'}">${seatId}</div>`;
    });
    html += '</div>';
  }
  map.innerHTML = html;
}

function toggleSeat(seatId) {
  const pax = currentSearchParams.pax||1;
  const el = document.getElementById(`seat-${seatId}`);
  if(!el) return;

  if(selectedSeats.includes(seatId)){
    selectedSeats = selectedSeats.filter(s=>s!==seatId);
    el.classList.remove('selected');
  } else {
    if(selectedSeats.length>=pax){showToast(`You can only select ${pax} seat(s)`,'error');return;}
    selectedSeats.push(seatId);
    el.classList.add('selected');
  }
  document.getElementById('selected-seats-display').innerHTML =
    selectedSeats.length?`Selected seats: <strong style="color:var(--sky-bright)">${selectedSeats.join(', ')}</strong>`:'No seats selected';
}

function nextStep(step) {
  // Validate current step
  if(currentStep===1 && !validatePassengers()) return;
  if(currentStep===2){
    const pax = currentSearchParams.pax||1;
    if(selectedSeats.length<pax){
      showToast(`Please select ${pax} seat(s) to continue`,'error');return;
    }
  }
  if(currentStep===3) renderPaymentSummary();
  currentStep=step;
  updateStepUI(step);
  if(step===3) renderReviewStep();
  window.scrollTo({top:0,behavior:'smooth'});
}

function prevStep(step){currentStep=step;updateStepUI(step);}

function updateStepUI(step){
  document.querySelectorAll('.step-content').forEach(s=>s.classList.remove('active'));
  document.getElementById(`step-${step}`).classList.add('active');
  [1,2,3,4].forEach(i=>{
    const ind = document.getElementById(`step-indicator-${i}`);
    ind.classList.remove('active','done');
    if(i<step) ind.classList.add('done');
    if(i===step) ind.classList.add('active');
  });
  document.getElementById('booking-progress').style.width=`${step*25}%`;
}

function validatePassengers(){
  const count = currentSearchParams.pax||1;
  passengerData = [];
  let valid = true;
  for(let i=0;i<count;i++){
    const name = document.getElementById(`p${i}-name`)?.value.trim();
    const age = document.getElementById(`p${i}-age`)?.value;
    const gender = document.getElementById(`p${i}-gender`)?.value;
    if(!name||!age||!gender){
      showToast(`Please fill all details for Passenger ${i+1}`,'error');
      valid=false; break;
    }
    passengerData.push({name,age,gender});
  }
  if(valid && count>0){
    const email = document.getElementById('p0-email')?.value;
    if(email) passengerData[0].email=email;
  }
  return valid;
}

function renderReviewStep(){
  const f = selectedFlight;
  const pax = currentSearchParams.pax||1;
  const cls = currentSearchParams.cls||'economy';
  const priceKey = cls==='economy'?'price':cls==='business'?'businessPrice':'firstPrice';
  const basePrice = (f[priceKey]||f.price);
  const taxes = Math.floor(basePrice*0.12);
  const convenience = 299;
  const total = (basePrice*pax)+taxes+convenience;

  const container = document.getElementById('booking-review');
  container.innerHTML = `
    <div style="margin-bottom:1.5rem">
      <h4 style="margin-bottom:1rem;color:var(--sky-bright)">Flight Details</h4>
      <div style="display:flex;gap:1rem;align-items:center;padding:1rem;background:rgba(255,255,255,0.03);border-radius:10px">
        <div class="airline-logo" style="background:${f.airlineColor};color:${f.airlineText}">${f.airlineCode}</div>
        <div style="flex:1">
          <div style="font-weight:600">${f.airline} · ${f.flightNo}</div>
          <div style="font-size:0.85rem;color:var(--sky-gray)">${f.from} → ${f.to} · ${f.departTime} – ${f.arriveTime} · ${f.duration}</div>
          <div style="font-size:0.82rem;margin-top:0.25rem">Class: <strong>${cls.charAt(0).toUpperCase()+cls.slice(1)}</strong> · Seats: <strong>${selectedSeats.join(', ')}</strong></div>
        </div>
      </div>
    </div>
    <div style="margin-bottom:1.5rem">
      <h4 style="margin-bottom:1rem;color:var(--sky-bright)">Passengers</h4>
      ${passengerData.map((p,i)=>`
        <div style="display:flex;justify-content:space-between;padding:0.6rem 0;border-bottom:1px solid rgba(255,255,255,0.06);font-size:0.9rem">
          <span style="color:var(--sky-gray)">Passenger ${i+1}</span>
          <span>${p.name} · ${p.age}yrs · ${p.gender}</span>
        </div>
      `).join('')}
    </div>
    <div>
      <h4 style="margin-bottom:1rem;color:var(--sky-bright)">Fare Summary</h4>
      <table class="fare-table">
        <tr><td style="color:var(--sky-gray)">Base Fare (${pax}×₹${basePrice.toLocaleString()})</td><td>₹${(basePrice*pax).toLocaleString()}</td></tr>
        <tr><td style="color:var(--sky-gray)">Taxes & Fees (12%)</td><td>₹${taxes.toLocaleString()}</td></tr>
        <tr><td style="color:var(--sky-gray)">Convenience Fee</td><td>₹${convenience.toLocaleString()}</td></tr>
        <tr class="fare-total"><td>Total Amount</td><td>₹${total.toLocaleString()}</td></tr>
      </table>
    </div>
  `;
}

function renderPaymentSummary(){
  const f = selectedFlight;
  const pax = currentSearchParams.pax||1;
  const cls = currentSearchParams.cls||'economy';
  const priceKey = cls==='economy'?'price':cls==='business'?'businessPrice':'firstPrice';
  const basePrice = (f[priceKey]||f.price);
  const taxes = Math.floor(basePrice*0.12);
  const total = (basePrice*pax)+taxes+299;

  document.getElementById('payment-total-summary').innerHTML = `
    <div style="background:rgba(245,166,35,0.08);border:1px solid rgba(245,166,35,0.2);border-radius:12px;padding:1rem;display:flex;justify-content:space-between;align-items:center">
      <span style="color:var(--sky-gray)">Total Payable Amount</span>
      <span style="font-family:'Syne';font-size:1.4rem;font-weight:700;color:var(--sky-gold)">₹${total.toLocaleString()}</span>
    </div>
  `;
  document.getElementById('pay-btn').textContent = `🔒 Pay ₹${total.toLocaleString()}`;
}

function selectPayment(method, el) {
  selectedPaymentMethod = method;
  document.querySelectorAll('.payment-method').forEach(m=>m.classList.remove('selected'));
  el.classList.add('selected');
  ['card','upi','netbanking','wallet'].forEach(m=>{
    document.getElementById(`payment-${m}-form`).classList.add('hidden');
  });
  document.getElementById(`payment-${method}-form`).classList.remove('hidden');
}

function formatCard(el){
  let v=el.value.replace(/\D/g,'').substring(0,16);
  el.value=v.replace(/(.{4})/g,'$1 ').trim();
}
function formatExpiry(el){
  let v=el.value.replace(/\D/g,'');
  if(v.length>=2) v=v.substring(0,2)+'/'+v.substring(2,4);
  el.value=v;
}

function confirmPayment(){
  // Validate payment
  if(selectedPaymentMethod==='card'){
    const num = document.getElementById('card-number').value.replace(/\s/g,'');
    const name = document.getElementById('card-name').value.trim();
    const exp = document.getElementById('card-expiry').value;
    const cvv = document.getElementById('card-cvv').value;
    if(num.length<16||!name||exp.length<5||cvv.length<3){
      showToast('Please fill in all card details','error'); return;
    }
  }

  // Generate PNR
  const pnr = 'SW'+Math.random().toString(36).substring(2,8).toUpperCase();
  const f = selectedFlight;
  const pax = currentSearchParams.pax||1;
  const cls = currentSearchParams.cls||'economy';
  const priceKey = cls==='economy'?'price':cls==='business'?'businessPrice':'firstPrice';
  const basePrice = (f[priceKey]||f.price);
  const total = (basePrice*pax)+Math.floor(basePrice*0.12)+299;

  currentBooking = {
    pnr, flightId:f.id,
    airline:f.airline, flightNo:f.flightNo,
    from:f.from, to:f.to,
    departTime:f.departTime, arriveTime:f.arriveTime, duration:f.duration,
    passengers:passengerData, seats:selectedSeats,
    class:cls, total, date: new Date().toLocaleDateString('en-IN'),
    status:'Confirmed',
    paymentMethod:selectedPaymentMethod,
    bookedBy: currentUser?currentUser.email:''
  };

  // Save to localStorage
  const bookings = JSON.parse(localStorage.getItem('sw_bookings')||'[]');
  bookings.push(currentBooking);
  localStorage.setItem('sw_bookings', JSON.stringify(bookings));

  renderTicket(currentBooking);
  showPage('confirmation');
  showToast(`🎉 Booking confirmed! PNR: ${pnr}`,'');
}

function renderTicket(b) {
  const fromCity = CITIES.find(c=>c.code===b.from);
  const toCity = CITIES.find(c=>c.code===b.to);

  // Barcode visual
  const bars = Array.from({length:40},()=>`<div style="width:${Math.random()>0.5?3:2}px;height:${30+Math.floor(Math.random()*20)}px;background:var(--sky-bright);opacity:${0.4+Math.random()*0.5};border-radius:1px"></div>`).join('');

  document.getElementById('confirmation-ticket').innerHTML = `
    <div class="ticket-header">
      <div>
        <div style="font-size:0.8rem;opacity:0.75;margin-bottom:0.25rem">Boarding Pass</div>
        <h2>✈ ${b.airline}</h2>
      </div>
      <div style="text-align:right">
        <div style="font-size:0.8rem;opacity:0.75">Flight</div>
        <div style="font-family:'Syne';font-size:1.2rem;font-weight:700">${b.flightNo}</div>
      </div>
    </div>
    <div class="ticket-body">
      <div class="ticket-route">
        <div class="ticket-city">
          <div class="city-code">${b.from}</div>
          <div class="city-name">${fromCity?fromCity.name:b.from}</div>
        </div>
        <div class="ticket-divider">
          <div style="position:relative;height:2px;background:none;border-top:2px dashed rgba(79,163,227,0.3)"></div>
          <div style="text-align:center;margin-top:0.5rem;font-size:1.5rem">✈</div>
          <div style="font-size:0.75rem;color:var(--sky-gray);text-align:center">${b.duration}</div>
        </div>
        <div class="ticket-city" style="text-align:right">
          <div class="city-code">${b.to}</div>
          <div class="city-name">${toCity?toCity.name:b.to}</div>
        </div>
      </div>
      <div class="ticket-info">
        <div class="ticket-info-item"><span>Date</span><strong>${b.date}</strong></div>
        <div class="ticket-info-item"><span>Departs</span><strong>${b.departTime}</strong></div>
        <div class="ticket-info-item"><span>Arrives</span><strong>${b.arriveTime}</strong></div>
        <div class="ticket-info-item"><span>Passenger</span><strong>${b.passengers[0]?.name||'—'}</strong></div>
        <div class="ticket-info-item"><span>Seat(s)</span><strong>${b.seats.join(', ')}</strong></div>
        <div class="ticket-info-item"><span>Class</span><strong>${b.class.charAt(0).toUpperCase()+b.class.slice(1)}</strong></div>
        <div class="ticket-info-item"><span>Total Paid</span><strong style="color:var(--sky-gold)">₹${b.total.toLocaleString()}</strong></div>
        <div class="ticket-info-item"><span>Status</span><strong style="color:var(--sky-success)">✓ ${b.status}</strong></div>
      </div>
    </div>
    <div class="ticket-barcode">
      <div style="display:flex;gap:2px;align-items:flex-end">${bars}</div>
      <div style="text-align:right">
        <div style="font-size:0.7rem;color:var(--sky-gray);margin-bottom:0.25rem">PNR</div>
        <div class="pnr">${b.pnr}</div>
      </div>
    </div>
  `;
}

function downloadTicket() {
  if(!currentBooking){showToast('No booking to download','error');return;}
  const b = currentBooking;
  const content = `
SKYWAY AIRLINES – E-TICKET
===========================
PNR: ${b.pnr}
Status: ${b.status}

FLIGHT DETAILS
--------------
Flight: ${b.flightNo} | ${b.airline}
Route: ${b.from} → ${b.to}
Date: ${b.date}
Departure: ${b.departTime} | Arrival: ${b.arriveTime}
Duration: ${b.duration}
Class: ${b.class.charAt(0).toUpperCase()+b.class.slice(1)}
Seat(s): ${b.seats.join(', ')}

PASSENGERS
----------
${b.passengers.map((p,i)=>`${i+1}. ${p.name} | Age: ${p.age} | Gender: ${p.gender}`).join('\n')}

FARE SUMMARY
------------
Total Paid: INR ${b.total.toLocaleString()}
Payment Method: ${b.paymentMethod.toUpperCase()}

===========================
Thank you for flying SkyWay!
For support: support@skyway-airlines.com
`;
  const blob = new Blob([content],{type:'text/plain'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `SkyWay_Ticket_${b.pnr}.txt`;
  a.click();
  showToast('Ticket downloaded successfully!','');
}

/* ============================================================
   AUTH SYSTEM
   ============================================================ */
function openAuth(tab='login'){
  document.getElementById('auth-modal').classList.add('open');
  switchAuthTab(tab);
}
function closeAuth(){document.getElementById('auth-modal').classList.remove('open');}
function closeAuthOnOverlay(e){if(e.target.id==='auth-modal')closeAuth();}
function switchAuthTab(tab){
  ['login','register'].forEach(t=>{
    document.getElementById(`tab-${t}`).classList.toggle('active',t===tab);
    document.getElementById(`form-${t}`).classList.toggle('active',t===tab);
  });
}

function doLogin(){
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-password').value;
  let valid=true;
  if(!email||!/\S+@\S+\.\S+/.test(email)){document.getElementById('login-email-err').classList.add('show');valid=false;}
  else document.getElementById('login-email-err').classList.remove('show');
  if(!pass){document.getElementById('login-pass-err').classList.add('show');valid=false;}
  else document.getElementById('login-pass-err').classList.remove('show');
  if(!valid) return;

  const users = JSON.parse(localStorage.getItem('sw_users')||'[]');
  const user = users.find(u=>u.email===email&&u.password===btoa(pass));
  if(!user){showToast('Invalid email or password','error');return;}

  currentUser = user;
  localStorage.setItem('sw_user',JSON.stringify(user));
  updateNavForUser();
  closeAuth();
  showToast(`Welcome back, ${user.firstName}! ✈`,'');
}

function doRegister(){
  const fname=document.getElementById('reg-fname').value.trim();
  const lname=document.getElementById('reg-lname').value.trim();
  const email=document.getElementById('reg-email').value.trim();
  const phone=document.getElementById('reg-phone').value.trim();
  const pass=document.getElementById('reg-password').value;
  const conf=document.getElementById('reg-confirm').value;
  let valid=true;
  if(!fname){document.getElementById('reg-fname-err').classList.add('show');valid=false;}else document.getElementById('reg-fname-err').classList.remove('show');
  if(!email||!/\S+@\S+\.\S+/.test(email)){document.getElementById('reg-email-err').classList.add('show');valid=false;}else document.getElementById('reg-email-err').classList.remove('show');
  if(!pass||pass.length<6){document.getElementById('reg-pass-err').classList.add('show');valid=false;}else document.getElementById('reg-pass-err').classList.remove('show');
  if(pass!==conf){document.getElementById('reg-confirm-err').classList.add('show');valid=false;}else document.getElementById('reg-confirm-err').classList.remove('show');
  if(!valid) return;

  const users=JSON.parse(localStorage.getItem('sw_users')||'[]');
  if(users.find(u=>u.email===email)){showToast('Email already registered','error');return;}

  const user={firstName:fname,lastName:lname,email,phone,password:btoa(pass),joinDate:new Date().toLocaleDateString('en-IN')};
  users.push(user);
  localStorage.setItem('sw_users',JSON.stringify(users));
  currentUser=user;
  localStorage.setItem('sw_user',JSON.stringify(user));
  updateNavForUser();
  closeAuth();
  showToast(`Account created! Welcome, ${fname}! 🎉`,'');
}

function updateNavForUser(){
  if(currentUser){
    document.getElementById('nav-auth-btns').classList.add('hidden');
    document.getElementById('nav-user-info').classList.remove('hidden');
    document.getElementById('nav-username').textContent = currentUser.firstName;
    document.getElementById('nav-avatar-initial').textContent = (currentUser.firstName[0]||'U').toUpperCase();
  } else {
    document.getElementById('nav-auth-btns').classList.remove('hidden');
    document.getElementById('nav-user-info').classList.add('hidden');
  }
}

function toggleUserMenu(){
  // Simple logout toggle
  if(confirm(`Logged in as ${currentUser?.email}\n\nClick OK to logout`)){
    currentUser=null;
    localStorage.removeItem('sw_user');
    updateNavForUser();
    showToast('Logged out successfully','info');
  }
}

/* ============================================================
   ADMIN PANEL
   ============================================================ */
function showAdminPanel(panel, el){
  document.querySelectorAll('.admin-panel').forEach(p=>p.classList.remove('active'));
  document.getElementById(`admin-${panel}`).classList.add('active');
  document.querySelectorAll('.admin-nav a').forEach(a=>a.classList.remove('active'));
  el.classList.add('active');
}

function renderAdminStats(){
  const bookings=JSON.parse(localStorage.getItem('sw_bookings')||'[]');
  const users=JSON.parse(localStorage.getItem('sw_users')||'[]');
  const revenue=bookings.reduce((a,b)=>a+(b.total||0),0);
  document.getElementById('admin-stats').innerHTML=`
    <div class="stat-card"><div class="stat-num">${allFlights.length}</div><div class="stat-label">Total Flights</div></div>
    <div class="stat-card"><div class="stat-num">${bookings.length}</div><div class="stat-label">Bookings</div></div>
    <div class="stat-card"><div class="stat-num">${users.length}</div><div class="stat-label">Users</div></div>
    <div class="stat-card"><div class="stat-num" style="font-size:1.4rem">₹${revenue.toLocaleString()}</div><div class="stat-label">Revenue</div></div>
  `;
}

function renderRecentBookings(){
  const bookings=JSON.parse(localStorage.getItem('sw_bookings')||'[]');
  const body=document.getElementById('recent-bookings-body');
  if(!body) return;
  if(bookings.length===0){body.innerHTML=`<tr><td colspan="6" style="text-align:center;color:var(--sky-gray);padding:1.5rem">No bookings yet</td></tr>`;return;}
  body.innerHTML=bookings.slice(-5).reverse().map(b=>`
    <tr>
      <td style="font-weight:600;color:var(--sky-bright)">${b.pnr}</td>
      <td>${b.passengers?.[0]?.name||'—'}</td>
      <td>${b.from}→${b.to}</td>
      <td>${b.date}</td>
      <td>₹${(b.total||0).toLocaleString()}</td>
      <td><span class="badge badge-green">${b.status}</span></td>
    </tr>
  `).join('');
}

function renderAdminFlightsTable(){
  const body=document.getElementById('flights-table-body');
  if(!body) return;
  body.innerHTML=allFlights.slice(0,20).map(f=>`
    <tr>
      <td><strong>${f.flightNo}</strong><br><span style="font-size:0.78rem;color:var(--sky-gray)">${f.airline}</span></td>
      <td>${f.from} → ${f.to}</td>
      <td>${f.departTime}</td>
      <td>${f.arriveTime}</td>
      <td>₹${f.price.toLocaleString()}</td>
      <td><span class="badge ${f.seats<10?'badge-red':'badge-green'}">${f.seats}</span></td>
      <td>
        <button class="btn btn-danger btn-sm" onclick="deleteFlight('${f.id}')">Delete</button>
      </td>
    </tr>
  `).join('');
}

function renderAdminBookingsTable(){
  const bookings=JSON.parse(localStorage.getItem('sw_bookings')||'[]');
  const body=document.getElementById('all-bookings-body');
  if(!body) return;
  if(bookings.length===0){body.innerHTML=`<tr><td colspan="7" style="text-align:center;color:var(--sky-gray);padding:1.5rem">No bookings yet</td></tr>`;return;}
  body.innerHTML=bookings.map(b=>`
    <tr>
      <td style="color:var(--sky-bright);font-weight:600">${b.pnr}</td>
      <td>${b.passengers?.[0]?.name||'—'}</td>
      <td>${b.flightNo}</td>
      <td>${b.from}→${b.to}</td>
      <td>${(b.seats||[]).join(', ')}</td>
      <td>₹${(b.total||0).toLocaleString()}</td>
      <td><span class="badge badge-green">${b.status}</span></td>
    </tr>
  `).join('');
}

function renderAdminUsersTable(){
  const users=JSON.parse(localStorage.getItem('sw_users')||'[]');
  const bookings=JSON.parse(localStorage.getItem('sw_bookings')||'[]');
  const body=document.getElementById('users-table-body');
  if(!body) return;
  if(users.length===0){body.innerHTML=`<tr><td colspan="4" style="text-align:center;color:var(--sky-gray);padding:1.5rem">No users registered yet</td></tr>`;return;}
  body.innerHTML=users.map(u=>{
    const ub=bookings.filter(b=>b.bookedBy===u.email).length;
    return `<tr><td>${u.firstName} ${u.lastName}</td><td>${u.email}</td><td>${u.joinDate}</td><td>${ub}</td></tr>`;
  }).join('');
}

function addFlight(){
  const airline=document.getElementById('af-airline').value.trim();
  const flightNo=document.getElementById('af-flightno').value.trim();
  const from=document.getElementById('af-from').value;
  const to=document.getElementById('af-to').value;
  const depart=document.getElementById('af-depart').value;
  const arrive=document.getElementById('af-arrive').value;
  const duration=document.getElementById('af-duration').value.trim();
  const price=parseInt(document.getElementById('af-price').value)||5000;
  const seats=parseInt(document.getElementById('af-seats').value)||100;
  const stops=document.getElementById('af-stops').value;

  if(!airline||!flightNo||!from||!to||!depart||!arrive){
    showToast('Please fill all required fields','error');return;
  }

  const newFlight={
    id:`FL${Date.now()}`,airline,airlineCode:flightNo.split('-')[0]||'FL',
    airlineColor:'#2e3192',airlineText:'#fff',
    flightNo,from,to,departTime:depart,arriveTime:arrive,
    duration:duration||'2h',durationMins:120,
    price,businessPrice:Math.floor(price*2.8),firstPrice:Math.floor(price*4.5),
    seats,stops,
  };
  allFlights.push(newFlight);
  localStorage.setItem('sw_flights',JSON.stringify(allFlights));
  renderAdminFlightsTable();
  renderAdminStats();
  showToast(`Flight ${flightNo} added successfully!`,'');
  ['af-airline','af-flightno','af-depart','af-arrive','af-duration','af-price','af-seats'].forEach(id=>{document.getElementById(id).value='';});
}

function deleteFlight(id){
  if(!confirm('Delete this flight?')) return;
  allFlights=allFlights.filter(f=>f.id!==id);
  localStorage.setItem('sw_flights',JSON.stringify(allFlights));
  renderAdminFlightsTable();
  renderAdminStats();
  showToast('Flight deleted','info');
}

/* ============================================================
   CONTACT FORM
   ============================================================ */
function sendContactForm(){
  const fname=document.getElementById('c-fname').value.trim();
  const email=document.getElementById('c-email').value.trim();
  const msg=document.getElementById('c-message').value.trim();
  if(!fname||!email||!msg){showToast('Please fill all required fields','error');return;}
  showToast(`Message sent! We'll get back to you at ${email} within 2 hours.`,'');
  ['c-fname','c-lname','c-email','c-message'].forEach(id=>{document.getElementById(id).value='';});
}

/* ============================================================
   TOAST NOTIFICATIONS
   ============================================================ */
function showToast(msg, type=''){
  const icons={error:'❌','':'✅',info:'ℹ️',success:'✅'};
  const container=document.getElementById('toast-container');
  const toast=document.createElement('div');
  toast.className=`toast ${type}`;
  toast.innerHTML=`<span class="toast-icon">${icons[type]||'✅'}</span><span class="toast-msg">${msg}</span>`;
  container.appendChild(toast);
  requestAnimationFrame(()=>requestAnimationFrame(()=>toast.classList.add('show')));
  setTimeout(()=>{toast.classList.remove('show');setTimeout(()=>toast.remove(),400)},4000);
}

/* ============================================================
   BOOTSTRAP
   ============================================================ */
init();