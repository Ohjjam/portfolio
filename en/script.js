// Initialize Lucide Icons
lucide.createIcons();

// ============================================================
// 1. Subtle Molecule Background (light theme)
// ============================================================
const canvas = document.getElementById('physics-canvas');
const ctx = canvas.getContext('2d');

let width = canvas.width = window.innerWidth;
let height = canvas.height = window.innerHeight;

window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
});

const mouse = { x: -1000, y: -1000, radius: 140, active: false, isDown: false, targetNode: null };

window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
});
window.addEventListener('mouseleave', () => {
    mouse.x = -1000; mouse.y = -1000; mouse.active = false; mouse.isDown = false; mouse.targetNode = null;
});
window.addEventListener('mousedown', () => {
    mouse.isDown = true;
    let minDist = 32, target = null;
    nodes.forEach(node => {
        const dx = node.x - mouse.x, dy = node.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < minDist) { minDist = dist; target = node; }
    });
    if (target) { mouse.targetNode = target; target.pinned = true; }
});
window.addEventListener('mouseup', () => {
    mouse.isDown = false;
    if (mouse.targetNode) { mouse.targetNode.pinned = false; mouse.targetNode = null; }
});

// Theme colors per node type (light theme)
const TYPE_COLORS = {
    input:  { fill: 'rgba(37, 99, 235, 0.08)',  stroke: 'rgba(37, 99, 235, 0.45)' },
    method: { fill: 'rgba(124, 58, 237, 0.08)', stroke: 'rgba(124, 58, 237, 0.48)' },
    goal:   { fill: 'rgba(13, 148, 136, 0.08)', stroke: 'rgba(13, 148, 136, 0.48)' }
};

class Node {
    constructor(x, y, label, type) {
        this.x = x; this.y = y;
        this.vx = (Math.random() - 0.5) * 1.2;
        this.vy = (Math.random() - 0.5) * 1.2;
        ctx.font = "600 13px 'Outfit', 'Noto Sans KR', sans-serif";
        this.radius = Math.max(26, Math.min(48, ctx.measureText(label).width / 2 + 17));
        this.label = label;
        this.type = type;
        this.pinned = false;
    }
    update() {
        if (this.pinned) { this.x = mouse.x; this.y = mouse.y; return; }
        this.vy -= 0.004;            // gentle upward drift
        this.vx *= 0.985; this.vy *= 0.985;
        this.vx += (Math.random() - 0.5) * 0.08;
        this.vy += (Math.random() - 0.5) * 0.08;
        this.x += this.vx; this.y += this.vy;

        if (mouse.active && !mouse.isDown) {
            const dx = this.x - mouse.x, dy = this.y - mouse.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < mouse.radius) {
                const force = (mouse.radius - dist) / mouse.radius;
                this.vx += (dx / dist) * force * 0.35;
                this.vy += (dy / dist) * force * 0.35;
            }
        }
        if (this.x < this.radius) { this.x = this.radius; this.vx *= -0.8; }
        if (this.x > width - this.radius) { this.x = width - this.radius; this.vx *= -0.8; }
        if (this.y < this.radius) { this.y = this.radius; this.vy *= -0.8; }
        if (this.y > height - this.radius) { this.y = height - this.radius; this.vy *= -0.8; }
    }
    draw() {
        const c = TYPE_COLORS[this.type] || TYPE_COLORS.input;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = c.fill;
        ctx.strokeStyle = c.stroke;
        ctx.lineWidth = 1.4;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.font = "600 13px 'Outfit', 'Noto Sans KR', sans-serif";
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.label, this.x, this.y);
    }
}

class Link {
    constructor(n1, n2, length = 120) { this.n1 = n1; this.n2 = n2; this.length = length; }
    update() {
        const dx = this.n2.x - this.n1.x, dy = this.n2.y - this.n1.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist === 0) return;
        const diff = this.length - dist;
        const percent = (diff / dist) * 0.02;
        const ox = dx * percent, oy = dy * percent;
        if (!this.n1.pinned) { this.n1.x -= ox; this.n1.y -= oy; }
        if (!this.n2.pinned) { this.n2.x += ox; this.n2.y += oy; }
    }
    draw() {
        ctx.beginPath();
        ctx.moveTo(this.n1.x, this.n1.y);
        ctx.lineTo(this.n2.x, this.n2.y);
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}

