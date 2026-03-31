// ============================================================
// SCHOLARMATCH AI - MAIN APPLICATION LOGIC
// ============================================================

const API = 'http://localhost:3001/api';
let authToken = localStorage.getItem('sm_token') || null;
let currentUser = JSON.parse(localStorage.getItem('sm_user') || 'null');
let scholarshipResults = [];
let allScholarships = [];
let currentFilter = 'all';
let userDocuments = [];

// ==================== UTILS ====================

function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  setTimeout(() => t.className = 'toast', 2500);
}

function authHeaders() {
  return { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` };
}

async function apiCall(path, method = 'GET', body = null) {
  try {
    const opts = { method, headers: authHeaders() };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(API + path, opts);
    return await res.json();
  } catch (e) {
    console.error('API error:', e);
    return { error: e.message };
  }
}

// ==================== AUTH ====================

function switchAuthTab(tab) {
  document.querySelectorAll('.auth-tab').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.auth-tab').forEach(b => {
    if (b.textContent.toLowerCase().includes(tab)) b.classList.add('active');
  });
  document.getElementById('loginForm').style.display = tab === 'login' ? 'block' : 'none';
  document.getElementById('registerForm').style.display = tab === 'register' ? 'block' : 'none';
}

async function handleLogin() {
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value.trim();
  if (!username || !password) { showToast('Please enter username and password', 'error'); return; }

  const data = await apiCall('/login', 'POST', { username, password });
  if (data.success) {
    authToken = data.token;
    currentUser = { username: data.username, name: data.name, hasProfile: data.hasProfile };
    localStorage.setItem('sm_token', authToken);
    localStorage.setItem('sm_user', JSON.stringify(currentUser));
    initApp();
  } else {
    showToast('Login failed. Try again.', 'error');
  }
}

async function handleRegister() {
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const username = document.getElementById('regUsername').value.trim();
  const password = document.getElementById('regPassword').value.trim();
  if (!username || !password || !name) { showToast('Please fill all fields', 'error'); return; }

  const data = await apiCall('/register', 'POST', { username, password, name, email });
  if (data.success) {
    authToken = data.token;
    currentUser = { username: data.username, name: data.name, hasProfile: false };
    localStorage.setItem('sm_token', authToken);
    localStorage.setItem('sm_user', JSON.stringify(currentUser));
    initApp();
  } else {
    showToast('Registration failed. Try again.', 'error');
  }
}

function handleLogout() {
  authToken = null; currentUser = null;
  localStorage.removeItem('sm_token');
  localStorage.removeItem('sm_user');
  scholarshipResults = [];
  document.getElementById('authOverlay').style.display = 'flex';
  document.getElementById('mainApp').style.display = 'none';
  showToast('Logged out successfully');
}

// ==================== APP INIT ====================

function initApp() {
  document.getElementById('authOverlay').style.display = 'none';
  document.getElementById('mainApp').style.display = 'block';
  document.getElementById('navUserName').textContent = currentUser?.name || 'User';
  document.getElementById('dashUserName').textContent = currentUser?.name || 'Scholar';
  loadDashboard();
  applyTranslations();
}

async function loadDashboard() {
  // Load profile
  const profileData = await apiCall('/profile');
  if (!profileData.profile) {
    document.getElementById('profileBanner').style.display = 'flex';
  } else {
    document.getElementById('profileBanner').style.display = 'none';
    // Auto-match scholarships if profile exists
    const matchData = await apiCall('/scholarships/match', 'POST', { profile: profileData.profile });
    if (matchData.results) {
      scholarshipResults = matchData.results;
      updateDashboardStats(matchData);
      renderDeadlines(matchData.results);
      renderTopMatches(matchData.results);
    }
  }
  
  // Load doc readiness
  const docData = await apiCall('/documents');
  if (docData.documents) {
    userDocuments = docData.documents;
    updateDocReadiness(docData.completionScore);
  }
  
  // Load applications
  const appData = await apiCall('/applications');
  if (appData.applications) {
    document.getElementById('statApplications').textContent = appData.applications.length;
  }
}

function updateDashboardStats(matchData) {
  document.getElementById('statEligible').textContent = matchData.eligible || 0;
  const urgentCount = matchData.results?.filter(s => s.urgency === 'critical' || s.urgency === 'urgent').length || 0;
  document.getElementById('statDeadlines').textContent = urgentCount;
}

function updateDocReadiness(pct) {
  pct = pct || 0;
  document.getElementById('statDocs').textContent = pct + '%';
  document.getElementById('docRingPct').textContent = pct + '%';
  const offset = 251.2 - (251.2 * pct / 100);
  document.getElementById('docRingProgress').setAttribute('stroke-dashoffset', offset);
  // Update doc page
  document.getElementById('readinessBar').style.width = pct + '%';
  document.getElementById('readinessText').textContent = `${pct}% complete`;
}

function renderDeadlines(results) {
  const urgent = results.filter(s => s.urgency !== 'normal').sort((a, b) => a.daysLeft - b.daysLeft);
  const container = document.getElementById('deadlineList');
  if (!urgent.length) {
    container.innerHTML = '<p class="muted">No urgent deadlines right now 🎉</p>';
    return;
  }
  container.innerHTML = urgent.slice(0, 5).map(s => `
    <div class="deadline-item ${s.urgency}">
      <span class="dl-name">${s.name.substring(0, 35)}...</span>
      <span class="dl-days">${s.daysLeft}d left</span>
    </div>
  `).join('');
}

function renderTopMatches(results) {
  const top = results.slice(0, 4);
  const container = document.getElementById('topMatchesList');
  if (!top.length) {
    container.innerHTML = '<p class="muted">No matches yet</p>';
    return;
  }
  container.innerHTML = top.map(s => {
    const cls = s.matchScore >= 80 ? 'high' : s.matchScore >= 50 ? 'med' : 'low';
    return `
    <div class="top-match-item" onclick="openScholarshipModal('${s.id}')">
      <div class="match-pct ${cls}">${s.matchScore}%</div>
      <div class="match-info">
        <div class="match-name">${s.name.substring(0, 38)}...</div>
        <div class="match-amount">₹${s.amount?.toLocaleString()}/yr</div>
      </div>
    </div>`;
  }).join('');
}

// ==================== PAGE NAV ====================

function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById(`page-${page}`)?.classList.add('active');
  document.querySelector(`[data-page="${page}"]`)?.classList.add('active');

  if (page === 'scholarships') renderScholarships();
  if (page === 'tracker') loadTracker();
  if (page === 'documents') loadDocuments();
  if (page === 'profile') loadProfilePage();
}

// ==================== PROFILE ====================

let currentStep = 1;

function nextStep(step) {
  if (!validateStep(currentStep)) return;
  setStep(step);
}

function prevStep(step) { setStep(step); }

function setStep(step) {
  document.getElementById(`formStep${currentStep}`)?.classList.remove('active');
  document.getElementById(`step${currentStep}Ind`)?.classList.remove('active');
  document.getElementById(`step${currentStep}Ind`)?.classList.add('done');
  currentStep = step;
  document.getElementById(`formStep${step}`)?.classList.add('active');
  document.getElementById(`step${step}Ind`)?.classList.add('active');
  document.getElementById(`step${step}Ind`)?.classList.remove('done');
}

function validateStep(step) {
  if (step === 1) {
    if (!document.getElementById('pName').value.trim()) { showToast('Please enter your name', 'error'); return false; }
    if (!document.getElementById('pGender').value) { showToast('Please select gender', 'error'); return false; }
    if (!document.getElementById('pState').value) { showToast('Please select state', 'error'); return false; }
    const cat = document.querySelector('input[name="category"]:checked');
    if (!cat) { showToast('Please select category', 'error'); return false; }
  }
  if (step === 2) {
    if (!document.getElementById('pLevel').value) { showToast('Please select education level', 'error'); return false; }
    if (!document.getElementById('pMarks').value) { showToast('Please enter your marks', 'error'); return false; }
    if (!document.getElementById('pStream').value) { showToast('Please select stream', 'error'); return false; }
  }
  return true;
}

async function saveProfile() {
  if (!document.getElementById('pIncome').value) { showToast('Please enter family income', 'error'); return; }
  
  const profile = {
    name: document.getElementById('pName').value.trim(),
    email: document.getElementById('pEmail').value.trim(),
    gender: document.getElementById('pGender').value,
    state: document.getElementById('pState').value,
    category: document.querySelector('input[name="category"]:checked')?.value,
    level: document.getElementById('pLevel').value,
    marks: parseFloat(document.getElementById('pMarks').value),
    stream: document.getElementById('pStream').value,
    firstGraduate: document.getElementById('pFirstGrad').checked,
    income: parseInt(document.getElementById('pIncome').value),
  };

  const data = await apiCall('/profile', 'POST', profile);
  if (data.success) {
    showToast('Profile saved successfully! 🎉', 'success');
    currentUser.hasProfile = true;
    localStorage.setItem('sm_user', JSON.stringify(currentUser));
    loadProfilePage();
    loadDashboard();
  } else {
    showToast('Error saving profile', 'error');
  }
}

async function loadProfilePage() {
  const data = await apiCall('/profile');
  if (data.profile) {
    showProfileView(data.profile);
  } else {
    document.getElementById('profileView').style.display = 'none';
    document.getElementById('profileForm').style.display = 'block';
    currentStep = 1;
    setStep(1);
  }
}

function showProfileView(p) {
  document.getElementById('profileView').style.display = 'block';
  document.getElementById('profileForm').style.display = 'none';
  document.getElementById('pvName').textContent = p.name;
  document.getElementById('pvLevel').textContent = p.level;
  
  const grid = document.getElementById('profileDetailsGrid');
  grid.innerHTML = [
    ['Gender', p.gender], ['State', p.state], ['Category', p.category],
    ['Education', p.level], ['Stream', p.stream], ['Marks', p.marks + '%'],
    ['Family Income', '₹' + parseInt(p.income).toLocaleString()],
    ['First Graduate', p.firstGraduate ? '✅ Yes' : 'No'],
    ...(p.email ? [['Email', p.email]] : [])
  ].map(([label, value]) => `
    <div class="profile-detail-item">
      <div class="detail-label">${label}</div>
      <div class="detail-value">${value}</div>
    </div>`
  ).join('');
}

function editProfile() {
  document.getElementById('profileView').style.display = 'none';
  document.getElementById('profileForm').style.display = 'block';
  // Pre-fill the form with existing data
  apiCall('/profile').then(data => {
    if (!data.profile) return;
    const p = data.profile;
    document.getElementById('pName').value = p.name || '';
    document.getElementById('pEmail').value = p.email || '';
    document.getElementById('pGender').value = p.gender || '';
    document.getElementById('pState').value = p.state || '';
    document.getElementById('pLevel').value = p.level || '';
    document.getElementById('pMarks').value = p.marks || '';
    document.getElementById('pStream').value = p.stream || '';
    document.getElementById('pIncome').value = p.income || '';
    document.getElementById('pFirstGrad').checked = p.firstGraduate || false;
    const catInput = document.querySelector(`input[name="category"][value="${p.category}"]`);
    if (catInput) catInput.checked = true;
  });
  currentStep = 1;
  setStep(1);
}

function setIncome(amount) {
  document.getElementById('pIncome').value = amount;
}

// ==================== SCHOLARSHIPS ====================

async function findScholarships() {
  const profileData = await apiCall('/profile');
  if (!profileData.profile) {
    showToast('Please complete your profile first!', 'error');
    showPage('profile');
    return;
  }

  showToast('Finding your best matches... 🔍');
  const data = await apiCall('/scholarships/match', 'POST', { profile: profileData.profile });
  if (data.results) {
    scholarshipResults = data.results;
    allScholarships = data.results;
    updateDashboardStats(data);
    renderDeadlines(data.results);
    renderTopMatches(data.results);
    showPage('scholarships');
    renderScholarships();
    showToast(`Found ${data.eligible} eligible scholarships! 🎓`, 'success');
  }
}

function renderScholarships() {
  const grid = document.getElementById('scholarshipsGrid');
  let data = scholarshipResults.length ? scholarshipResults : allScholarships;
  
  if (!data.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🎓</div>
        <p>Complete your profile and click "Find Scholarships" to see matches</p>
        <button class="btn-primary" onclick="showPage('profile')">Go to Profile</button>
      </div>`;
    return;
  }

  // Apply filter
  let filtered = [...data];
  if (currentFilter === 'eligible') filtered = filtered.filter(s => s.eligible);
  if (currentFilter === 'urgent') filtered = filtered.filter(s => s.urgency !== 'normal');
  if (currentFilter === 'high-match') filtered = filtered.filter(s => s.matchScore >= 70);

  // Apply search
  const searchTerm = document.getElementById('scholarshipSearch')?.value?.toLowerCase() || '';
  if (searchTerm) {
    filtered = filtered.filter(s => 
      s.name.toLowerCase().includes(searchTerm) ||
      s.provider.toLowerCase().includes(searchTerm) ||
      s.description.toLowerCase().includes(searchTerm)
    );
  }

  if (!filtered.length) {
    grid.innerHTML = '<div class="empty-state"><p>No scholarships match your current filter.</p></div>';
    return;
  }

  grid.innerHTML = filtered.map(s => renderScholarshipCard(s)).join('');
}

