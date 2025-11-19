// script.js — Upgraded interaction for Stellar Library (no login)
// - 25 seeded books
// - LocalStorage persistence
// - Smooth sidebar <-> grid sync, search, filter, borrow/return
// - Responsive friendly

const LS_KEYS = { BOOKS: 'stellar_books_v2', STUDENTS: 'stellar_students_v2' };

// DOM refs
const bookList = document.getElementById('bookList');
const booksGrid = document.getElementById('booksGrid');
const searchInputSidebar = document.getElementById('searchInputSidebar');
const categoryFilter = document.getElementById('categoryFilter');
const addBookForm = document.getElementById('addBookForm');
const bookTitle = document.getElementById('bookTitle');
const bookAuthor = document.getElementById('bookAuthor');
const bookYear = document.getElementById('bookYear');
const bookCategory = document.getElementById('bookCategory');
const statTotal = document.getElementById('statTotal');
const statBorrowed = document.getElementById('statBorrowed');
const statAvailable = document.getElementById('statAvailable');
const statStudents = document.getElementById('statStudents');
const addStudentForm = document.getElementById('addStudentForm');
const studentName = document.getElementById('studentName');
const studentId = document.getElementById('studentId');
const studentsContainer = document.getElementById('studentsContainer');
const borrowBookSelect = document.getElementById('borrowBookSelect');
const borrowStudentSelect = document.getElementById('borrowStudentSelect');
const borrowBtn = document.getElementById('borrowBtn');
const returnBtn = document.getElementById('returnBtn');
const refreshBtn = document.getElementById('refreshBtn');

// utility
const uid = ()=> Date.now().toString(36) + Math.random().toString(36).slice(2,8);
const save = (k,v)=> localStorage.setItem(k, JSON.stringify(v));
const load = (k, fallback)=> JSON.parse(localStorage.getItem(k) || JSON.stringify(fallback));

// seed 25 books if none
function seedBooks(){
  const existing = localStorage.getItem(LS_KEYS.BOOKS);
  if(existing) return;
  const seed = [
    {id:uid(), title:'1984', author:'George Orwell', year:'1949', category:'Novel', borrowed:false},
    {id:uid(), title:'To Kill a Mockingbird', author:'Harper Lee', year:'1960', category:'Novel', borrowed:false},
    {id:uid(), title:'A Brief History of Time', author:'Stephen Hawking', year:'1988', category:'Science', borrowed:false},
    {id:uid(), title:'Clean Code', author:'Robert C. Martin', year:'2008', category:'Technology', borrowed:false},
    {id:uid(), title:'The Pragmatic Programmer', author:'Andrew Hunt', year:'1999', category:'Technology', borrowed:false},
    {id:uid(), title:'The Alchemist', author:'Paulo Coelho', year:'1988', category:'Novel', borrowed:false},
    {id:uid(), title:'Sapiens', author:'Yuval Noah Harari', year:'2011', category:'History', borrowed:false},
    {id:uid(), title:'The Selfish Gene', author:'Richard Dawkins', year:'1976', category:'Science', borrowed:false},
    {id:uid(), title:'Introduction to Algorithms', author:'Cormen et al.', year:'1990', category:'Math', borrowed:false},
    {id:uid(), title:'The Design of Everyday Things', author:'Don Norman', year:'1988', category:'Design', borrowed:false},
    {id:uid(), title:'Crime and Punishment', author:'Fyodor Dostoevsky', year:'1866', category:'Novel', borrowed:false},
    {id:uid(), title:'Meditations', author:'Marcus Aurelius', year:'2nd century', category:'Philosophy', borrowed:false},
    {id:uid(), title:'The Art of Computer Programming', author:'Donald Knuth', year:'1968', category:'Technology', borrowed:false},
    {id:uid(), title:'Lean Startup', author:'Eric Ries', year:'2011', category:'Business', borrowed:false},
    {id:uid(), title:'Thinking, Fast and Slow', author:'Daniel Kahneman', year:'2011', category:'Psychology', borrowed:false},
    {id:uid(), title:'The Odyssey', author:'Homer', year:'~8th c. BC', category:'Novel', borrowed:false},
    {id:uid(), title:'The Republic', author:'Plato', year:'~375 BC', category:'Philosophy', borrowed:false},
    {id:uid(), title:'Principia', author:'Isaac Newton', year:'1687', category:'Science', borrowed:false},
    {id:uid(), title:'The Signal and the Noise', author:'Nate Silver', year:'2012', category:'Science', borrowed:false},
    {id:uid(), title:'Godel, Escher, Bach', author:'Douglas Hofstadter', year:'1979', category:'Philosophy', borrowed:false},
    {id:uid(), title:'Algorithms to Live By', author:'Brian Christian', year:'2016', category:'Technology', borrowed:false},
    {id:uid(), title:'The Elements of Statistical Learning', author:'Hastie et al.', year:'2001', category:'Math', borrowed:false},
    {id:uid(), title:'Man\'s Search for Meaning', author:'Viktor Frankl', year:'1946', category:'Philosophy', borrowed:false},
    {id:uid(), title:'Deep Work', author:'Cal Newport', year:'2016', category:'Business', borrowed:false},
    {id:uid(), title:'The Psychology of Money', author:'Morgan Housel', year:'2020', category:'Business', borrowed:false}
  ];
  save(LS_KEYS.BOOKS, seed);
}

