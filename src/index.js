#!/usr/bin/env node

const renderer = require('./core/Renderer.js');
const theme = require('./core/Theme.js');
const input = require('./core/Input.js');
const anim = require('./core/Animation.js');
const data = require('./data.js');
const assets = require('./assets.js');

let openLib;
try { openLib = require('open'); } catch (e) { openLib = async () => {}; }
let clipboardy;
try { clipboardy = require('clipboardy'); } catch (e) { clipboardy = { writeSync: () => {} }; }

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const startTime = Date.now();

const state = {
  menu: ['About', 'Skills', 'Projects', 'Now', 'Timeline', 'Achievements', 'Website', 'Connect', 'CV'],
  menuIndex: 0,
  projectIndex: 0,
  connectIndex: 0,
  labIndex: 0,
  stars: [],
  shootingStar: null,
  booting: true,
  showPopup: false,
  isSecretLab: false,
  message: null,
  messageTimer: null
};

// If theme default is specified in config, apply it
if (data.theme && data.theme.default) {
  const tIdx = theme.themes.findIndex(t => t.name.toLowerCase() === data.theme.default.toLowerCase());
  if (tIdx !== -1) theme.currentIndex = tIdx;
}

function showMessage(msg) {
  state.message = msg;
  if (state.messageTimer) clearTimeout(state.messageTimer);
  state.messageTimer = setTimeout(() => {
    state.message = null;
    updateFrame();
  }, 2000);
  updateFrame();
}