const nodes = [];
const links = [];
const concepts = [
    { text: 'Biomass',  type: 'input'  },
    { text: 'Plastic',  type: 'input'  },
    { text: 'Catalyst', type: 'method' },
    { text: 'POM',      type: 'method' },
    { text: 'Photo',    type: 'method' },
    { text: 'Electrochem', type: 'method' },
    { text: 'H₂',       type: 'goal'   },
    { text: 'Recycle',  type: 'goal'   },
    { text: 'Net Zero',  type: 'goal'   }
];
const nodeByName = {};
concepts.forEach((c) => {
    const rx = Math.random() * (width - 260) + 130;
    const ry = Math.random() * (height - 260) + 130;
    const n = new Node(rx, ry, c.text, c.type);
    nodes.push(n);
    nodeByName[c.text] = n;
});
// Organic, meaningful links between research concepts
const conceptLinks = [
    ['Biomass', 'Catalyst'], ['Biomass', 'Electrochem'], ['Biomass', 'H₂'],
    ['Plastic', 'Recycle'], ['Plastic', 'POM'], ['Plastic', 'Catalyst'],
    ['POM', 'Catalyst'], ['POM', 'Electrochem'], ['Catalyst', 'Photo'],
    ['Electrochem', 'H₂'], ['Photo', 'H₂'],
    ['Catalyst', 'Recycle'], ['Recycle', 'Net Zero'],
    ['H₂', 'Net Zero'], ['Electrochem', 'Net Zero'], ['Biomass', 'Plastic']
];
conceptLinks.forEach((pair) => {
    const a = nodeByName[pair[0]], b = nodeByName[pair[1]];
    if (a && b) links.push(new Link(a, b, Math.random() * 60 + 120));
});

function animate() {
    // Light gradient background (keeps page bright even where sections are transparent)
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#f5f8fc');
    grad.addColorStop(1, '#eaf0f9');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Faint grid
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.035)';
    ctx.lineWidth = 1;
    const gridSize = 84;
    for (let x = 0; x < width; x += gridSize) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
    for (let y = 0; y < height; y += gridSize) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }

    links.forEach(l => { l.update(); l.draw(); });
    nodes.forEach(n => { n.update(); n.draw(); });
    requestAnimationFrame(animate);
}
animate();