seedBooks();

// app state
let BOOKS = load(LS_KEYS.BOOKS, []);
let STUDENTS = load(LS_KEYS.STUDENTS, []);

// rendering
function populateCategoryFilter(){
  const cats = Array.from(new Set(BOOKS.map(b=>b.category||'General'))).sort();
  categoryFilter.innerHTML = '<option value="">All</option>' + cats.map(c=> `<option value="${c}">${c}</option>`).join('');
}

function renderSidebar(filterText=''){
  const q = (filterText||'').toLowerCase();
  bookList.innerHTML = '';
  BOOKS.forEach(b=>{
    if(q && !((b.title||'').toLowerCase().includes(q) || (b.author||'').toLowerCase().includes(q))) return;
    const item = document.createElement('button');
    item.className = 'book-item fade-in';
    item.setAttribute('role','listitem');
    item.innerHTML = `
      <div class="book-thumb">${(b.title||'')[0]||'B'}</div>
      <div class="book-meta">
        <div class="book-title">${escapeHtml(b.title)}</div>
        <div class="book-author">${escapeHtml(b.author)} • ${b.year||'—'}</div>
      </div>
      <div class="book-tag ${b.borrowed? 'book-status borrowed':'book-status available'}">${b.borrowed? 'Borrowed':'Available'}</div>
    `;
    item.onclick = ()=> highlightBook(b.id);
    bookList.appendChild(item);
  });
}

function renderGrid(){
  booksGrid.innerHTML = '';
  const q = (searchInputSidebar.value||'').toLowerCase();
  const selCat = categoryFilter.value;
  BOOKS.forEach(b=>{
    if(selCat && b.category !== selCat) return;
    if(q && !((b.title||'').toLowerCase().includes(q) || (b.author||'').toLowerCase().includes(q))) return;
    const card = document.createElement('div');
    card.className = 'book-card fade-in';
    card.dataset.id = b.id;
    card.innerHTML = `
      <div class="card-title">${escapeHtml(b.title)}</div>
      <div class="card-sub">${escapeHtml(b.author)} • ${b.year||'—'} • ${escapeHtml(b.category||'—')}</div>
      <div class="card-row">
        <div class="hint">${b.borrowed? 'Borrowed by '+escapeHtml(b.borrower||'N/A') : 'Available'}</div>
        <div class="card-actions">
          <button class="small-btn ${b.borrowed? 'ghost':'primary'}" data-action="borrow" data-id="${b.id}" ${b.borrowed? 'disabled':''}>Borrow</button>
          <button class="small-btn ghost" data-action="edit" data-id="${b.id}">Edit</button>
          <button class="small-btn warn" data-action="del" data-id="${b.id}">Delete</button>
        </div>
      </div>
    `;
    booksGrid.appendChild(card);
  });
  attachGridEvents();
}

