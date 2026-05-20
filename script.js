// Initialize Lucide Icons
lucide.createIcons();

// --- 1. Interactive Physics Background (Antigravity Molecule Simulation) ---
const canvas = document.getElementById('physics-canvas');
const ctx = canvas.getContext('2d');

let width = canvas.width = window.innerWidth;
let height = canvas.height = window.innerHeight;

// Resize Handler
window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
});

const mouse = { x: -1000, y: -1000, radius: 150, active: false, isDown: false, targetNode: null };

window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
});

window.addEventListener('mouseleave', () => {
    mouse.x = -1000;
    mouse.y = -1000;
    mouse.active = false;
    mouse.isDown = false;
    mouse.targetNode = null;
});

window.addEventListener('mousedown', () => {
    mouse.isDown = true;
    // Find closest node to grab
    let minDist = 30;
    let target = null;
    nodes.forEach(node => {
        const dx = node.x - mouse.x;
        const dy = node.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < minDist) {
            minDist = dist;
            target = node;
        }
    });
    if (target) {
        mouse.targetNode = target;
        target.pinned = true;
    }
});

window.addEventListener('mouseup', () => {
    mouse.isDown = false;
    if (mouse.targetNode) {
        mouse.targetNode.pinned = false;
        mouse.targetNode = null;
    }
});

// Particles (Nodes) and Links (Bonds)
class Node {
    constructor(x, y, label, type) {
        this.x = x;
        this.y = y;
        this.oldX = x;
        this.oldY = y;
        this.vx = (Math.random() - 0.5) * 1.5;
        this.vy = (Math.random() - 0.5) * 1.5;
        this.radius = label.length * 4.5 + 12;
        this.label = label;
        this.type = type; // 'catalyst', 'reactant', 'product'
        this.pinned = false;
    }

    update() {
        if (this.pinned) {
            this.x = mouse.x;
            this.y = mouse.y;
            return;
        }

        // Low Gravity / Antigravity Effect (slight upward drift)
        this.vy -= 0.005;

        // Apply friction/drag
        this.vx *= 0.98;
        this.vy *= 0.98;

        // Add small random motion
        this.vx += (Math.random() - 0.5) * 0.1;
        this.vy += (Math.random() - 0.5) * 0.1;

        // Move
        this.x += this.vx;
        this.y += this.vy;

        // Mouse avoidance/attraction
        if (mouse.active && !mouse.isDown) {
            const dx = this.x - mouse.x;
            const dy = this.y - mouse.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < mouse.radius) {
                const force = (mouse.radius - dist) / mouse.radius;
                // Soft push away
                this.vx += (dx / dist) * force * 0.4;
                this.vy += (dy / dist) * force * 0.4;
            }
        }

        // Screen boundary collisions
        if (this.x < this.radius) { this.x = this.radius; this.vx *= -0.8; }
        if (this.x > width - this.radius) { this.x = width - this.radius; this.vx *= -0.8; }
        if (this.y < this.radius) { this.y = this.radius; this.vy *= -0.8; }
        if (this.y > height - this.radius) { this.y = height - this.radius; this.vy *= -0.8; }
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        
        // Define theme colors for node types
        let fill = 'rgba(56, 189, 248, 0.05)';
        let stroke = 'rgba(56, 189, 248, 0.4)';
        let glow = 'rgba(56, 189, 248, 0.2)';
        
        if (this.type === 'catalyst') { // POM/PMA
            fill = 'rgba(168, 85, 247, 0.05)';
            stroke = 'rgba(168, 85, 247, 0.4)';
            glow = 'rgba(168, 85, 247, 0.2)';
        } else if (this.type === 'product') { // H2 / Formic Acid
            fill = 'rgba(34, 197, 94, 0.05)';
            stroke = 'rgba(34, 197, 94, 0.4)';
            glow = 'rgba(34, 197, 94, 0.2)';
        } else if (this.type === 'interface') { // Schiff-base / APTES
            fill = 'rgba(245, 158, 11, 0.05)';
            stroke = 'rgba(245, 158, 11, 0.4)';
            glow = 'rgba(245, 158, 11, 0.2)';
        }

        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.5;
        
        // Subtle outer glow
        ctx.shadowColor = glow;
        ctx.shadowBlur = 10;
        
