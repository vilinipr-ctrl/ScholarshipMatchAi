const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Create uploads directory
if (!fs.existsSync(path.join(__dirname, 'uploads'))) {
  fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });
}

// Multer config for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const userDir = path.join(__dirname, 'uploads', req.body.userId || 'anonymous');
    if (!fs.existsSync(userDir)) fs.mkdirSync(userDir, { recursive: true });
    cb(null, userDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// In-memory "database"
let users = {};
let applications = {};
let documents = {};
let sessions = {};

// ===================== SCHOLARSHIP DATASET =====================
const scholarships = [
  {
    id: 'NSP001',
    name: 'National Scholarship Portal - PM Scholarship',
    provider: 'Ministry of Education, India',
    amount: 12000,
    deadline: '2025-10-31',
    startDate: '2025-07-01',
    officialUrl: 'https://scholarships.gov.in',
    eligibility: {
      minMarks: 60,
      maxIncome: 150000,
      categories: ['SC', 'ST', 'OBC', 'General', 'Minority'],
      levels: ['10th', '12th', 'UG'],
      states: 'all'
    },
    benefits: 'Up to ₹12,000/year for school students',
    documents: ['Income Certificate', 'Caste Certificate', 'Marksheet', 'Aadhaar Card', 'Bank Passbook'],
    description: 'Central sector scholarship for meritorious students from low-income families.',
    verified: true,
    tags: ['central', 'merit', 'income-based']
  },
  {
    id: 'INSPIRE001',
    name: 'INSPIRE Scholarship for Higher Education',
    provider: 'Department of Science & Technology',
    amount: 80000,
    deadline: '2025-11-30',
    startDate: '2025-08-01',
    officialUrl: 'https://online-inspire.gov.in',
    eligibility: {
      minMarks: 80,
      maxIncome: 999999,
      categories: ['SC', 'ST', 'OBC', 'General', 'Minority'],
      levels: ['UG', 'PG'],
      streams: ['Science'],
      states: 'all'
    },
    benefits: '₹80,000/year for science students in top 1% of board exams',
    documents: ['Board Marksheet', 'Admission Letter', 'Aadhaar Card', 'Bank Passbook', 'Passport Photo'],
    description: 'For students who scored in top 1% in Class 12 board exams pursuing science courses.',
    verified: true,
    tags: ['science', 'merit', 'UG', 'PG']
  },
  {
    id: 'POSTMAT001',
    name: 'Post Matric Scholarship for SC Students',
    provider: 'Ministry of Social Justice',
    amount: 23000,
    deadline: '2025-10-15',
    startDate: '2025-07-15',
    officialUrl: 'https://scholarships.gov.in',
    eligibility: {
      minMarks: 50,
      maxIncome: 250000,
      categories: ['SC'],
      levels: ['12th', 'UG', 'PG', 'PhD'],
      states: 'all'
    },
    benefits: 'Up to ₹23,000/year maintenance allowance + fees',
    documents: ['Caste Certificate', 'Income Certificate', 'Marksheet', 'Aadhaar Card', 'Bank Passbook', 'Admission Letter'],
    description: 'Scholarship for SC students pursuing post-matric education.',
    verified: true,
    tags: ['SC', 'post-matric', 'income-based']
  },
  {
    id: 'POSTMAT002',
    name: 'Post Matric Scholarship for ST Students',
    provider: 'Ministry of Tribal Affairs',
    amount: 25000,
    deadline: '2025-10-15',
    startDate: '2025-07-15',
    officialUrl: 'https://scholarships.gov.in',
    eligibility: {
      minMarks: 50,
      maxIncome: 250000,
      categories: ['ST'],
      levels: ['12th', 'UG', 'PG', 'PhD'],
      states: 'all'
    },
    benefits: 'Up to ₹25,000/year for tribal students',
    documents: ['Tribe Certificate', 'Income Certificate', 'Marksheet', 'Aadhaar Card', 'Bank Passbook'],
    description: 'Scholarship for ST students for post-matric education.',
    verified: true,
    tags: ['ST', 'post-matric', 'income-based']
  },
  {
    id: 'OBC001',
    name: 'Pre-Matric Scholarship for OBC Students',
    provider: 'Ministry of Social Justice & Empowerment',
    amount: 10000,
    deadline: '2025-09-30',
    startDate: '2025-06-01',
    officialUrl: 'https://scholarships.gov.in',
    eligibility: {
      minMarks: 50,
      maxIncome: 100000,
      categories: ['OBC'],
      levels: ['10th'],
      states: 'all'
    },
    benefits: 'Up to ₹10,000/year for OBC students in pre-matric stage',
    documents: ['OBC Certificate', 'Income Certificate', 'Marksheet', 'Aadhaar Card'],
    description: 'Financial aid for OBC students studying at pre-matric level.',
    verified: true,
    tags: ['OBC', 'pre-matric']
  },
  {
    id: 'MINORITY001',
    name: 'Maulana Azad National Fellowship',
    provider: 'Ministry of Minority Affairs',
    amount: 250000,
    deadline: '2025-12-31',
    startDate: '2025-09-01',
    officialUrl: 'https://maef.nic.in',
    eligibility: {
      minMarks: 55,
      maxIncome: 600000,
      categories: ['Minority'],
      levels: ['PhD'],
      states: 'all'
    },
    benefits: 'Up to ₹2.5 Lakh/year for minority PhD students',
    documents: ['Minority Certificate', 'Income Certificate', 'PhD Enrollment Letter', 'Marksheet', 'Aadhaar Card', 'Bank Passbook'],
    description: 'Fellowship for minority community students pursuing M.Phil/PhD.',
    verified: true,
    tags: ['minority', 'PhD', 'fellowship']
  },
  {
    id: 'TAMILNADU001',
    name: 'Tamil Nadu Chief Minister Scholarship',
    provider: 'Tamil Nadu Government',
    amount: 10000,
    deadline: '2025-09-15',
    startDate: '2025-07-01',
    officialUrl: 'https://www.tn.gov.in/scheme/data_view/2780',
    eligibility: {
      minMarks: 75,
      maxIncome: 200000,
      categories: ['SC', 'ST', 'OBC', 'General', 'Minority'],
      levels: ['UG'],
      states: ['Tamil Nadu']
    },
    benefits: '₹10,000 one-time scholarship for meritorious students',
    documents: ['TN Residence Proof', 'Marksheet', 'Income Certificate', 'Bank Passbook', 'Aadhaar Card'],
    description: 'State scholarship for meritorious UG students in Tamil Nadu.',
    verified: true,
    tags: ['state', 'Tamil Nadu', 'merit']
  },
  {
    id: 'FIRSTGEN001',
    name: 'First Generation Graduate Scholarship',
    provider: 'University Grants Commission',
    amount: 30000,
    deadline: '2025-11-01',
    startDate: '2025-08-01',
    officialUrl: 'https://ugc.ac.in/scholarshipandfelloswhip',
    eligibility: {
      minMarks: 55,
      maxIncome: 300000,
      categories: ['SC', 'ST', 'OBC', 'General', 'Minority'],
      levels: ['UG', 'PG'],
      firstGraduate: true,
      states: 'all'
    },
    benefits: '₹30,000/year for first-generation college graduates',
    documents: ['Affidavit of First Graduate', 'Income Certificate', 'Marksheet', 'Admission Letter', 'Aadhaar Card', 'Bank Passbook'],
    description: 'Special scholarship for students who are the first in their family to attend college.',
    verified: true,
    tags: ['first-graduate', 'UGC', 'income-based']
  },
  {
    id: 'GIRLS001',
    name: 'CBSE Merit Scholarship for Girls',
    provider: 'CBSE',
    amount: 6000,
    deadline: '2025-09-30',
    startDate: '2025-07-01',
    officialUrl: 'https://cbse.gov.in',
    eligibility: {
      minMarks: 70,
      maxIncome: 999999,
      categories: ['SC', 'ST', 'OBC', 'General', 'Minority'],
      levels: ['12th'],
      gender: ['Female'],
      states: 'all'
    },
    benefits: '₹6,000/year for meritorious girl students',
    documents: ['Class 10 Marksheet', 'Aadhaar Card', 'Bank Passbook', 'School Certificate'],
    description: 'Merit-based scholarship exclusively for girl students from CBSE schools.',
    verified: true,
    tags: ['girls', 'merit', 'CBSE']
  },
  {
    id: 'ENGINEERING001',
    name: 'AICTE Pragati Scholarship for Girls (Technical)',
    provider: 'AICTE',
    amount: 50000,
    deadline: '2025-10-31',
    startDate: '2025-08-01',
    officialUrl: 'https://www.aicte-india.org/schemes/students-development-schemes/Pragati-Scholarship',
    eligibility: {
      minMarks: 60,
      maxIncome: 800000,
      categories: ['SC', 'ST', 'OBC', 'General', 'Minority'],
      levels: ['UG'],
      streams: ['Engineering', 'Technology'],
      gender: ['Female'],
      states: 'all'
    },
    benefits: '₹50,000/year for girl students in technical courses',
    documents: ['Income Certificate', 'Marksheet', 'Aadhaar Card', 'Admission Letter', 'Bank Passbook'],
    description: 'Scholarship for girl students pursuing technical education.',
    verified: true,
    tags: ['engineering', 'girls', 'AICTE', 'technical']
  },
  {
    id: 'MEDICAL001',
    name: 'Medical Scholarship for SC/ST Students',
    provider: 'Ministry of Health',
    amount: 60000,
    deadline: '2025-10-31',
    startDate: '2025-08-01',
    officialUrl: 'https://scholarships.gov.in',
    eligibility: {
      minMarks: 55,
      maxIncome: 250000,
      categories: ['SC', 'ST'],
      levels: ['UG', 'PG'],
      streams: ['Medical'],
      states: 'all'
    },
    benefits: 'Up to ₹60,000/year for medical students',
    documents: ['Caste Certificate', 'Income Certificate', 'Medical Admission Letter', 'Marksheet', 'Aadhaar Card'],
    description: 'Scholarship for SC/ST students pursuing medical education.',
    verified: true,
    tags: ['medical', 'SC', 'ST']
  },
  {
    id: 'PhD001',
    name: 'UGC Junior Research Fellowship (JRF)',
    provider: 'University Grants Commission',
    amount: 312000,
    deadline: '2026-01-31',
    startDate: '2025-12-01',
    officialUrl: 'https://ugcnet.nta.nic.in',
    eligibility: {
      minMarks: 55,
      maxIncome: 999999,
      categories: ['SC', 'ST', 'OBC', 'General', 'Minority'],
      levels: ['PhD'],
      states: 'all'
    },
    benefits: '₹31,000/month + HRA for 2 years then SRF level',
    documents: ['NET/JRF Score Card', 'PG Marksheet', 'Aadhaar Card', 'Bank Passbook', 'Research Proposal'],
    description: 'Fellowship for PhD researchers who qualify UGC-NET with JRF.',
    verified: true,
    tags: ['PhD', 'research', 'UGC', 'JRF']
  },
  {
    id: 'SPORTS001',
    name: 'National Sports Talent Contest Scholarship',
    provider: 'Ministry of Youth Affairs & Sports',
    amount: 20000,
    deadline: '2025-08-31',
    startDate: '2025-06-01',
    officialUrl: 'https://yas.nic.in',
    eligibility: {
      minMarks: 50,
      maxIncome: 999999,
      categories: ['SC', 'ST', 'OBC', 'General', 'Minority'],
      levels: ['10th', '12th', 'UG'],
      states: 'all'
    },
    benefits: '₹20,000/year for student athletes',
    documents: ['Sports Achievement Certificate', 'Marksheet', 'Aadhaar Card', 'Bank Passbook', 'School Letter'],
    description: 'For talented student athletes representing state/national level.',
    verified: true,
    tags: ['sports', 'talent', 'national']
  }
];

// ===================== FRAUD DETECTION LOGIC =====================
const knownFraudPatterns = [
  'wire transfer', 'western union', 'moneygram', 'upfront fee', 'processing fee',
  'guaranteed scholarship', '100% scholarship guarantee', 'send money first',
  'whatsapp only', 'no application required', 'selected without applying',
  'lottery scholarship', 'prize scholarship', 'won scholarship',
  'bitcoin payment', 'crypto payment', 'paypal required'
];

const trustedDomains = [
  'scholarships.gov.in', 'ugc.ac.in', 'aicte-india.org', 'nsp.gov.in',
  'cbse.gov.in', 'dst.gov.in', 'maef.nic.in', 'nic.in', 'gov.in',
  'ac.in', 'edu.in', 'yas.nic.in', 'online-inspire.gov.in'
];

const suspiciousDomains = [
  '.xyz', '.tk', '.ml', '.ga', '.cf', 'scholarship-earn', 'free-money',
  'guaranteed-scholarship', 'scholarship-lottery', 'win-scholarship'
];

function analyzeForFraud(input) {
  const text = input.toLowerCase();
  const warnings = [];
  const positives = [];
  let riskScore = 0;

  // Check for fraud patterns
  knownFraudPatterns.forEach(pattern => {
    if (text.includes(pattern)) {
      warnings.push(`⚠️ Suspicious phrase detected: "${pattern}"`);
      riskScore += 25;
    }
  });

  // URL analysis
  const urlMatch = input.match(/https?:\/\/[^\s]+/gi);
  if (urlMatch) {
    urlMatch.forEach(url => {
      const isTrusted = trustedDomains.some(d => url.includes(d));
      const isSuspicious = suspiciousDomains.some(d => url.includes(d));
      
      if (isTrusted) {
        positives.push(`✅ Official government/institution domain: ${url}`);
        riskScore -= 20;
      } else if (isSuspicious) {
        warnings.push(`🚫 Suspicious domain detected: ${url}`);
        riskScore += 40;
      } else if (!url.includes('https')) {
        warnings.push(`⚠️ Not using secure HTTPS connection`);
        riskScore += 15;
      }
    });
  }

  // Check for known legitimate keywords
  const legitKeywords = ['scholarships.gov.in', 'nsp portal', 'ugc', 'aicte', 'cbse', 'government of india', 'ministry'];
  legitKeywords.forEach(kw => {
    if (text.includes(kw)) {
      positives.push(`✅ Mentions legitimate authority: ${kw}`);
      riskScore -= 15;
    }
  });

  // Suspicious requests
  if (text.includes('fee') || text.includes('charge') || text.includes('payment')) {
    warnings.push('⚠️ Legitimate scholarships NEVER ask for payment');
    riskScore += 30;
  }

  if (text.includes('urgent') || text.includes('limited time') || text.includes('act now')) {
    warnings.push('⚠️ Pressure tactics are a common scam indicator');
    riskScore += 20;
  }

  riskScore = Math.max(0, Math.min(100, riskScore));
  
  let verdict, color;
  if (riskScore >= 60) { verdict = 'HIGH RISK - Likely Fraudulent'; color = 'red'; }
  else if (riskScore >= 30) { verdict = 'MEDIUM RISK - Exercise Caution'; color = 'orange'; }
  else { verdict = 'LOW RISK - Appears Legitimate'; color = 'green'; }

  return { riskScore, verdict, color, warnings, positives };
}

// ===================== MATCHING ENGINE =====================
function matchScholarships(profile) {
  const results = [];

  scholarships.forEach(s => {
    const e = s.eligibility;
    let score = 0;
    const gaps = [];
    const suggestions = [];

    // Income check (30 points)
    if (profile.income <= e.maxIncome) {
      score += 30;
    } else {
      gaps.push(`Family income ₹${profile.income.toLocaleString()} exceeds limit of ₹${e.maxIncome.toLocaleString()}`);
      suggestions.push('Look for scholarships with higher income limits');
    }

    // Marks check (30 points)
    const marks = parseFloat(profile.marks);
    if (marks >= e.minMarks) {
      score += 30;
    } else {
      const gap = e.minMarks - marks;
      gaps.push(`Marks ${marks}% are below required ${e.minMarks}% (gap: ${gap.toFixed(1)}%)`);
      suggestions.push(`Improve marks by ${gap.toFixed(1)}% to be eligible`);
    }

    // Category check (20 points)
    if (e.categories.includes(profile.category)) {
      score += 20;
    } else {
      gaps.push(`Category ${profile.category} not in eligible categories: ${e.categories.join(', ')}`);
    }

    // Level check (10 points)
    if (e.levels.includes(profile.level)) {
      score += 10;
    } else {
      gaps.push(`Education level ${profile.level} not in eligible levels: ${e.levels.join(', ')}`);
    }

    // Stream check (5 points)
    if (e.streams) {
      if (e.streams.includes(profile.stream)) {
        score += 5;
      } else {
        gaps.push(`Stream ${profile.stream} not eligible (requires: ${e.streams.join(', ')})`);
      }
    } else {
      score += 5;
    }

    // Gender check (5 points)
    if (e.gender) {
      if (e.gender.includes(profile.gender)) {
        score += 5;
      } else {
        gaps.push(`Gender requirement: ${e.gender.join(', ')} only`);
      }
    } else {
      score += 5;
    }

    // First graduate bonus
    if (e.firstGraduate && profile.firstGraduate) {
      score = Math.min(100, score + 10);
    }

    // State check
    if (e.states !== 'all' && Array.isArray(e.states)) {
      if (!e.states.includes(profile.state)) {
        score = Math.max(0, score - 20);
        gaps.push(`This scholarship is only for: ${e.states.join(', ')}`);
      }
    }

    // Deadline check
    const deadline = new Date(s.deadline);
    const today = new Date();
    const daysLeft = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));
    
    let urgency = 'normal';
    if (daysLeft <= 7) urgency = 'critical';
    else if (daysLeft <= 30) urgency = 'urgent';

    results.push({
      ...s,
      matchScore: Math.min(100, score),
      gaps,
      suggestions,
      daysLeft,
      urgency,
      eligible: score >= 70
    });
  });

  results.sort((a, b) => b.matchScore - a.matchScore);
  return results;
}