// ============================================================
// 2. Publications & Patents Database
// ============================================================
const publicationsDB = [
    {
        title: "Solvent-free mechanochemical energy extraction from biomass for hydrogen generation",
        authors: "<strong>H. Oh</strong>, Y. Choi, I. Lee, J. Ryu*",
        journal: "In preparation", year: "2026", type: "first", link: "#"
    },
    {
        title: "Electrochemical Dechlorination of Polyvinyl Chloride Mediated by Superoxide Radical Anions",
        authors: "<strong>H. Oh†</strong>, S. Jun†, K. Kim, J. Lee, I. Lee, J. Ryu*",
        journal: "Submitted", year: "2026", type: "first", link: "#"
    },
    {
        title: "Photothermal Hydrogenolysis of Polyethylene Terephthalate",
        authors: "Y. Choi†, I. Lee†, S. Choi, S. Park, <strong>H. Oh*</strong>, J. Ryu*",
        journal: "In preparation (co-corresponding author)", year: "2026", type: "first", link: "#"
    },
    {
        title: "Mild hydrolysis of PET and electrochemical energy recovery via multifunctional polyoxometalate catalysts",
        authors: "<strong>H. Oh</strong>, Y. C. Lee, I. Lee, Y. Choi, J. Kim, H. Kim, K. M. Kim, Y. Jo, K. An, T. H. Oh*, J. Ryu*",
        journal: "Green Chemistry", year: "2026", volume: "28", pages: "3573-3583",
        type: "first", link: "https://doi.org/10.1039/D5GC04677G"
    },
    {
        title: "Modular flow reactors for valorization of kraft lignin and low-voltage hydrogen production",
        authors: "S-J. Yim†, <strong>H. Oh†</strong>, Y. Choi, G-N. Ahn, C-H. Park, Y. H. Kim, J. Ryu*, D-P. Kim*",
        journal: "Advanced Science", year: "2022", volume: "9", pages: "2204170",
        type: "first", link: "https://doi.org/10.1002/advs.202204170"
    },
    {
        title: "Phosphomolybdic acid as a catalyst for oxidative valorization of biomass and its application as an alternative electron source",
        authors: "<strong>H. Oh†</strong>, Y. Choi†, C. Shin, T. V. T. Nguyen, Y. Han, H. Kim, Y. H. Kim, J-W. Lee, J-W. Jang, J. Ryu*",
        journal: "ACS Catalysis", year: "2020", volume: "10", pages: "2060-2068",
        type: "first", link: "https://doi.org/10.1021/acscatal.9b04099"
    },
    {
        title: "Bias-free solar hydrogen production at 19.8 mA cm⁻² using perovskite photocathode and lignocellulosic biomass",
        authors: "Y. Choi†, R. Mehrotra†, S-H. Lee†, T. V. T. Nguyen, I. Lee, J. Kim, <strong>H. Oh</strong>, H-W. Yang, H. Kim, J-W. Lee, Y. H. Kim, S-Y. Jang*, J-W. Jang*, J. Ryu*",
        journal: "Nature Communications", year: "2022", volume: "13", pages: "5709",
        type: "co", link: "https://doi.org/10.1038/s41467-022-33290-y"
    },
    {
        title: "Cobalt polyoxometalate-derived CoWO₄ oxygen-evolving catalysts for efficient electrochemical and photoelectrochemical water oxidation",
        authors: "Y. Han, K. Choi, <strong>H. Oh</strong>, C. Kim, D. Jeon, C. Lee, J. Lee, J. Ryu*",
        journal: "Journal of Catalysis", year: "2018", volume: "367", pages: "212-220",
        type: "co", link: "https://doi.org/10.1016/j.jcat.2018.09.006"
    },
    // ---- Patents and patent applications ----
    {
        title: "Photothermal Hydrogenolysis of Polyethylene Terephthalate (PET) Using a Silicon-Based Catalyst",
        authors: "<strong>H. Oh</strong> et al.",
        journal: "Korean Patent Application · Filed Jun. 11, 2026", year: "2026", number: "10-2026-0106650", type: "patent"
    },
    {
        title: "Continuous-Flow Lignin Depolymerization Using Microwave Irradiation",
        authors: "J. Ryu, I. Lee, <strong>H. Oh</strong>",
        journal: "Korean Patent Application · Filed Feb. 23, 2026", year: "2026", number: "10-2026-0033124", type: "patent"
    },
    {
        title: "Dechlorination of Polyvinyl Chloride Using Oxygen and a Gas-Diffusion Electrode",
        authors: "J. Ryu, S. Jun, <strong>H. Oh</strong>",
        journal: "Korean Patent Application · Filed Aug. 18, 2025", year: "2025", number: "10-2025-0114313", type: "patent"
    },
    {
        title: "Continuous-Flow Lignin Depolymerization Using Microwave Irradiation",
        authors: "J. Ryu, I. Lee, <strong>H. Oh</strong>",
        journal: "Korean Patent Application · Filed Feb. 24, 2025", year: "2025", number: "10-2025-0023424", type: "patent"
    },
    {
        title: "Depolymerization Method of Polyethylene Terephthalate and Depolymerization System of Polyethylene Terephthalate",
        authors: "J. Ryu, <strong>H. Oh</strong>",
        journal: "Korean Patent Application · Filed May 8, 2024", year: "2024", number: "10-2024-0060342", type: "patent"
    },
    {
        title: "Method for Depolymerizing Polyethylene Terephthalate and Its Application",
        authors: "J. Ryu, <strong>H. Oh</strong>",
        journal: "Korean Patent · Registered Sep. 30, 2024", year: "2022", number: "10-2713631 (App. 10-2022-0155674)", type: "patent"
    },
    {
        title: "Integrated System for Continuous-Flow Lignin Decomposition and Low-Voltage Hydrogen Production",
        authors: "J. Ryu, <strong>H. Oh</strong>, D.-P. Kim, S.-J. Yim",
        journal: "Korean Patent · Registered Apr. 21, 2025", year: "2022", number: "10-2800138 (App. 10-2022-0085179)", type: "patent"
    },
    {
        title: "Method for Producing Hydrogen Using a Reduction of Phosphomolybdic Acid and System for Producing Hydrogen",
        authors: "J. Ryu, <strong>H. Oh</strong>, Y. Han, Y. Choi, H. Kim",
        journal: "Korean Patent Application · Abandoned after rejection", year: "2019", number: "10-2019-0174875", type: "patent"
    },
    {
        title: "Highly Efficient Water-Oxidation Catalysts, Its Manufacturing Method and Photoelectrode",
        authors: "J. Ryu, Y. Han, <strong>H. Oh</strong>, C. Lee, D. Jeon",
        journal: "Korean Patent · Registered Aug. 7, 2020", year: "2018", number: "10-2144409 (App. 10-2018-0074568)", type: "patent"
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
        const matchesSearch = item.title.toLowerCase().includes(searchQuery) ||
                              item.authors.toLowerCase().includes(searchQuery) ||
                              item.journal.toLowerCase().includes(searchQuery) ||
                              (item.number && item.number.includes(searchQuery));
        let matchesTab = activeFilter === 'all' ||
                         (activeFilter === 'first' && item.type === 'first') ||
                         (activeFilter === 'co' && item.type === 'co') ||
                         (activeFilter === 'patent' && item.type === 'patent');
        return matchesSearch && matchesTab;
    });

    if (filtered.length === 0) {
        pubListContainer.innerHTML = `<div class="text-center text-muted" style="padding:2rem;font-family:var(--font-mono);font-size:.85rem;">No results — "${searchQuery}" (${activeFilter.toUpperCase()})</div>`;
        return;
    }

    filtered.forEach(item => {
        const itemEl = document.createElement('div');
        itemEl.className = 'pub-item scroll-reveal active';
        const badgeClass = item.type === 'patent' ? 'badge-amber' : item.type === 'first' ? 'badge-blue' : 'badge-green';
        const badgeLabel = item.type === 'patent' ? 'PATENT' : item.type === 'first' ? '1ST / CORR.' : 'CO-AUTHOR';
        const linkIcon = item.link && item.link !== '#'
            ? `<a href="${item.link}" target="_blank" rel="noopener" class="text-blue" aria-label="open article"><i data-lucide="external-link" style="width:15px;height:15px;"></i></a>`
            : '';
        itemEl.innerHTML = `
            <div class="pub-header">
                <h4 class="pub-title">${item.title} ${linkIcon}</h4>
                <span class="agent-badge ${badgeClass}">${badgeLabel}</span>
            </div>
            <p class="pub-authors">${item.authors}</p>
            <div class="pub-meta-row">
                <span class="pub-journal">${item.journal}</span>
                <span>${item.year}</span>
                ${item.volume ? `<span>Vol. ${item.volume}, ${item.pages}</span>` : ''}
                ${item.number ? `<span>No. ${item.number}</span>` : ''}
            </div>`;
        pubListContainer.appendChild(itemEl);
    });
    lucide.createIcons();
}

