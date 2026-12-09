const DEFAULT_PROJECTS = [
  "Agentic AutoGrader — Sandboxed C Evaluation & AI Review Platform",
  "Agentic Snake — Autonomous Reinforcement Learning Navigation Agent",
  "Gate Guide AI — Generative AI Academic Platform",
  "Dynamic ATS Resume Builder & Portfolio CMS",
  "Kheti Sathi (Agri-Tech Mobile App)",
];

const DEFAULT_SKILLS = [
  "AI, LLMs & Agents",
  "Backend, SQL & APIs",
  "Programming & Frontend",
  "Systems, Testing & Cloud",
];

const DEFAULT_EDUCATION = [
  "M.Tech. (CSE)",
  "B.Tech. (CSE)",
  "Diploma in Computer Technology",
  "Secondary (SSC)",
];

const DEFAULT_COURSES = [
  "Design & Analysis of Algorithms",
  "Reinforcement Learning",
  "Advanced Pattern Recognition",
  "Foundations of Computer Systems",
  "Soft Computing Applications in Engineering",
  "Machine Learning",
  "Artificial Intelligence",
  "Database Management Systems (DBMS)",
  "Operating Systems",
  "Object-Oriented Programming",
];

export function createDefaultResumeSelection(data) {
  return {
    education: (data.education || [])
      .filter((item) => DEFAULT_EDUCATION.includes(item.degree))
      .map((item) => item._id),
    experience: (data.experience || [])
      .filter((item) => item.company === "Sciqus Infotech Pvt. Ltd.")
      .map((item) => item._id),
    projects: (data.projects || [])
      .filter((item) => DEFAULT_PROJECTS.includes(item.title))
      .map((item) => item._id),
    skills: (data.skills || [])
      .filter((item) => DEFAULT_SKILLS.includes(item.category))
      .map((item) => item._id),
    courses: (data.courses || [])
      .filter((item) => DEFAULT_COURSES.includes(item.name))
      .map((item) => item._id),
    achievements: [],
    certifications: [],
  };
}

export const resumeSectionOrder = {
  projects: DEFAULT_PROJECTS,
  skills: DEFAULT_SKILLS,
  courses: DEFAULT_COURSES,
};