// ===================== CHATBOT ENGINE =====================
function processChatMessage(message, userProfile, scholarshipResults) {
  const msg = message.toLowerCase();
  
  // Deadline queries
  if (msg.includes('deadline') || msg.includes('last date')) {
    const urgent = scholarshipResults?.filter(s => s.urgency === 'urgent' || s.urgency === 'critical') || [];
    if (urgent.length > 0) {
      return {
        text: `📅 **Upcoming Deadlines:**\n\n${urgent.slice(0, 3).map(s => 
          `• **${s.name}**: ${new Date(s.deadline).toLocaleDateString('en-IN')} (${s.daysLeft} days left)`
        ).join('\n')}\n\n⏰ Apply soon to avoid missing out!`,
        type: 'deadline'
      };
    }
    return { text: "No urgent deadlines found. All your matched scholarships have comfortable timelines. Keep applying!", type: 'info' };
  }

  // Eligibility queries
  if (msg.includes('eligible') || msg.includes('qualify') || msg.includes('qualify')) {
    const eligible = scholarshipResults?.filter(s => s.eligible) || [];
    return {
      text: `✅ Based on your profile, you are eligible for **${eligible.length} scholarships**.\n\nTop matches:\n${eligible.slice(0, 3).map(s => `• ${s.name} (${s.matchScore}% match)`).join('\n')}\n\nClick "Find Scholarships" to see all matches!`,
      type: 'eligibility'
    };
  }

  // Documents queries
  if (msg.includes('document') || msg.includes('required') || msg.includes('certificate')) {
    return {
      text: `📋 **Common Documents Required:**\n\n1. Aadhaar Card\n2. Income Certificate\n3. Caste/Category Certificate\n4. Latest Marksheet\n5. Bank Passbook (first page)\n6. Passport Size Photo\n7. Admission Letter\n8. Domicile Certificate\n\n💡 Tip: Keep digital copies of all documents ready for faster applications!`,
      type: 'documents'
    };
  }

  // Amount/benefits queries
  if (msg.includes('amount') || msg.includes('benefit') || msg.includes('money') || msg.includes('how much')) {
    const top = scholarshipResults?.[0];
    if (top) {
      return {
        text: `💰 **Scholarship Amounts:**\n\nYour top match - **${top.name}**: ₹${top.amount.toLocaleString()}/year\n\nAmounts range from ₹6,000 to ₹3,12,000 per year depending on:\n• Education level (PhD gets more)\n• Category (SC/ST get higher amounts)\n• Stream (Technical/Medical gets more)\n\nComplete your profile to see personalized amounts!`,
        type: 'benefits'
      };
    }
    return { text: "Scholarship amounts range from ₹6,000 to ₹3,12,000 per year. Complete your profile to see amounts you qualify for!", type: 'info' };
  }

  // Application process
  if (msg.includes('apply') || msg.includes('how to') || msg.includes('application process')) {
    return {
      text: `📝 **How to Apply for Scholarships:**\n\n1. **Register** on ScholarMatch AI\n2. **Complete** your profile (marks, income, category)\n3. **Find** your matched scholarships\n4. **Click "Apply Now"** to go to the official portal\n5. **Upload** required documents\n6. **Submit** the application\n7. **Track** status in Application Tracker\n\n✅ ScholarMatch AI helps you find and track - official applications go through government portals!`,
      type: 'application'
    };
  }

  // Income queries
  if (msg.includes('income') || msg.includes('family income') || msg.includes('annual income')) {
    return {
      text: `💳 **Income-Based Scholarship Limits:**\n\n• Below ₹1,00,000: All central + state scholarships\n• ₹1,00,001 - ₹2,50,000: Post-matric scholarships, NSP\n• ₹2,50,001 - ₹6,00,000: UGC, AICTE, some state scholarships\n• Above ₹6,00,000: Merit-based scholarships (INSPIRE, JRF)\n\n📌 Income Certificate from Tehsildar/Revenue Officer is required!`,
      type: 'income'
    };
  }

  // Category queries
  if (msg.includes('sc') || msg.includes('st') || msg.includes('obc') || msg.includes('category') || msg.includes('caste')) {
    return {
      text: `📊 **Category-Wise Scholarships:**\n\n🔵 **SC Students**: Post-Matric SC Scholarship (₹23,000/yr)\n🟢 **ST Students**: Post-Matric ST Scholarship (₹25,000/yr)\n🟡 **OBC Students**: OBC Pre/Post Matric Scholarships\n⚪ **Minority**: Maulana Azad Fellowship (₹2.5L for PhD)\n🔴 **General**: INSPIRE, JRF, Merit-based scholarships\n\nAll categories eligible for NSP Central Scholarships!`,
      type: 'category'
    };
  }

  // Fraud queries
  if (msg.includes('fraud') || msg.includes('fake') || msg.includes('scam') || msg.includes('genuine')) {
    return {
      text: `🛡️ **How to Identify Genuine Scholarships:**\n\n✅ **GENUINE signs:**\n• Official .gov.in or .ac.in domains\n• No fee required to apply\n• Apply through official portals (NSP, UGC)\n• Listed on scholarships.gov.in\n\n🚨 **FRAUD signs:**\n• Asks for money/fee upfront\n• WhatsApp-only contact\n• "Guaranteed scholarship" claims\n• Lottery-style selection\n• Suspicious domains (.xyz, .tk)\n\nUse our **Fraud Detection Tool** to check any scholarship!`,
      type: 'fraud'
    };
  }

  // State scholarship queries
  if (msg.includes('tamil') || msg.includes('state') || msg.includes('karnataka') || msg.includes('maharashtra')) {
    return {
      text: `🗺️ **State Government Scholarships:**\n\nEach state has its own scholarship portal:\n• **Tamil Nadu**: www.tn.gov.in\n• **Karnataka**: www.karnataka.gov.in\n• **Maharashtra**: mahadbt.maharashtra.gov.in\n• **UP**: scholarship.up.gov.in\n\nAll state scholarships are also listed on **scholarships.gov.in** (National Scholarship Portal).\n\nUpdate your state in profile to see state-specific scholarships!`,
      type: 'state'
    };
  }

  // Greetings
  if (msg.includes('hello') || msg.includes('hi') || msg.includes('hey') || msg.includes('namaste')) {
    return {
      text: `👋 **Namaste! Welcome to ScholarMatch AI!**\n\nI'm your scholarship assistant. I can help you with:\n• 🔍 Finding eligible scholarships\n• 📅 Checking deadlines\n• 📋 Required documents\n• 💰 Scholarship amounts\n• 🛡️ Fraud detection\n• 📝 Application process\n\nWhat would you like to know?`,
      type: 'greeting'
    };
  }

  // Default fallback
  return {
    text: `🤖 I can help you with:\n\n• **Deadlines** - "What are upcoming deadlines?"\n• **Eligibility** - "Am I eligible for scholarships?"\n• **Documents** - "What documents do I need?"\n• **Amounts** - "How much money can I get?"\n• **Apply** - "How do I apply?"\n• **Fraud** - "How to detect fake scholarships?"\n• **Category** - "SC/ST/OBC scholarships"\n\nTry asking one of these questions! 😊`,
    type: 'help'
  };
}