function attachGridEvents(){
  booksGrid.querySelectorAll('[data-action]').forEach(btn=>{
    btn.onclick = (e)=>{
      const act = btn.dataset.action; const id = btn.dataset.id;
      if(act === 'borrow') quickBorrow(id);
      if(act === 'edit') editBookPrompt(id);
      if(act === 'del') { if(confirm('Delete this book?')) deleteBook(id); }
    };
  });
}

function refreshAll(){
  BOOKS = load(LS_KEYS.BOOKS, []);
  STUDENTS = load(LS_KEYS.STUDENTS, []);
  populateCategoryFilter();
  renderSidebar(searchInputSidebar.value);
  renderGrid();
  renderStudents();
  populateBorrowSelectors();
  updateStats();
}

// helpers
function escapeHtml(s=''){ return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); }

function highlightBook(id){
  // flash the card in grid
  const prev = booksGrid.querySelector('.book-card.highlight'); if(prev) prev.classList.remove('highlight');
  const card = booksGrid.querySelector(`.book-card[data-id='${id}']`);
  if(card){
    card.classList.add('highlight');
    card.scrollIntoView({behavior:'smooth', block:'center'});
    setTimeout(()=> card.classList.remove('highlight'), 1600);
  }
}

// CRUD
addBookForm.addEventListener('submit', e=>{
  e.preventDefault();
  const t = bookTitle.value.trim(); const a = bookAuthor.value.trim(); const y = bookYear.value.trim(); const c = bookCategory.value;
  if(!t || !a) return alert('Title & author required');
  BOOKS.unshift({id:uid(), title:t, author:a, year:y, category:c, borrowed:false});
  save(LS_KEYS.BOOKS, BOOKS);
  bookTitle.value = bookAuthor.value = bookYear.value = '';
  renderSidebar(); renderGrid(); populateBorrowSelectors(); updateStats();
});

function deleteBook(id){ BOOKS = BOOKS.filter(b=>b.id !== id); save(LS_KEYS.BOOKS, BOOKS); refreshAll(); }

function editBookPrompt(id){ const b = BOOKS.find(x=>x.id===id); if(!b) return; const t=prompt('Title', b.title); if(!t) return; const a=prompt('Author', b.author) || b.author; const y=prompt('Year', b.year) || b.year; const c=prompt('Category', b.category) || b.category; b.title=t; b.author=a; b.year=y; b.category=c; save(LS_KEYS.BOOKS, BOOKS); refreshAll(); }

// students
addStudentForm.addEventListener('submit', e=>{
  e.preventDefault();
  const n = studentName.value.trim(); const sid = studentId.value.trim();
  if(!n || !sid) return alert('Name & student id required');
  if(STUDENTS.find(s=>s.sid === sid)) return alert('Student id exists');
  STUDENTS.unshift({id:uid(), name:n, sid:sid}); save(LS_KEYS.STUDENTS, STUDENTS); studentName.value = studentId.value = ''; renderStudents(); populateBorrowSelectors(); updateStats();
});

function renderStudents(){
  studentsContainer.innerHTML = '';
  STUDENTS.forEach(s=>{
    const el = document.createElement('div'); el.className = 'student-item fade-in';
    el.innerHTML = `<div><strong>${escapeHtml(s.name)}</strong><div class="book-meta">ID: ${escapeHtml(s.sid)}</div></div><div><button class="small-btn ghost" data-id="${s.id}">Remove</button></div>`;
    el.querySelector('button').onclick = ()=>{ if(confirm('Remove student?')){ STUDENTS = STUDENTS.filter(x=>x.id!==s.id); save(LS_KEYS.STUDENTS, STUDENTS); renderStudents(); populateBorrowSelectors(); updateStats(); } };
    studentsContainer.appendChild(el);
  });
}