function renderScholarshipCard(s) {
  const matchClass = s.matchScore >= 80 ? 'high' : s.matchScore >= 50 ? 'med' : 'low';
  const dlClass = s.urgency === 'critical' ? 'critical-dl' : s.urgency === 'urgent' ? 'deadline' : '';
  const dlText = s.urgency === 'critical' ? `🔴 ${s.daysLeft}d left!` : s.urgency === 'urgent' ? `⚠️ ${s.daysLeft}d left` : `📅 ${new Date(s.deadline).toLocaleDateString('en-IN')}`;
  
  return `
    <div class="scholarship-card ${s.eligible ? 'high-match' : ''} ${s.urgency !== 'normal' ? 'urgent' : ''}">
      ${s.eligible ? '<span class="eligible-tag">✅ Eligible</span>' : ''}
      <div class="card-top">
        <span class="card-verified">${s.verified ? '✅ Verified' : '⚠️ Unverified'}</span>
        <span class="card-match-badge ${matchClass}">${s.matchScore}% match</span>
      </div>
      <div class="card-name">${s.name}</div>
      <div class="card-provider">${s.provider}</div>
      <div class="card-amount">₹${s.amount.toLocaleString()} <span>/year</span></div>
      <div class="card-meta">
        <span class="meta-chip ${dlClass}">${dlText}</span>
        <span class="meta-chip">📚 ${s.eligibility.levels.join(', ')}</span>
      </div>
      ${s.gaps?.length > 0 && !s.eligible ? `
        <div class="gap-bridge">
          <p>💡 Gap: ${s.gaps[0]}</p>
        </div>` : ''}
      <div class="card-actions">
        ${s.eligible 
          ? `<button class="btn-apply" onclick="applyNow('${s.id}', '${s.officialUrl}')">🚀 Apply Now</button>`
          : `<button class="btn-apply ineligible" title="${s.gaps?.[0] || 'Not eligible'}">Not Eligible</button>`
        }
        <button class="btn-details" onclick="openScholarshipModal('${s.id}')">Details</button>
        <button class="btn-track" onclick="trackApplication('${s.id}')">+ Track</button>
      </div>
    </div>`;
}