// ===================== API ROUTES =====================

// Auth routes
app.post('/api/register', (req, res) => {
  const { username, password, name, email } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
  
  users[username] = { username, password, name: name || username, email: email || '', profile: null, createdAt: new Date() };
  const token = 'token_' + username + '_' + Date.now();
  sessions[token] = username;
  
  res.json({ success: true, token, username, name: users[username].name });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  // Accept any username/password (as per requirement)
  if (!users[username]) {
    users[username] = { username, password, name: username, email: '', profile: null, createdAt: new Date() };
  }
  
  const token = 'token_' + username + '_' + Date.now();
  sessions[token] = username;
  
  res.json({ success: true, token, username, name: users[username].name, hasProfile: !!users[username].profile });
});

// Profile routes
app.post('/api/profile', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const username = sessions[token];
  if (!username) return res.status(401).json({ error: 'Unauthorized' });
  
  users[username].profile = req.body;
  res.json({ success: true, profile: users[username].profile });
});

app.get('/api/profile', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const username = sessions[token];
  if (!username) return res.status(401).json({ error: 'Unauthorized' });
  
  res.json({ profile: users[username].profile });
});

// Scholarship matching
app.post('/api/scholarships/match', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const username = sessions[token];
  if (!username) return res.status(401).json({ error: 'Unauthorized' });
  
  const profile = req.body.profile || users[username].profile;
  if (!profile) return res.status(400).json({ error: 'Profile not found' });
  
  const results = matchScholarships(profile);
  res.json({ results, totalFound: results.length, eligible: results.filter(r => r.eligible).length });
});