        ctx.fill();
        ctx.stroke();
        
        // Reset shadow
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;

        // Draw text
        ctx.fillStyle = '#f8fafc';
        ctx.font = `600 ${this.radius * 0.4 + 4}px 'Outfit'`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.label, this.x, this.y);
    }
}

class Link {
    constructor(n1, n2, length = 120) {
        this.n1 = n1;
        this.n2 = n2;
        this.length = length;
    }

    update() {
        const dx = this.n2.x - this.n1.x;
        const dy = this.n2.y - this.n1.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist === 0) return;
        
        // Verlet constraint spring logic
        const diff = this.length - dist;
        const percent = (diff / dist) * 0.02; // spring constant
        const offsetX = dx * percent;
        const offsetY = dy * percent;

        if (!this.n1.pinned) {
            this.n1.x -= offsetX;
            this.n1.y -= offsetY;
        }
        if (!this.n2.pinned) {
            this.n2.x += offsetX;
            this.n2.y += offsetY;
        }
    }

    draw() {
        ctx.beginPath();
        ctx.moveTo(this.n1.x, this.n1.y);
        ctx.lineTo(this.n2.x, this.n2.y);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}

// Generate Nodes and Bonds
const nodes = [];
const links = [];

const labels = [
    { text: 'PMA', type: 'catalyst' },
    { text: 'POM', type: 'catalyst' },
    { text: 'Lignin', type: 'reactant' },
    { text: 'PET', type: 'reactant' },
    { text: 'PVC', type: 'reactant' },
    { text: 'H₂', type: 'product' },
    { text: 'Formic Acid', type: 'product' },
    { text: 'Vanillin', type: 'product' },
    { text: 'Schiff-base', type: 'interface' },
    { text: 'APTES', type: 'interface' },
    { text: 'Cu Foil', type: 'interface' },
    { text: 'Ni Foam', type: 'interface' }
];

// Create Nodes
labels.forEach((label, i) => {
    const rx = Math.random() * (width - 200) + 100;
    const ry = Math.random() * (height - 200) + 100;
    nodes.push(new Node(rx, ry, label.text, label.type));
});

// Link some nodes sequentially to create chemical chains
for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
        // Link nodes that share biological or research context
        const n1 = nodes[i];
        const n2 = nodes[j];
        
        let shouldLink = false;
        if (n1.type === 'catalyst' && n2.type === 'reactant') shouldLink = true;
        if (n1.type === 'reactant' && n2.type === 'product') shouldLink = true;
        if (n1.type === 'interface' && n2.type === 'interface') shouldLink = true;
        
        // Randomly dilute connections to not overcrowd the screen
        if (shouldLink && Math.random() < 0.35) {
            links.push(new Link(n1, n2, Math.random() * 80 + 100));
        }
    }
}

// Background Animation Loop
function animate() {
    ctx.clearRect(0, 0, width, height);

    // Subtle dark space background fill
    const grad = ctx.createRadialGradient(width/2, height/2, 10, width/2, height/2, Math.max(width, height));
    grad.addColorStop(0, '#0c0f16');
    grad.addColorStop(1, '#060709');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Draw Grid Lines (Antigravity space grid)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.015)';
    ctx.lineWidth = 1;
    const gridSize = 80;
    for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
    }
    for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
    }

    // Update & Draw Links
    links.forEach(link => {
        link.update();
        link.draw();
    });

    // Update & Draw Nodes
    nodes.forEach(node => {
        node.update();
        node.draw();
    });

    requestAnimationFrame(animate);
}
animate();