function getUptimeString() {
  const diff = Math.floor((Date.now() - startTime) / 1000);
  const m = String(Math.floor(diff / 60)).padStart(2, '0');
  const s = String(diff % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function getClockString() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  const s = String(now.getSeconds()).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

// ═══════════════════════════════════════════════════════════════
// BACKGROUND STARS
// ═══════════════════════════════════════════════════════════════

function initStars() {
  state.stars = [];
  const numStars = 45; // Increased to ~45 static stars
  
  for (let i = 0; i < numStars; i++) {
    let x, y;
    if (Math.random() > 0.5) {
      x = Math.random() > 0.5 ? Math.floor(Math.random() * (renderer.width * 0.15)) : Math.floor(renderer.width * 0.85 + Math.random() * (renderer.width * 0.15));
      y = Math.floor(Math.random() * renderer.height);
    } else {
      x = Math.floor(Math.random() * renderer.width);
      y = Math.random() > 0.5 ? Math.floor(Math.random() * (renderer.height * 0.2)) : Math.floor(renderer.height * 0.8 + Math.random() * (renderer.height * 0.2));
    }
    x = Math.max(0, Math.min(x, renderer.width - 1));
    y = Math.max(0, Math.min(y, renderer.height - 1));

    state.stars.push({
      x, y, charIdx: Math.floor(Math.random() * assets.stars.length)
    });
  }
}

function spawnShootingStar() {
  if (state.shootingStar === null && Math.random() > 0.95) { // Occasional spawn
    state.shootingStar = {
      x: renderer.width - 1,
      y: Math.floor(Math.random() * (renderer.height * 0.5)),
      length: Math.floor(Math.random() * 4) + 4
    };
  }
}

function drawBackground() {
  const currentTheme = theme.current;
  
  if (anim.frame % 5 === 0) {
    state.stars.forEach(s => {
      if (Math.random() > 0.7) {
        s.charIdx = (s.charIdx + 1) % assets.stars.length;
      }
    });
  }

  // Shooting star logic
  if (anim.frame % 2 === 0) {
    if (state.shootingStar) {
      state.shootingStar.x -= 3;
      state.shootingStar.y += 1;
      if (state.shootingStar.x < 0 || state.shootingStar.y >= renderer.height) {
        state.shootingStar = null;
      }
    } else {
      spawnShootingStar();
    }
  }

  state.stars.forEach(s => {
    renderer.drawText(s.x, s.y, assets.stars[s.charIdx], currentTheme.dim);
  });

  if (state.shootingStar) {
    for (let i=0; i<state.shootingStar.length; i++) {
      let sx = state.shootingStar.x + i;
      let sy = state.shootingStar.y - Math.floor(i/3);
      renderer.drawText(sx, sy, i===0 ? '●' : '—', currentTheme.highlight);
    }
  }

  const margin = renderer.width - (renderer.getStartX() + renderer.getUsableWidth());
  if (margin >= 12) {
    assets.pluto.forEach((line, i) => {
      renderer.drawText(renderer.width - 12, 1 + i, line, assets.colors.purple);
    });
  }
}

// ═══════════════════════════════════════════════════════════════
// UI COMPONENTS
// ═══════════════════════════════════════════════════════════════

function drawHeader(startX, width) {
  const currentTheme = theme.current;
  
  // Left: Clock | Uptime
  const clockStr = `${getClockString()} | Uptime: ${getUptimeString()}`;
  renderer.drawText(startX, 0, clockStr, currentTheme.dim);

  // Right: Counters
  const projectsCount = data.projects ? data.projects.length : 0;
  const skillsCount = data.skills ? data.skills.length : 0;
  const countStr = `Projects: ${projectsCount} | Skills: ${skillsCount} | Status: Active`;
  renderer.drawText(startX + width - countStr.length, 0, countStr, currentTheme.dim);
}

function drawBanner(startX, startY, width) {
  const currentTheme = theme.current;
  const bannerWidth = assets.banner[0].length;
  const x = startX + Math.max(0, Math.floor((width - bannerWidth) / 2));
  
  assets.banner.forEach((line, i) => {
    if (i === assets.banner.length - 1) {
      // Last line is "PRAJAPATI" border block
      renderer.drawText(x, startY + i, line, currentTheme.secondary);
    } else {
      // "RUDRA" is solid Magenta
      renderer.drawText(x, startY + i, line, currentTheme.primary);
    }
  });
}

function drawLeftPanel(x, y, w, h) {
  const currentTheme = theme.current;
  for(let i=0; i<h; i++) renderer.drawText(x, y+i, ' '.repeat(w));
  renderer.drawBox(x, y, w, h, currentTheme.primary);
  
  let curY = y + 1;
  const pWidth = 18; 
  const pX = x + Math.floor((w - pWidth) / 2);
  let pLinesDrawn = 0;
  const reservedLines = 14; 
  const maxPortraitH = Math.min(assets.portrait.length, Math.max(3, h - reservedLines));

  assets.portrait.forEach(line => {
    if (curY < y + h - 1 && pLinesDrawn < maxPortraitH) { 
      renderer.drawText(pX, curY, line, currentTheme.primary);
      curY++;
      pLinesDrawn++;
    }
  });

  curY++;

  if (curY < y + h - 1) {
    renderer.drawText(x + 2, curY++, "Status", currentTheme.secondary);
    data.status.forEach(st => {
      if (curY < y + h - 1) {
        const stStr = `● ${st}`.padEnd(w-4).substring(0, w-4);
        renderer.drawText(x + 2, curY++, stStr, currentTheme.text);
      }
    });
  }

  curY++;

  if (curY < y + h - 1) {
    state.menu.forEach((item, idx) => {
      if (curY < y + h - 1) {
        if (!state.isSecretLab && idx === state.menuIndex) {
          renderer.drawText(x + 2, curY++, `▶ ${item}`.padEnd(w-4), currentTheme.highlight);
        } else {
          renderer.drawText(x + 4, curY++, item.padEnd(w-6), currentTheme.dim);
        }
      }
    });
    
    // Add Secret LAB rendering logic if active
    if (state.isSecretLab && curY < y + h - 1) {
      renderer.drawText(x + 2, curY++, `▶ LAB`.padEnd(w-4), currentTheme.highlight);
    }
  }
}

function drawRightPanel(x, y, w, h) {
  const currentTheme = theme.current;
  for(let i=0; i<h; i++) renderer.drawText(x, y+i, ' '.repeat(w));
  renderer.drawBox(x, y, w, h, currentTheme.secondary);

  const page = state.isSecretLab ? 'LAB' : state.menu[state.menuIndex];
  const title = ` ${page.toUpperCase()} `;
  renderer.drawText(x + Math.floor((w - title.length)/2), y, title, currentTheme.highlight);

  const innerX = x + 2;
  const innerW = w - 4;
  let curY = y + 2;

  if (page === 'About') {
    renderer.drawText(innerX, curY++, `  ${data.name} ${data.surname}`, currentTheme.primary);
    renderer.drawText(innerX, curY++, `  ${data.title}`, currentTheme.secondary);
    curY++;
    renderer.drawText(innerX, curY++, `  Location: ${data.location}`, currentTheme.highlight);
    renderer.drawText(innerX, curY++, `  Fun Fact: ${data.funFact}`, currentTheme.accent);
    curY++;
    data.about.forEach(l => {
      if (curY > y + h - 2) return;
      renderer.drawText(innerX, curY++, l.padEnd(innerW), currentTheme.text);
    });
  }
  else if (page === 'Skills') {
    data.skills.forEach(skill => {
      if (curY > y + h - 3) return;
      renderer.drawText(innerX, curY++, skill.name, currentTheme.text);
      
      const barW = innerW - 6; 
      const targetFilled = Math.floor((skill.level / 100) * barW);
      const curFilled = Math.min(targetFilled, Math.floor(targetFilled * (Math.min(anim.frame, 10) / 10)));
      
      const bar = '█'.repeat(curFilled) + '░'.repeat(Math.max(0, barW - curFilled));
      renderer.drawText(innerX, curY, bar, currentTheme.primary);
      renderer.drawText(innerX + barW + 1, curY++, `${skill.level}%`, currentTheme.highlight);
      curY++;
    });
  } 
  else if (page === 'Projects') {
    if (state.showPopup) {
      const p = data.projects[state.projectIndex];
      const pw = Math.min(60, innerW);
      const ph = 14;
      const px = innerX + Math.floor((innerW - pw)/2);
      const py = curY + 2;
      
      for(let i=0; i<ph; i++) renderer.drawText(px, py+i, ' '.repeat(pw));
      renderer.drawBox(px, py, pw, ph, currentTheme.highlight);
      
      renderer.drawText(px + 2, py + 2, p.name, currentTheme.primary);
      renderer.drawText(px + 2, py + 4, p.description, currentTheme.text);
      renderer.drawText(px + 2, py + 6, `Status: ${p.status}`, currentTheme.secondary);
      if (p.tech) {
        renderer.drawText(px + 2, py + 7, `Tech:   ${p.tech.join(', ')}`, currentTheme.dim);
      }
      if (p.image) {
        renderer.drawText(px + 2, py + 9, `[IMAGE: ${p.image}]`, currentTheme.dim);
      }
      renderer.drawText(px + 2, py + 11, `[ESC] Close`, currentTheme.accent);
    } else {
      data.projects.forEach((p, idx) => {
        if (curY > y + h - 8) return;
        const isSelected = idx === state.projectIndex;
        const borderColor = isSelected ? currentTheme.highlight : currentTheme.accent;
        
        renderer.drawText(innerX, curY, `╔${'═'.repeat(innerW-2)}╗`, borderColor);
        renderer.drawText(innerX, curY+1, `║ ${p.name.padEnd(innerW-4).substring(0,innerW-4)} ║`, currentTheme.primary);
        renderer.drawText(innerX, curY+2, `║ ${p.description.padEnd(innerW-4).substring(0,innerW-4)} ║`, currentTheme.text);
        
        let statStr = p.status || 'N/A';
        renderer.drawText(innerX, curY+3, `║ Status : ${statStr.padEnd(innerW-13).substring(0,innerW-13)} ║`, currentTheme.secondary);
        
        const enterHint = isSelected ? '[ENTER] Details' : '';
        renderer.drawText(innerX, curY+4, `║ ${enterHint.padEnd(innerW-4).substring(0,innerW-4)} ║`, isSelected ? currentTheme.highlight : currentTheme.dim);
        renderer.drawText(innerX, curY+5, `╚${'═'.repeat(innerW-2)}╝`, borderColor);
        curY += 7;
      });
    }
  }
  else if (page === 'Now' && data.now) {
    const sections = [
      { title: 'Building', items: data.now.building, color: currentTheme.primary },
      { title: 'Learning', items: data.now.learning, color: currentTheme.secondary },
      { title: 'Exploring', items: data.now.exploring, color: currentTheme.accent }
    ];
    
    sections.forEach(sec => {
      if (curY > y + h - 4) return;
      renderer.drawText(innerX, curY++, `  ${sec.title}:`, sec.color);
      sec.items.forEach(item => {
        if (curY > y + h - 2) return;
        renderer.drawText(innerX, curY++, `    • ${item}`, currentTheme.text);
      });
      curY++;
    });
  }
  else if (page === 'Timeline' && data.timeline) {
    data.timeline.forEach((item, idx) => {
      if (curY > y + h - 4) return;
      // Draw timeline node
      renderer.drawText(innerX + 2, curY, `[${item.year}]`, currentTheme.highlight);
      renderer.drawText(innerX + 10, curY, `━ ${item.event}`, currentTheme.text);
      curY++;
      // Draw connecting line if not last
      if (idx < data.timeline.length - 1 && curY < y + h - 2) {
        renderer.drawText(innerX + 5, curY++, `│`, currentTheme.dim);
      }
    });
  }
  else if (page === 'Achievements' && data.achievements) {
    data.achievements.forEach(ach => {
      if (curY > y + h - 2) return;
      renderer.drawText(innerX + 2, curY++, `★ ${ach}`, currentTheme.highlight);
      curY++;
    });
  }
  else if (page === 'LAB' && data.lab) {
    renderer.drawText(innerX + 2, curY++, `  CLASSIFIED EXPERIMENTS`, assets.colors.purple);
    curY++;
    data.lab.forEach((item, idx) => {
      if (curY > y + h - 2) return;
      const isSelected = idx === state.labIndex;
      const prefix = isSelected ? '>>' : '  ';
      renderer.drawText(innerX + 2, curY++, `${prefix} ${item}`, isSelected ? currentTheme.highlight : currentTheme.dim);
    });
    if (curY < y + h - 2) {
      curY++;
      renderer.drawText(innerX + 2, curY, `Use [←/→] to browse.`, currentTheme.dim);
    }
  }
  else if (page === 'Website') {
    const boxW = Math.min(innerW, 40);
    const boxH = 8;
    const boxX = innerX + Math.floor((innerW - boxW) / 2);
    const boxY = curY + 2;

    for(let i=0; i<boxH; i++) renderer.drawText(boxX, boxY+i, ' '.repeat(boxW));
    renderer.drawBox(boxX, boxY, boxW, boxH, currentTheme.highlight);

    renderer.drawText(boxX + 2, boxY + 2, "Personal Website", currentTheme.primary);
    const siteUrl = data.website || "No website available";
    renderer.drawText(boxX + 2, boxY + 4, siteUrl, currentTheme.text);
    renderer.drawText(boxX + 2, boxY + 6, "[ENTER] Open In Browser", currentTheme.secondary);
  }
  else if (page === 'Connect') {
    const keys = Object.keys(data.seo || {});
    curY++;
    keys.forEach((key, idx) => {
      if (curY > y + h - 4) return;
      const isSelected = idx === state.connectIndex;
      const icon = isSelected ? currentTheme.highlight('▶') : ' ';
      
      renderer.drawText(innerX, curY++, `  ${icon} ${key.toUpperCase()}`, isSelected ? currentTheme.highlight : currentTheme.text);
      renderer.drawText(innerX, curY++, `      ${data.seo[key]}`, currentTheme.dim);
      curY++;
    });

    if (keys.length > 0 && curY < y + h - 2) {
      renderer.drawText(innerX, curY++, `  [ENTER] Open    [C] Copy URL`, currentTheme.secondary);
    }
  }
  else if (page === 'CV') {
    curY++;
    renderer.drawText(innerX, curY++, `  Curriculum Vitae`, currentTheme.primary);
    curY++;
    if (data.cv && data.cv.url) {
      renderer.drawText(innerX, curY++, `  URL: ${data.cv.url}`, currentTheme.text);
      curY++;
      renderer.drawText(innerX, curY++, `  [ENTER] Open CV In Browser`, currentTheme.highlight);
    } else {
      renderer.drawText(innerX, curY++, `  No CV link configured.`, currentTheme.dim);
    }
  }
}

// ═══════════════════════════════════════════════════════════════
// BOOT SEQUENCE & RENDER LOOP
// ═══════════════════════════════════════════════════════════════

async function runBootSequence() {
  renderer.clearScreen();
  
  const msg = "RUDRA TERMINAL OS v2";
  const startX = Math.floor((renderer.width - msg.length) / 2);
  let startY = Math.floor(renderer.height / 2) - 3;
  
  renderer.drawText(startX, startY, msg, theme.current.highlight);
  renderer.render();
  await sleep(400);

  const steps = [
    'Initializing AI Core...',
    'Initializing Hardware Core...',
    'Initializing Creativity Engine...'
  ];

  for (const step of steps) {
    startY++;
    renderer.drawText(startX, startY, step, theme.current.secondary);
    renderer.render();
    await sleep(250);
  }

  startY += 2;
  renderer.drawText(startX, startY, "System Ready.", theme.current.primary);
  renderer.render();
  await sleep(400);
  
  state.booting = false;
  initStars();
  anim.start();
}

function updateFrame() {
  if (state.booting) return;
  renderer.clearBuffer();
  
  drawBackground();

  // 90% usable width
  let usableW = Math.max(80, Math.floor(renderer.width * 0.90));
  if (usableW > renderer.width) usableW = renderer.width;

  const leftW = 26;
  let rightW = usableW - leftW;
  if (renderer.width > 100 && rightW < 60) rightW = 60;
  if (leftW + rightW > renderer.width) rightW = renderer.width - leftW;
  
  const total = leftW + rightW;
  const startX = Math.floor((renderer.width - total) / 2);
  
  drawHeader(startX, usableW);

  const bannerHeight = 8;
  drawBanner(startX, 1, usableW);

  const commandBarHeight = 2;
  const commandY = renderer.height - commandBarHeight;
  
  const contentY = bannerHeight + 1;
  const contentH = Math.max(5, commandY - contentY);

  drawLeftPanel(startX, contentY, leftW, contentH);
  drawRightPanel(startX + leftW, contentY, rightW, contentH);

  const hints = `[↑/↓] Menu  [←/→] Move  [TAB] Theme  [?] LAB  [ESC] Focus  [CTRL+C] Quit`;
  const hintX = Math.max(0, Math.floor((renderer.width - hints.length)/2));
  renderer.drawText(hintX, commandY + 1, hints, theme.current.dim);

  // Version Footer
  const version = data.cli ? `${data.cli.package} v${data.cli.version}` : 'rudraa-cli v2.0.0';
  renderer.drawText(renderer.width - version.length - 2, commandY, version, theme.current.secondary);

  // Flash Messages
  if (state.message) {
    renderer.drawText(Math.floor((renderer.width - state.message.length)/2), commandY, state.message, theme.current.highlight);
  }

  renderer.render();
}

// ═══════════════════════════════════════════════════════════════
// EVENT LISTENERS
// ═══════════════════════════════════════════════════════════════

process.stdout.on('resize', () => {
  if (!state.booting) {
    initStars();
    updateFrame();
  }
});

anim.on('tick', () => {
  updateFrame();
});

input.on('key', (name, key, sequence) => {
  if (state.booting) return;

  const page = state.isSecretLab ? 'LAB' : state.menu[state.menuIndex];

  // Global Sidebar Navigation Override
  if (name === 'up') {
    state.isSecretLab = false;
    state.showPopup = false;
    state.menuIndex = (state.menuIndex - 1 + state.menu.length) % state.menu.length;
    anim.frame = 0; 
    updateFrame();
    return;
  } 
  
  if (name === 'down') {
    state.isSecretLab = false;
    state.showPopup = false;
    state.menuIndex = (state.menuIndex + 1) % state.menu.length;
    anim.frame = 0;
    updateFrame();
    return;
  }

  // Escape explicitly resets focus to sidebar
  if (name === 'escape') {
    state.showPopup = false;
    state.isSecretLab = false;
    updateFrame();
    return;
  }

  // Secret LAB Page trigger
  if (name === '?' || (key && key.name === 'h')) {
    if (!state.isSecretLab && data.lab) {
      state.isSecretLab = true;
      state.labIndex = 0;
      updateFrame();
    }
    return;
  }

  // Internal Page Navigation (Left/Right)
  if (name === 'left') {
    if (page === 'Projects' && !state.showPopup) {
      state.projectIndex = (state.projectIndex - 1 + data.projects.length) % data.projects.length;
      updateFrame();
    } else if (page === 'Connect') {
      const keys = Object.keys(data.seo || {});
      state.connectIndex = (state.connectIndex - 1 + keys.length) % keys.length;
      updateFrame();
    } else if (page === 'LAB') {
      state.labIndex = (state.labIndex - 1 + data.lab.length) % data.lab.length;
      updateFrame();
    }
    return;
  }

  if (name === 'right') {
    if (page === 'Projects' && !state.showPopup) {
      state.projectIndex = (state.projectIndex + 1) % data.projects.length;
      updateFrame();
    } else if (page === 'Connect') {
      const keys = Object.keys(data.seo || {});
      state.connectIndex = (state.connectIndex + 1) % keys.length;
      updateFrame();
    } else if (page === 'LAB') {
      state.labIndex = (state.labIndex + 1) % data.lab.length;
      updateFrame();
    }
    return;
  }

  if (name === 'tab') {
    theme.next();
    updateFrame();
    return;
  } 
  
  if (name === 'return') {
    if (page === 'Projects') {
      state.showPopup = true;
    } else if (page === 'Website' && data.website) {
      openLib(data.website);
      showMessage("Opening Website...");
    } else if (page === 'Connect') {
      const keys = Object.keys(data.seo || {});
      if (keys.length > 0) {
        const url = data.seo[keys[state.connectIndex]];
        if (url) {
          openLib(url);
          showMessage(`Opening ${keys[state.connectIndex]}...`);
        }
      }
    } else if (page === 'CV' && data.cv && data.cv.url) {
      openLib(data.cv.url);
      showMessage("Opening CV...");
    }
    updateFrame();
    return;
  } 
  
  if (name === 'c' && page === 'Connect') {
    const keys = Object.keys(data.seo || {});
    if (keys.length > 0) {
      const url = data.seo[keys[state.connectIndex]];
      if (url) {
        clipboardy.writeSync(url);
        showMessage("Copied to clipboard!");
      }
    }
    return;
  }
});

// ═══════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════

async function main() {
  renderer.clearScreen();
  await runBootSequence();
}

main();