function filterScholarships(filter) {
  currentFilter = filter;
  document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
  event.target.classList.add('active');
  renderScholarships();
}

function searchScholarships() {
  renderScholarships();
}

function openScholarshipModal(id) {
  const s = scholarshipResults.find(r => r.id === id) || allScholarships.find(r => r.id === id);
  if (!s) return;
  
  document.getElementById('modalContent').innerHTML = `
    <div class="modal-title">${s.name}</div>
    <div class="modal-provider">by ${s.provider}</div>
    <div class="modal-amount">₹${s.amount.toLocaleString()}<span style="font-size:14px;color:#64748b;">/year</span></div>
    
    <div class="modal-section">
      <h4>About</h4>
      <p>${s.description}</p>
    </div>
    
    <div class="modal-section">
      <h4>Eligibility</h4>
      <p>
        📚 Level: ${s.eligibility.levels.join(', ')}<br/>
        📊 Min Marks: ${s.eligibility.minMarks}%<br/>
        💰 Max Income: ₹${s.eligibility.maxIncome.toLocaleString()}<br/>
        👥 Categories: ${s.eligibility.categories.join(', ')}<br/>
        ${s.eligibility.streams ? `📖 Streams: ${s.eligibility.streams.join(', ')}<br/>` : ''}
        ${s.eligibility.gender ? `⚡ Gender: ${s.eligibility.gender.join(', ')}<br/>` : ''}
        ${s.eligibility.firstGraduate ? `🎓 First Graduate: Required<br/>` : ''}
      </p>
    </div>
    
    <div class="modal-section">
      <h4>Benefits</h4>
      <p>${s.benefits}</p>
    </div>
    
    <div class="modal-section">
      <h4>Key Dates</h4>
      <p>
        📅 Start: ${new Date(s.startDate).toLocaleDateString('en-IN')}<br/>
        ⏰ Deadline: ${new Date(s.deadline).toLocaleDateString('en-IN')} (${s.daysLeft} days left)
      </p>
    </div>
    
    <div class="modal-section">
      <h4>Required Documents</h4>
      <div class="doc-tags">
        ${s.documents.map(d => `<span class="doc-tag">📄 ${d}</span>`).join('')}
      </div>
    </div>
    
    ${s.gaps?.length > 0 ? `
    <div class="modal-section">
      <h4 style="color:var(--orange)">Why Not 100% Match?</h4>
      <ul style="padding-left:16px;font-size:14px;color:var(--orange)">
        ${s.gaps.map(g => `<li>${g}</li>`).join('')}
      </ul>
      ${s.suggestions?.length ? `
      <h4 style="color:var(--teal);margin-top:12px">How to Improve Eligibility</h4>
      <ul style="padding-left:16px;font-size:14px;color:var(--teal)">
        ${s.suggestions.map(g => `<li>${g}</li>`).join('')}
      </ul>` : ''}
    </div>` : ''}
    
    <div class="modal-actions">
      ${s.eligible 
        ? `<button class="btn-primary" onclick="applyNow('${s.id}', '${s.officialUrl}')">🚀 Apply on Official Site</button>`
        : '<button class="btn-outline" style="cursor:not-allowed;opacity:0.6">Not Eligible</button>'
      }
      <button class="btn-track" onclick="trackApplication('${s.id}'); closeScholarshipModal()">+ Add to Tracker</button>
    </div>
  `;
  document.getElementById('scholarshipModal').style.display = 'flex';
}

