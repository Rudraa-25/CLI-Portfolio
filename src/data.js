const fs = require('fs');
const path = require('path');

const fallbackData = {
  name: "Rudra",
  surname: "Prajapati",
  title: "Developer | Hardware Enthusiast",
  location: "India",
  funFact: "I love building projects that combine software with hardware!",
  about: [
    "Hey there! I'm Rudraa 👋",
    "I'm a passionate developer who loves building projects ranging from",
    "hardware interfaces to web applications.",
    "",
    "Currently working on:",
    "• Opticast - Optical data transfer via QR codes",
    "• Various hardware projects with ESP32, Arduino",
    "",
    "Always excited to learn new technologies and collaborate on open source!"
  ],
  status: [
    "Building AI Cameras",
    "Diploma CE Student",
    "Open for Projects"
  ],
  now: {
    building: [
      "rudraa-cli v2",
      "ESP32 AI Camera",
      "Robotic Drumming Machine"
    ],
    learning: [
      "AI Engineering",
      "Japanese"
    ],
    exploring: [
      "Embedded Systems",
      "Terminal UI Design"
    ]
  },
  timeline: [
    { year: "2024", event: "Built Valtex Automation Website" },
    { year: "2025", event: "Created ESP32 AI Camera" },
    { year: "2026", event: "Released rudraa-cli v2" }
  ],
  achievements: [
    "Completed Web Development Internship",
    "Built AI Camera using ESP32",
    "Participated in Smart India Hackathon",
    "Published rudraa-cli on npm"
  ],
  lab: [
    "Optical Data Transfer",
    "AI Hardware",
    "Custom PCB Designs"
  ],
  skills: [
    { name: "JavaScript / Node.js", level: 90 },
    { name: "Python / AI / ML", level: 85 },
    { name: "C / C++", level: 80 },
    { name: "React / HTML / CSS", level: 85 },
    { name: "Arduino / ESP32 / IoT", level: 95 },
    { name: "Circuit Design", level: 75 }
  ],
  projects: [
    {
      name: "ESP32 AI CAMERA",
      description: "GPT-4o Vision Camera",
      status: "Complete",
      tech: ["ESP32", "Flask", "GPT-4o"],
      image: ""
    },
    {
      name: "Opticast",
      description: "Optical data transfer via visual protocols",
      status: "In Progress",
      tech: ["Python", "QR Codes", "RSA"]
    },
    {
      name: "Under Water Sea Creatures",
      description: "Educational repo about marine species",
      status: "Complete",
      tech: ["Markdown", "Research"]
    }
  ],
  socials: {
    github: "@Rudraa-25",
    linkedin: "Rudraa Prajapati",
    instagram: "@rudraa_25",
    email: "rudraprajapati2k8@gmail.com"
  },
  seo: {
    github: "https://github.com/Rudraa-25",
    website: "https://rudraa-25.github.io",
    linkedin: "https://linkedin.com/in/rudraa",
    instagram: "https://instagram.com/rudraa_25",
    email: "mailto:rudraprajapati2k8@gmail.com"
  },
  website: "https://rudraa-25.github.io",
  cv: {
    url: "https://rudraa-25.github.io/resume.pdf"
  },
  cli: {
    version: "2.0.0",
    package: "rudraa-cli"
  },
  theme: {
    default: "Cyber Nebula"
  }
};

function loadConfig() {
  try {
    const configPath = path.join(__dirname, '..', 'config.json');
    if (fs.existsSync(configPath)) {
      const raw = fs.readFileSync(configPath, 'utf8');
      return JSON.parse(raw);
    }
  } catch (e) {
    // silently fallback
  }
  return fallbackData;
}

module.exports = loadConfig();