// --- 2. Mission Control Console Simulation ---
const terminalOutput = document.getElementById('terminal-output');
const logLines = [
    { text: '[09:35:01] [Screener Agent] Candidate #4,203 parsed: Heteropolyacid structural matrix.', type: 'blue' },
    { text: '[09:35:12] [Screener Agent] Calculating HOMO-LUMO gap... Value: 1.25 eV.', type: 'blue' },
    { text: '[09:35:45] [Flow Reactor] Model sync: Segments flow velocity verified at 0.12 m/s.', type: 'green' },
    { text: '[09:36:10] [Interface Binder] Peeling energy calculation complete: 18.5 N/m.', type: 'purple' },
    { text: '[09:36:32] [SYSTEM] Faradaic efficiency optimization sequence started.', type: 'muted' },
    { text: '[09:37:05] [Screener Agent] Alert: Highly selective depolymerization active for Lignin alpha-O-4 bond.', type: 'blue' },
    { text: '[09:37:18] [Flow Reactor] 25h continuous runtime check: Voltage drift < 0.05V.', type: 'green' },
    { text: '[09:38:02] [SYSTEM] Automated TEA analysis initialized: NPV computed at $12.4M.', type: 'muted' },
    { text: '[09:38:25] [Interface Binder] APTES coverage ratio: 94.2% on Cu (111) surface.', type: 'purple' },
    { text: '[09:38:40] [SYSTEM] Optimization loop complete: 95% PET conversion parameter identified.', type: 'green' }
];

let logIndex = 0;

function addConsoleLine() {
    if (!terminalOutput) return;
    
    // Pick the next line, wrap in color class
    const log = logLines[logIndex];
    const lineEl = document.createElement('div');
    lineEl.className = `console-line text-${log.type}`;
    
    // Insert dynamic timestamp
    const now = new Date();
    const timeStr = `[${now.toTimeString().split(' ')[0]}]`;
    const cleanedText = log.text.replace(/^\[\d{2}:\d{2}:\d{2}\]/, timeStr);
    
    lineEl.innerText = cleanedText;
    terminalOutput.appendChild(lineEl);
    
    // Auto-scroll to bottom
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
    
    // Cycle index
    logIndex = (logIndex + 1) % logLines.length;
    
    // Keep max 20 lines to prevent memory bloat
    const lines = terminalOutput.getElementsByClassName('console-line');
    if (lines.length > 20) {
        terminalOutput.removeChild(lines[0]);
    }
}

// Periodically insert logs
setInterval(addConsoleLine, 4500);

// Fluctuate CPU metrics for agents
setInterval(() => {
    const cpu1 = document.getElementById('cpu-1');
    const cpu2 = document.getElementById('cpu-2');
    const cpu3 = document.getElementById('cpu-3');
    
    if (cpu1) cpu1.innerText = `${Math.floor(Math.random() * 25) + 70}%`;
    if (cpu2) cpu2.innerText = `${Math.floor(Math.random() * 30) + 30}%`;
    if (cpu3) cpu3.innerText = `${Math.floor(Math.random() * 40) + 40}%`;
}, 2500);