function closeScholarshipModal() {
  document.getElementById('scholarshipModal').style.display = 'none';
}

function closeModal(e) {
  if (e.target === document.getElementById('scholarshipModal')) closeScholarshipModal();
}

function applyNow(id, url) {
  trackApplication(id);
  window.open(url, '_blank', 'noopener,noreferrer');
  showToast('Redirecting to official application page... 🚀', 'success');
}

// ==================== APPLICATION TRACKER ====================

async function trackApplication(scholarshipId) {
  const data = await apiCall('/applications', 'POST', { scholarshipId });
  if (data.success) {
    if (data.message === 'Already tracking') {
      showToast('Already tracking this application');
    } else {
      showToast('Application added to tracker! 📊', 'success');
    }
    loadDashboard();
  }
}

async function loadTracker() {
  const data = await apiCall('/applications');
  const container = document.getElementById('trackerContent');
  
  if (!data.applications?.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📊</div>
        <p>No applications yet. Apply to scholarships to track them here!</p>
        <button class="btn-primary" onclick="showPage('scholarships')">Browse Scholarships</button>
      </div>`;
    return;
  }

  const statuses = ['Applied', 'Under Review', 'Approved', 'Rejected', 'Disbursed'];

  container.innerHTML = data.applications.map(app => `
    <div class="tracker-card">
      <div class="tracker-header">
        <div>
          <div class="tracker-name">${app.scholarshipName}</div>
          <div style="font-size:12px;color:var(--text-muted)">Applied: ${new Date(app.appliedAt).toLocaleDateString('en-IN')}</div>
        </div>
        <span class="status-badge ${app.status}">${app.status}</span>
      </div>
      <div class="tracker-timeline">
        ${statuses.map(s => `
          <div class="timeline-item">
            <div class="timeline-dot ${app.status === s ? 'current' : statuses.indexOf(s) < statuses.indexOf(app.status) ? 'done' : ''}"></div>
            <span style="font-size:11px">${s}</span>
          </div>
        `).join('<span style="color:var(--text-muted)">→</span>')}
      </div>
      ${app.updates?.length > 1 ? `
      <div style="margin-top:10px;font-size:12px;color:var(--text-secondary)">
        📝 Latest: ${app.updates[app.updates.length-1].note || app.updates[app.updates.length-1].status} 
        — ${new Date(app.updates[app.updates.length-1].date).toLocaleDateString('en-IN')}
      </div>` : ''}
      <div class="tracker-update">
        <select id="status_${app.id}">
          ${statuses.map(s => `<option ${app.status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
        <input type="text" placeholder="Add note (optional)" id="note_${app.id}" 
          style="flex:1;padding:7px 12px;border:1.5px solid var(--border);border-radius:8px;font-family:inherit;font-size:13px;outline:none" />
        <button class="btn-sm" onclick="updateStatus('${app.id}')">Update</button>
      </div>
    </div>
  `).join('');
}

async function updateStatus(appId) {
  const status = document.getElementById(`status_${appId}`)?.value;
  const note = document.getElementById(`note_${appId}`)?.value;
  const data = await apiCall(`/applications/${appId}`, 'PATCH', { status, note });
  if (data.success) {
    showToast('Status updated! 📊', 'success');
    loadTracker();
  }
}

// ==================== DOCUMENTS ====================

async function loadDocuments() {
  const data = await apiCall('/documents');
  if (data.documents) {
    userDocuments = data.documents;
    updateDocReadiness(data.completionScore);
    renderDocChecklist(data.requiredDocs, data.documents);
    renderDocList(data.documents);
  }
}

function renderDocChecklist(required, uploaded) {
  const uploadedTypes = uploaded.map(d => d.type);
  const container = document.getElementById('docChecklist');
  container.innerHTML = required.map(doc => {
    const done = uploadedTypes.includes(doc);
    return `
      <div class="checklist-item" style="${done ? 'border-color:var(--green);background:var(--green-light)' : ''}">
        <span class="check-icon">${done ? '✅' : '⬜'}</span>
        <span class="check-name" style="${done ? 'color:var(--green)' : ''}">${doc}</span>
      </div>`;
  }).join('');
}

function renderDocList(docs) {
  const container = document.getElementById('docList');
  if (!docs.length) {
    container.innerHTML = '<p class="muted">No documents uploaded yet</p>';
    return;
  }
  
  const iconMap = {
    'Aadhaar Card': '🪪', 'Income Certificate': '💰', 'Marksheet': '📊',
    'Bank Passbook': '🏦', 'Category Certificate': '📋', 'Admission Letter': '📩',
    'Passport Photo': '🖼️', 'Other': '📄'
  };
  
  container.innerHTML = docs.map(doc => `
    <div class="doc-item">
      <span class="doc-icon">${iconMap[doc.type] || '📄'}</span>
      <div class="doc-info">
        <div class="doc-name">${doc.name}</div>
        <div class="doc-type-label">${doc.type}</div>
        <div class="doc-date">Uploaded: ${new Date(doc.uploadedAt).toLocaleDateString('en-IN')}</div>
      </div>
      <a href="http://localhost:3001${doc.path}" target="_blank" class="btn-sm">View</a>
      <button class="btn-del" onclick="deleteDocument('${doc.id}')">🗑️ Delete</button>
    </div>
  `).join('');
}

async function uploadDocument() {
  const fileInput = document.getElementById('fileInput');
  const docType = document.getElementById('docType').value;
  
  if (!docType) { showToast('Please select document type first', 'error'); fileInput.value = ''; return; }
  if (!fileInput.files[0]) return;

  const formData = new FormData();
  formData.append('document', fileInput.files[0]);
  formData.append('docType', docType);

  try {
    const res = await fetch(`${API}/upload`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${authToken}` },
      body: formData
    });
    const data = await res.json();
    if (data.success) {
      showToast(`${docType} uploaded successfully! 📁`, 'success');
      fileInput.value = '';
      document.getElementById('docType').value = '';
      loadDocuments();
      loadDashboard();
    } else {
      showToast('Upload failed: ' + (data.error || 'Unknown error'), 'error');
    }
  } catch (e) {
    showToast('Upload error. Try again.', 'error');
  }
}

async function deleteDocument(docId) {
  if (!confirm('Delete this document?')) return;
  const data = await apiCall(`/documents/${docId}`, 'DELETE');
  if (data.success) {
    showToast('Document deleted', 'success');
    loadDocuments();
    loadDashboard();
  }
}

// Drag and drop
document.addEventListener('DOMContentLoaded', () => {
  const uploadArea = document.getElementById('uploadArea');
  if (uploadArea) {
    uploadArea.addEventListener('dragover', e => { e.preventDefault(); uploadArea.classList.add('dragover'); });
    uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('dragover'));
    uploadArea.addEventListener('drop', e => {
      e.preventDefault();
      uploadArea.classList.remove('dragover');
      const file = e.dataTransfer.files[0];
      if (file) {
        const fi = document.getElementById('fileInput');
        const dt = new DataTransfer();
        dt.items.add(file);
        fi.files = dt.files;
        uploadDocument();
      }
    });
  }
});

// ==================== FRAUD DETECTION ====================

async function checkFraud() {
  const input = document.getElementById('fraudInput').value.trim();
  if (!input) { showToast('Please enter scholarship details to check', 'error'); return; }

  const data = await apiCall('/fraud-detect', 'POST', { input });
  const container = document.getElementById('fraudResult');
  
  const barClass = data.riskScore >= 60 ? 'high' : data.riskScore >= 30 ? 'medium' : 'low';
  
  container.innerHTML = `
    <h3 style="margin-bottom:12px">Analysis Result</h3>
    <div class="verdict-badge ${data.color}">
      ${data.color === 'red' ? '🚨' : data.color === 'orange' ? '⚠️' : '✅'} ${data.verdict}
    </div>
    <div class="risk-meter">
      <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:600;margin-bottom:6px">
        <span>Risk Score</span><span>${data.riskScore}/100</span>
      </div>
      <div class="risk-bar-wrap">
        <div class="risk-bar ${barClass}" style="width:${data.riskScore}%"></div>
      </div>
    </div>
    ${data.warnings?.length ? `
    <div class="fraud-warnings">
      <h4>⚠️ Warning Signs Detected:</h4>
      ${data.warnings.map(w => `<div class="fraud-warn-item">${w}</div>`).join('')}
    </div>` : ''}
    ${data.positives?.length ? `
    <div class="fraud-positives">
      <h4>✅ Positive Indicators:</h4>
      ${data.positives.map(p => `<div class="fraud-pos-item">${p}</div>`).join('')}
    </div>` : ''}
    ${data.riskScore < 30 ? `
    <div style="margin-top:12px;padding:12px;background:var(--green-light);border-radius:8px;font-size:13px;color:var(--green)">
      ✅ This scholarship appears legitimate. Always verify on the official government portal scholarships.gov.in before applying.
    </div>` : ''}
    ${data.riskScore >= 60 ? `
    <div style="margin-top:12px;padding:12px;background:var(--red-light);border-radius:8px;font-size:13px;color:var(--red)">
      🚨 HIGH RISK: Do NOT share personal details or make any payments. Report suspicious scholarships to cybercrime.gov.in
    </div>` : ''}
  `;
  container.style.display = 'block';
  container.scrollIntoView({ behavior: 'smooth' });
}

// ==================== CHATBOT ====================

let chatOpen = false;
let chatHistory = [];

function toggleChat() {
  chatOpen = !chatOpen;
  document.getElementById('chatWindow').style.display = chatOpen ? 'flex' : 'none';
  document.getElementById('chatWindow').style.flexDirection = chatOpen ? 'column' : '';
  document.getElementById('chatIcon').textContent = chatOpen ? '✕' : '💬';
  if (chatOpen) document.getElementById('chatInput').focus();
}

async function sendChat() {
  const input = document.getElementById('chatInput');
  const message = input.value.trim();
  if (!message) return;
  input.value = '';
  
  appendChatMsg(message, 'user');
  
  // Show typing indicator
  const typingId = 'typing_' + Date.now();
  appendChatMsg('...', 'bot', typingId);
  
  const data = await apiCall('/chatbot', 'POST', { message, scholarshipResults });
  
  // Remove typing indicator and add response
  document.getElementById(typingId)?.remove();
  if (data.text) appendChatMsg(data.text, 'bot');
}

function appendChatMsg(text, sender, id = '') {
  const msgs = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = `chat-msg ${sender}`;
  if (id) div.id = id;
  div.innerHTML = `
    <span class="msg-avatar">${sender === 'bot' ? '🤖' : '👤'}</span>
    <div class="msg-bubble">${text}</div>
  `;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

// ==================== STARTUP ====================

window.addEventListener('DOMContentLoaded', () => {
  if (authToken && currentUser) {
    initApp();
  }
  applyTranslations();
  
  // Allow Enter key on auth forms
  document.getElementById('loginPassword')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') handleLogin();
  });
  document.getElementById('loginUsername')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') handleLogin();
  });
});
