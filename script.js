// Employee Payroll Management System - script.js
// Handles CRUD, calculations, localStorage, search, filtering, sorting, and payslip

// --- Helpers and state ---
const STORAGE_KEY = 'employees_v1'
let employees = []

// DOM elements
const form = document.getElementById('employeeForm')
const empId = document.getElementById('empId')
const empName = document.getElementById('empName')
const empDept = document.getElementById('empDept')
const empDesg = document.getElementById('empDesg')
const basicSalary = document.getElementById('basicSalary')
const hra = document.getElementById('hra')
const da = document.getElementById('da')
const pf = document.getElementById('pf')
const tax = document.getElementById('tax')
const editIndex = document.getElementById('editIndex')
const employeeTableBody = document.querySelector('#employeeTable tbody')
const searchInput = document.getElementById('searchInput')
const filterDept = document.getElementById('filterDept')
const sortBy = document.getElementById('sortBy')
const totalEmployees = document.getElementById('totalEmployees')
const totalExpense = document.getElementById('totalExpense')

const payslipModal = document.getElementById('payslipModal')
const payslipContent = document.getElementById('payslipContent')
const closePayslip = document.getElementById('closePayslip')
const printPayslip = document.getElementById('printPayslip')

const themeToggle = document.getElementById('themeToggle')

// --- Persistence ---
function loadEmployees(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY)
    employees = raw ? JSON.parse(raw) : []
  }catch(e){ employees = [] }
}

function saveEmployees(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(employees))
}

// --- Notifications ---
function showToast(message, type='success'){
  const el = document.createElement('div')
  el.className = `toast ${type}`
  el.textContent = message
  document.body.appendChild(el)
  setTimeout(()=> el.classList.add('visible'), 20)
  setTimeout(()=> el.remove(), 3000)
}

// --- Calculations ---
function calcGross(basic, hraVal, daVal){
  return Number(basic) + Number(hraVal) + Number(daVal)
}

function calcNet(gross, pfVal, taxVal){
  return Number(gross) - Number(pfVal) - Number(taxVal)
}

// --- UI Rendering ---
function populateDeptFilter(){
  const depts = Array.from(new Set(employees.map(e=>e.department))).filter(Boolean)
  filterDept.innerHTML = '<option value="">All Departments</option>' + depts.map(d=>`<option value="${d}">${d}</option>`).join('')
}

function renderTable(){
  const q = searchInput.value.trim().toLowerCase()
  const dept = filterDept.value
  const sort = sortBy.value

  let list = employees.slice()

  if(q){
    list = list.filter(e=> e.id.toLowerCase().includes(q) || e.name.toLowerCase().includes(q))
  }
  if(dept){ list = list.filter(e=> e.department === dept) }

  if(sort){
    if(sort==='name_asc') list.sort((a,b)=>a.name.localeCompare(b.name))
    if(sort==='name_desc') list.sort((a,b)=>b.name.localeCompare(a.name))
    if(sort==='salary_asc') list.sort((a,b)=>a.net - b.net)
    if(sort==='salary_desc') list.sort((a,b)=>b.net - a.net)
  }

  employeeTableBody.innerHTML = ''
  let expense = 0

  list.forEach((e, idx)=>{
    const tr = document.createElement('tr')
    tr.innerHTML = `
      <td>${e.id}</td>
      <td>${e.name}</td>
      <td>${e.department}</td>
      <td>${e.designation}</td>
      <td>${formatCurrency(e.gross)}</td>
      <td>${formatCurrency(e.net)}</td>
      <td class="actions">
        <button class="btn" data-action="view" data-index="${idx}">Payslip</button>
        <button class="btn" data-action="edit" data-index="${idx}">Edit</button>
        <button class="btn" data-action="delete" data-index="${idx}">Delete</button>
      </td>
    `
    employeeTableBody.appendChild(tr)
    expense += Number(e.net)
  })

  totalEmployees.textContent = employees.length
  totalExpense.textContent = formatCurrency(expense)
  populateDeptFilter()
}

function formatCurrency(n){
  return Number(n).toLocaleString(undefined, {style:'currency',currency:'USD',maximumFractionDigits:2})
}

// --- CRUD operations ---
function addEmployee(data){
  // prevent duplicate ID
  if(employees.some(e=> e.id === data.id)){
    showToast('Employee ID already exists', 'error')
    return false
  }
  employees.push(data)
  saveEmployees()
  renderTable()
  showToast('Employee added')
  return true
}

function updateEmployee(index, data){
  // check for duplicate ID if changed
  const other = employees.find((e,i)=> e.id===data.id && i!=index)
  if(other){ showToast('Another employee with same ID exists', 'error'); return false }
  employees[index] = data
  saveEmployees()
  renderTable()
  showToast('Employee updated')
  return true
}

function removeEmployee(index){
  if(!confirm('Delete this employee?')) return
  employees.splice(index,1)
  saveEmployees()
  renderTable()
  showToast('Employee deleted')
}

// --- Form handling & validation ---
form.addEventListener('submit', (ev)=>{
  ev.preventDefault()
  const data = collectForm()
  if(!data) return

  const idx = editIndex.value
  if(idx){
    const ok = updateEmployee(Number(idx), data)
    if(ok){ form.reset(); editIndex.value=''; document.getElementById('saveBtn').textContent='Add Employee' }
  } else {
    const ok = addEmployee(data)
    if(ok) form.reset()
  }
})