// --- 3. Publications & Patents Database & Search/Filter ---
const publicationsDB = [
    {
        title: "Solvent free mechanochemical energy extraction from biomass for hydrogen generation",
        authors: "<strong>H. Oh</strong>, Y. Choi, I. Lee, J. Ryu*",
        journal: "In preparation",
        year: "2026",
        type: "first",
        link: "#"
    },
    {
        title: "Electrochemical Dechlorination of Polyvinyl Chloride Mediated by Superoxide Radical Anions",
        authors: "<strong>H. Oh†</strong>, S. Jun†, K. Kim, J. Lee, I. Lee, J. Ryu*",
        journal: "Submitted",
        year: "2026",
        type: "first",
        link: "#"
    },
    {
        title: "Multifunctional Polyoxometalate Catalyst Enables Mild PET Hydrolysis and Electro-Energy Recovery",
        authors: "<strong>H. Oh</strong>, Y. Lee, Y. Choi, J. Kim, H. Kim, Y. Joo, K. An, T. Oh*, J. Ryu*",
        journal: "Green Chemistry",
        year: "2026",
        volume: "28",
        pages: "3573-3583",
        type: "first",
        link: "https://doi.org/10.1039/D5GC02410A"
    },
    {
        title: "Modular flow reactors for valorization of kraft lignin and low-voltage hydrogen production",
        authors: "S-J. Yim†, <strong>H. Oh†</strong>, Y. Choi, G-N. Ahn, C-H. Park, Y. H. Kim, J. Ryu*, D-P. Kim*",
        journal: "Advanced Science",
        year: "2022",
        volume: "9",
        pages: "2204170",
        type: "first",
        link: "https://doi.org/10.1002/advs.2204170"
    },
    {
        title: "Phosphomolybdic acid as a catalyst for oxidative valorization of biomass and its application as an alternative electron source",
        authors: "<strong>H. Oh†</strong>, Y. Choi†, C. Shin, T. V. T. Nguyen, Y. Han, H. Kim, Y. H. Kim, J-W. Lee, J-W. Jang, J. Ryu*",
        journal: "ACS Catalysis",
        year: "2020",
        volume: "10",
        pages: "2060-2068",
        type: "first",
        link: "https://doi.org/10.1021/acscatal.9b03657"
    },
    {
        title: "Bias-free solar hydrogen production at 19.8 mA cm−2 using perovskite photocathode and lignocellulosic biomass",
        authors: "Y. Choi†, R. Mehrotra†, S-H. Lee†, T. V. T. Nguyen, I. Lee, J. Kim, <strong>H. Oh</strong>, H-W. Yang, H. Kim, J-W. Lee, Y. H. Kim, S-Y. Jang*, J-W. Jang*, J. Ryu*",
        journal: "Nature Communications",
        year: "2022",
        volume: "13",
        pages: "5709",
        type: "co",
        link: "https://doi.org/10.1038/s41467-022-33290-y"
    },
    {
        title: "Cobalt polyoxometalate-derived CoWO4 oxygen-evolving catalysts for efficient electrochemical and photoelectrochemical water oxidation",
        authors: "Y. Han, K. Choi, <strong>H. Oh</strong>, C. Kim, D. Jeon, C. Lee, J. Lee, J. Ryu*",
        journal: "Journal of Catalysis",
        year: "2018",
        volume: "367",
        pages: "212-220",
        type: "co",
        link: "https://doi.org/10.1016/j.jcat.2018.09.006"
    },
    // Patents
    {
        title: "산소 유기하 PVC의 탈염소화 방법 및 짝지음 반응을 통한 탈염소화 PVC의 염소 활용 (Dechlorination of PVC using oxygen and utilization of PVC-derived chlorine through coupling reaction)",
        authors: "류정기, 전석현, <strong>오현명</strong>",
        journal: "대한민국 특허 등록 (KR Patent)",
        year: "2025",
        number: "10-2025-0025253",
        type: "patent"
    },
    {
        title: "마이크로웨이브를 이용한 연속 흐름 리그닌 해중합 기술 (Continuous Flow Lignin Depolymerization Using Microwave Irradiation)",
        authors: "류정기, 이인희, <strong>오현명</strong>",
        journal: "대한민국 특허 등록 (KR Patent)",
        year: "2025",
        number: "10-2025-0023424",
        type: "patent"
    },
    {
        title: "DMSO와 입자 크기 조절을 활용한 저온 산성용액 PET 해중합 기술 (Low-Temperature Acidic PET Depolymerization Using DMSO and Particle Size Control)",
        authors: "류정기, <strong>오현명</strong>",
        journal: "대한민국 특허 등록 (KR Patent)",
        year: "2024",
        number: "10-2024-0024179",
        type: "patent"
    },
    {
        title: "산수용액기반 폴리에틸렌 테레프탈레이트 해중합 전환을 통한 고부가가치화 및 에너지 활용 (High-Value Upcycling of PET via Aqueous Hydrolysis)",
        authors: "류정기, <strong>오현명</strong>",
        journal: "대한민국 특허 등록 (KR Patent)",
        year: "2022",
        number: "10-2022-0155674",
        type: "patent"
    },
    {
        title: "모듈식 미세유체 반응기에의한 연속 리그닌 분해 및 저전압 수소 생산 (Continuous Lignin Depolymerization and Low-Voltage Hydrogen Production Using a Modular Microfluidic Reactor)",
        authors: "류정기, <strong>오현명</strong>, 김동표, 임세준",
        journal: "대한민국 특허 등록 (KR Patent)",
        year: "2022",
        number: "10-2022-0085179",
        type: "patent"
    },
    {
        title: "코발트 폴리옥소메탈레이트로부터 기인한 CoWO4 물분해 촉매 합성과 증착법 (Synthesis and Deposition of CoWO₄ Water-Splitting Catalysts from Cobalt Polyoxometalates)",
        authors: "류정기, 한유진, <strong>오현명</strong>, 이철민, 전다솜",
        journal: "대한민국 특허 등록 (KR Patent)",
        year: "2018",
        number: "10-2018-0074568",
        type: "patent"
    }
];