// borrow/return
function populateBorrowSelectors(){
  borrowBookSelect.innerHTML = '';
  BOOKS.filter(b=>!b.borrowed).forEach(b=>{ const o=document.createElement('option'); o.value=b.id; o.textContent = `${b.title} — ${b.author}`; borrowBookSelect.appendChild(o); });
  if(!borrowBookSelect.children.length){ const o=document.createElement('option'); o.textContent='No available books'; o.disabled=true; borrowBookSelect.appendChild(o); }

  borrowStudentSelect.innerHTML = '';
  STUDENTS.forEach(s=>{ const o=document.createElement('option'); o.value=s.id; o.textContent = `${s.name} (${s.sid})`; borrowStudentSelect.appendChild(o); });
  if(!borrowStudentSelect.children.length){ const o=document.createElement('option'); o.textContent='No students'; o.disabled=true; borrowStudentSelect.appendChild(o); }
}

borrowBtn.addEventListener('click', ()=>{
  const bid = borrowBookSelect.value; const sid = borrowStudentSelect.value; if(!bid || !sid) return alert('Select book and student'); const b = BOOKS.find(x=>x.id===bid); const s = STUDENTS.find(x=>x.id===sid); if(!b||!s) return alert('Invalid selection'); b.borrowed=true; b.borrower = s.name; b.borrowerSid = s.sid; b.due = new Date(Date.now()+7*24*60*60*1000).toISOString(); save(LS_KEYS.BOOKS, BOOKS); refreshAll(); alert(`${b.title} borrowed by ${s.name}. Due: ${new Date(b.due).toLocaleDateString()}`);
});

returnBtn.addEventListener('click', ()=>{
  const id = prompt('Enter book id to return (or click the book card Borrowed to quick return):'); if(!id) return; const b = BOOKS.find(x=>x.id===id); if(!b) return alert('Not found'); if(!b.borrowed) return alert('Not borrowed'); b.borrowed=false; delete b.borrower; delete b.due; save(LS_KEYS.BOOKS, BOOKS); refreshAll(); alert('Returned');
});

function quickBorrow(bookId){
  if(!STUDENTS.length) return alert('Add student first');
  const first = STUDENTS[0]; const b = BOOKS.find(x=>x.id===bookId); if(!b) return; if(b.borrowed) return alert('Already borrowed'); b.borrowed=true; b.borrower = first.name; b.borrowerSid = first.sid; b.due = new Date(Date.now()+7*24*60*60*1000).toISOString(); save(LS_KEYS.BOOKS, BOOKS); refreshAll(); alert(`${b.title} borrowed by ${first.name}`);
}

// misc
function updateStats(){ const total = BOOKS.length; const borrowed = BOOKS.filter(b=>b.borrowed).length; statTotal.textContent = total; statBorrowed.textContent = borrowed; statAvailable.textContent = total - borrowed; statStudents.textContent = STUDENTS.length; }

function deleteAll(){ if(confirm('Clear all books?')){ BOOKS = []; save(LS_KEYS.BOOKS, BOOKS); refreshAll(); } }

function toggleDarkMode(){ document.body.classList.toggle('dark'); }

function escapeHtml(s=''){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"})[c]); }

// search & filter
searchInputSidebar.addEventListener('input', ()=>{ renderSidebar(searchInputSidebar.value); renderGrid(); });
categoryFilter.addEventListener('change', ()=>{ renderGrid(); renderSidebar(searchInputSidebar.value); });
refreshBtn.addEventListener('click', ()=> refreshAll());

// initial load
refreshAll();

// small UX: clicking a borrowed-card will prompt to return
booksGrid.addEventListener('click', (e)=>{
  const btn = e.target.closest('[data-action]'); if(!btn) return; // handled in attachGridEvents
});

// expose some functions to console for debugging
window._LIB = { refreshAll, BOOKS, STUDENTS, save, load };