if (pubSearchInput) {
    pubSearchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        renderPublications();
    });
}
filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        filterTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        activeFilter = tab.getAttribute('data-filter');
        renderPublications();
    });
});
renderPublications();

// ============================================================
// 3. Conference Presentations
// ============================================================
const conferences = [
    { title: "Electrochemical energy recovery and green hydrogen production coupled with chemical recycling of PET waste", meta: "KECS Fall Meeting, Korea · 2025" },
    { title: "Multifunctional polyoxometalate catalyst enables mild PET hydrolysis and electro-energy recovery", meta: "KIChE Spring Meeting, Korea · 2024" },
    { title: "Modular flow systems for continuous depolymerization and valorization of lignin for sustainable hydrogen and chemical production", meta: "KIChE Fall Meeting, Busan · 2023" },
    { title: "Continuous lignin valorization and low-voltage hydrogen production via modular microfluidic reactors", meta: "KCS Spring Meeting, Jeju · 2022" },
    { title: "Hydrogen production through efficient electron extraction from biomass depolymerization using phosphomolybdic acid", meta: "KIChE Fall Meeting, Gyeongju · 2022" },
    { title: "Hydrogen production via efficient electron extraction from biomass depolymerization using phosphomolybdic acid", meta: "KIChE Spring Meeting, Busan · 2021" },
    { title: "CoWO₄-based oxygen evolution catalysts for electrochemical and photoelectrochemical water splitting", meta: "KIChE Spring Meeting, Jeju · 2019" },
    { title: "Electrochemical Oxidation of Biomass for Solar Fuel Production", meta: "4th Int'l Conf. on Bioinspired & Biobased Chemistry & Materials, Nice, France · 2018" }
];
const confList = document.getElementById('conf-list');
if (confList) {
    conferences.forEach(c => {
        const li = document.createElement('li');
        li.innerHTML = `<div class="conf-title">${c.title}</div><div class="conf-meta">${c.meta}</div>`;
        confList.appendChild(li);
    });
}

// ============================================================
// 4. Scroll Reveal
// ============================================================
const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
document.querySelectorAll('.scroll-reveal').forEach(el => revealObserver.observe(el));

// ============================================================
// 5. Mobile Nav Toggle
// ============================================================
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const navLinks = document.getElementById('nav-links');
if (mobileMenuBtn && navLinks) {
    mobileMenuBtn.addEventListener('click', () => {
        const isOpen = navLinks.style.display === 'flex';
        if (isOpen) {
            navLinks.style.display = '';
        } else {
            Object.assign(navLinks.style, {
                display: 'flex', flexDirection: 'column', position: 'absolute',
                top: '64px', left: '0', width: '100%', background: 'rgba(255,255,255,0.98)',
                padding: '1.25rem 1.5rem', borderBottom: '1px solid var(--border)', gap: '1rem',
                boxShadow: 'var(--shadow-md)'
            });
        }
    });
    navLinks.querySelectorAll('.nav-link').forEach(l => l.addEventListener('click', () => {
        if (window.innerWidth <= 760) navLinks.style.display = '';
    }));
}