function collectForm(){
  const id = empId.value.trim()
  const name = empName.value.trim()
  const department = empDept.value.trim()
  const designation = empDesg.value.trim()
  const basic = Number(basicSalary.value)
  const hraVal = Number(hra.value)
  const daVal = Number(da.value)
  const pfVal = Number(pf.value)
  const taxVal = Number(tax.value)

  if(!id || !name || !department || !designation){ showToast('Please fill in all fields','error'); return null }
  if(Number.isNaN(basic) || basic < 0){ showToast('Invalid basic salary','error'); return null }

  const gross = calcGross(basic, hraVal, daVal)
  const net = calcNet(gross, pfVal, taxVal)

  return { id, name, department, designation, basic, hra: hraVal, da: daVal, pf: pfVal, tax: taxVal, gross, net }
}

// Reset form button
document.getElementById('resetBtn').addEventListener('click', ()=>{
  editIndex.value = ''
  document.getElementById('saveBtn').textContent = 'Add Employee'
})

// Table actions (delegated)
employeeTableBody.addEventListener('click', (ev)=>{
  const btn = ev.target.closest('button')
  if(!btn) return
  const action = btn.dataset.action
  const idx = Number(btn.dataset.index)
  if(action==='edit'){
    loadIntoForm(idx)
  } else if(action==='delete'){
    removeEmployee(idx)
  } else if(action==='view'){
    openPayslip(idx)
  }
})

function loadIntoForm(index){
  const e = employees[index]
  if(!e) return
  empId.value = e.id
  empName.value = e.name
  empDept.value = e.department
  empDesg.value = e.designation
  basicSalary.value = e.basic
  hra.value = e.hra
  da.value = e.da
  pf.value = e.pf
  tax.value = e.tax
  editIndex.value = index
  document.getElementById('saveBtn').textContent = 'Update Employee'
  window.scrollTo({top:0,behavior:'smooth'})
}

// --- Search / filter / sort listeners ---
searchInput.addEventListener('input', renderTable)
filterDept.addEventListener('change', renderTable)
sortBy.addEventListener('change', renderTable)

// --- Payslip modal ---
function openPayslip(index){
  const e = employees[index]
  if(!e) return
  payslipContent.innerHTML = generatePayslipHTML(e)
  payslipModal.style.display = 'flex'
}

closePayslip.addEventListener('click', ()=> payslipModal.style.display='none')
window.addEventListener('click', (ev)=>{ if(ev.target===payslipModal) payslipModal.style.display='none' })

printPayslip.addEventListener('click', ()=>{
  // open new window and print only payslip content (simple PDF alternative)
  const win = window.open('', '_blank')
  win.document.write(`<!doctype html><html><head><title>Payslip</title><style>body{font-family:Arial;padding:20px} .payslip{max-width:700px;margin:0 auto}</style></head><body>${payslipContent.innerHTML}</body></html>`)
  win.document.close()
  win.focus()
  win.print()
  // win.close()
})

function generatePayslipHTML(e){
  return `
    <div class="payslip">
      <h2 style="text-align:center">Payslip</h2>
      <table style="width:100%;border-collapse:collapse">
        <tr><td><strong>ID:</strong> ${e.id}</td><td><strong>Name:</strong> ${e.name}</td></tr>
        <tr><td><strong>Department:</strong> ${e.department}</td><td><strong>Designation:</strong> ${e.designation}</td></tr>
      </table>
      <hr />
      <table style="width:100%;border-collapse:collapse">
        <tr><td>Basic Salary</td><td style="text-align:right">${formatCurrency(e.basic)}</td></tr>
        <tr><td>HRA</td><td style="text-align:right">${formatCurrency(e.hra)}</td></tr>
        <tr><td>DA</td><td style="text-align:right">${formatCurrency(e.da)}</td></tr>
        <tr><td><strong>Gross Salary</strong></td><td style="text-align:right"><strong>${formatCurrency(e.gross)}</strong></td></tr>
        <tr><td>PF</td><td style="text-align:right">${formatCurrency(e.pf)}</td></tr>
        <tr><td>Tax</td><td style="text-align:right">${formatCurrency(e.tax)}</td></tr>
        <tr><td><strong>Net Salary</strong></td><td style="text-align:right"><strong>${formatCurrency(e.net)}</strong></td></tr>
      </table>
      <p style="margin-top:14px;font-size:12px;color:#666">Generated: ${new Date().toLocaleString()}</p>
    </div>
  `
}

// --- Theme toggle ---
function loadTheme(){
  const dark = localStorage.getItem('theme') === 'dark'
  if(dark) document.body.classList.add('dark'), themeToggle.textContent='Light Mode'
}
themeToggle.addEventListener('click', ()=>{
  document.body.classList.toggle('dark')
  const dark = document.body.classList.contains('dark')
  themeToggle.textContent = dark ? 'Light Mode' : 'Dark Mode'
  localStorage.setItem('theme', dark ? 'dark' : 'light')
})

// --- Init ---
function init(){
  loadEmployees()
  loadTheme()
  renderTable()
}

init()