app.get('/api/scholarships', (req, res) => {
  res.json({ scholarships });
});

// Fraud detection
app.post('/api/fraud-detect', (req, res) => {
  const { input } = req.body;
  if (!input) return res.status(400).json({ error: 'Input required' });
  
  const result = analyzeForFraud(input);
  res.json(result);
});

// Chatbot
app.post('/api/chatbot', (req, res) => {
  const { message, scholarshipResults } = req.body;
  const token = req.headers.authorization?.replace('Bearer ', '');
  const username = sessions[token];
  const userProfile = username ? users[username]?.profile : null;
  
  const response = processChatMessage(message, userProfile, scholarshipResults);
  res.json(response);
});

// Document upload
app.post('/api/documents/upload', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const username = sessions[token];
  if (!username) return res.status(401).json({ error: 'Unauthorized' });
  
  // multer handles actual file, we just store metadata here
  res.json({ success: true, message: 'Use multipart form' });
});

const uploadMiddleware = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const token = req.headers.authorization?.replace('Bearer ', '');
      const username = sessions[token] || 'anonymous';
      const dir = path.join(__dirname, 'uploads', username);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      cb(null, Date.now() + '-' + file.originalname);
    }
  })
});

app.post('/api/upload', (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const username = sessions[token];
  if (!username) return res.status(401).json({ error: 'Unauthorized' });
  
  uploadMiddleware.single('document')(req, res, (err) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    
    if (!documents[username]) documents[username] = [];
    const docEntry = {
      id: Date.now().toString(),
      name: req.file.originalname,
      type: req.body.docType || 'Other',
      filename: req.file.filename,
      path: `/uploads/${username}/${req.file.filename}`,
      uploadedAt: new Date()
    };
    documents[username].push(docEntry);
    
    res.json({ success: true, document: docEntry });
  });
});