const pubSearchInput = document.getElementById('pub-search');
const filterTabs = document.querySelectorAll('.filter-tab');
const pubListContainer = document.getElementById('pub-list-container');

let activeFilter = 'all';
let searchQuery = '';

function renderPublications() {
    if (!pubListContainer) return;
    
    pubListContainer.innerHTML = '';
    
    const filtered = publicationsDB.filter(item => {
        // Search filter
        const matchesSearch = item.title.toLowerCase().includes(searchQuery) ||
                             item.authors.toLowerCase().includes(searchQuery) ||
                             item.journal.toLowerCase().includes(searchQuery) ||
                             (item.number && item.number.includes(searchQuery));
        
        // Tab filter
        let matchesTab = false;
        if (activeFilter === 'all') matchesTab = true;
        else if (activeFilter === 'first') matchesTab = (item.type === 'first');
        else if (activeFilter === 'co') matchesTab = (item.type === 'co');
        else if (activeFilter === 'patent') matchesTab = (item.type === 'patent');
        
        return matchesSearch && matchesTab;
    });

    if (filtered.length === 0) {
        pubListContainer.innerHTML = `
            <div class="text-center text-muted" style="padding: 2rem; font-family: var(--font-mono); font-size: 0.85rem;">
                No matches found for "${searchQuery}" in filter mode: ${activeFilter.toUpperCase()}
            </div>
        `;
        return;
    }

    filtered.forEach(item => {
        const itemEl = document.createElement('div');
        itemEl.className = 'pub-item scroll-reveal active';
        
        const badgeClass = item.type === 'patent' ? 'badge-amber' : 
                           item.type === 'first' ? 'badge-blue' : 'badge-green';
                           
        const badgeLabel = item.type === 'patent' ? 'PATENT' : 
                           item.type === 'first' ? '1st AUTHOR' : 'CO-AUTHOR';

        const linkIcon = item.link && item.link !== '#' ? `<a href="${item.link}" target="_blank" class="text-blue" style="margin-left: 0.5rem; display: inline-flex; align-items: center;"><i data-lucide="external-link" style="width: 14px; height: 14px;"></i></a>` : '';

        itemEl.innerHTML = `
            <div class="pub-header">
                <h4 class="pub-title">${item.title} ${linkIcon}</h4>
                <span class="agent-badge ${badgeClass}">${badgeLabel}</span>
            </div>
            <p class="pub-authors">${item.authors}</p>
            <div class="pub-meta-row">
                <span class="pub-journal">${item.journal}</span>
                <span>${item.year}</span>
                ${item.volume ? `<span>Vol. ${item.volume} (${item.pages})</span>` : ''}
                ${item.number ? `<span>No. ${item.number}</span>` : ''}
            </div>
        `;
        pubListContainer.appendChild(itemEl);
    });

    // Recreate icons in the newly appended items
    lucide.createIcons();
}

// Set up Search Listener
if (pubSearchInput) {
    pubSearchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        renderPublications();
    });
}

// Set up Tab Listeners
filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        filterTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        activeFilter = tab.getAttribute('data-filter');
        renderPublications();
    });
});

// Initial Render
renderPublications();


// --- 4. Scroll Reveal Animations ---
const revealElements = document.querySelectorAll('.scroll-reveal');

const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
            // Once revealed, no need to track it anymore
            observer.unobserve(entry.target);
        }
    });
}, {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
});

revealElements.forEach(el => {
    revealObserver.observe(el);
});


// --- 5. Mobile Navbar Drawer Toggle ---
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const navLinks = document.querySelector('.nav-links');

if (mobileMenuBtn && navLinks) {
    mobileMenuBtn.addEventListener('click', () => {
        const isVisible = navLinks.style.display === 'flex';
        if (isVisible) {
            navLinks.style.display = 'none';
        } else {
            navLinks.style.display = 'flex';
            navLinks.style.flexDirection = 'column';
            navLinks.style.position = 'absolute';
            navLinks.style.top = '70px';
            navLinks.style.left = '0';
            navLinks.style.width = '100%';
            navLinks.style.background = 'rgba(7, 8, 10, 0.95)';
            navLinks.style.padding = '1.5rem';
            navLinks.style.borderBottom = '1px solid var(--border-color)';
            navLinks.style.gap = '1.25rem';
        }
    });
}