app.get('/api/documents', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const username = sessions[token];
  if (!username) return res.status(401).json({ error: 'Unauthorized' });
  
  const userDocs = documents[username] || [];
  
  const requiredDocs = ['Aadhaar Card', 'Income Certificate', 'Marksheet', 'Bank Passbook', 'Category Certificate', 'Admission Letter', 'Passport Photo'];
  const uploadedTypes = userDocs.map(d => d.type);
  const completionScore = Math.round((uploadedTypes.filter(t => requiredDocs.includes(t)).length / requiredDocs.length) * 100);
  
  res.json({ documents: userDocs, completionScore, requiredDocs });
});

app.delete('/api/documents/:id', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const username = sessions[token];
  if (!username) return res.status(401).json({ error: 'Unauthorized' });
  
  if (documents[username]) {
    const doc = documents[username].find(d => d.id === req.params.id);
    if (doc) {
      const filePath = path.join(__dirname, 'uploads', username, doc.filename);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    documents[username] = documents[username].filter(d => d.id !== req.params.id);
  }
  
  res.json({ success: true });
});

// Application tracker
app.post('/api/applications', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const username = sessions[token];
  if (!username) return res.status(401).json({ error: 'Unauthorized' });
  
  if (!applications[username]) applications[username] = [];
  
  const { scholarshipId } = req.body;
  const existing = applications[username].find(a => a.scholarshipId === scholarshipId);
  if (existing) return res.json({ success: true, application: existing, message: 'Already tracking' });
  
  const scholarship = scholarships.find(s => s.id === scholarshipId);
  const application = {
    id: Date.now().toString(),
    scholarshipId,
    scholarshipName: scholarship?.name || 'Unknown',
    status: 'Applied',
    appliedAt: new Date(),
    updates: [{ status: 'Applied', date: new Date(), note: 'Application submitted' }]
  };
  
  applications[username].push(application);
  res.json({ success: true, application });
});

app.get('/api/applications', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const username = sessions[token];
  if (!username) return res.status(401).json({ error: 'Unauthorized' });
  
  res.json({ applications: applications[username] || [] });
});

app.patch('/api/applications/:id', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  const username = sessions[token];
  if (!username) return res.status(401).json({ error: 'Unauthorized' });
  
  const app = applications[username]?.find(a => a.id === req.params.id);
  if (!app) return res.status(404).json({ error: 'Application not found' });
  
  app.status = req.body.status;
  app.updates.push({ status: req.body.status, date: new Date(), note: req.body.note || '' });
  
  res.json({ success: true, application: app });
});

// Serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.listen(PORT, () => {
  console.log(`✅ ScholarMatch AI Server running on http://localhost:${PORT}`);
});
