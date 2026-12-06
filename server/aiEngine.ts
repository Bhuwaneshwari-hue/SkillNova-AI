import { GoogleGenAI, Type } from '@google/genai';
import mammoth from 'mammoth';
import { extractText } from 'unpdf';
import { db } from './db.ts';

export type ProficiencyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type SkillType = 'technical' | 'soft';
export type RequirementType = 'Mandatory' | 'Preferred';
export type PriorityLevel = 'High' | 'Medium' | 'Low';

export interface SkillDefinition {
  canonical: string;
  category: string;
  skillType: SkillType;
  aliases: string[];
  orderWeight: number;
}

export const SKILL_CATEGORIES = [
  'Programming Languages',
  'Database Management',
  'Data Analytics',
  'Artificial Intelligence and Machine Learning',
  'Web Development',
  'Tools and Technologies',
  'Soft Skills',
] as const;

export const SKILL_TAXONOMY: SkillDefinition[] = [
  // Programming Languages
  { canonical: 'Python', category: 'Programming Languages', skillType: 'technical', aliases: ['python', 'python3', 'py'], orderWeight: 30 },
  { canonical: 'Java', category: 'Programming Languages', skillType: 'technical', aliases: ['java', 'core java', 'java se'], orderWeight: 32 },
  { canonical: 'JavaScript', category: 'Programming Languages', skillType: 'technical', aliases: ['javascript', 'js', 'es6', 'ecmascript'], orderWeight: 25 },
  { canonical: 'TypeScript', category: 'Programming Languages', skillType: 'technical', aliases: ['typescript', 'ts'], orderWeight: 35 },
  { canonical: 'C++', category: 'Programming Languages', skillType: 'technical', aliases: ['c++', 'cpp'], orderWeight: 30 },
  { canonical: 'C', category: 'Programming Languages', skillType: 'technical', aliases: ['c programming', 'c language'], orderWeight: 28 },
  { canonical: 'R', category: 'Programming Languages', skillType: 'technical', aliases: ['r programming', 'r language', 'rstudio'], orderWeight: 34 },
  { canonical: 'Data Structures & Algorithms', category: 'Programming Languages', skillType: 'technical', aliases: ['data structures', 'algorithms', 'dsa', 'data structures & algorithms', 'data structures and algorithms'], orderWeight: 29 },

  // Database Management
  { canonical: 'SQL', category: 'Database Management', skillType: 'technical', aliases: ['sql', 'structured query language', 't-sql', 'pl/sql'], orderWeight: 20 },
  { canonical: 'MySQL', category: 'Database Management', skillType: 'technical', aliases: ['mysql', 'my sql'], orderWeight: 22 },
  { canonical: 'PostgreSQL', category: 'Database Management', skillType: 'technical', aliases: ['postgresql', 'postgres'], orderWeight: 24 },
  { canonical: 'MongoDB', category: 'Database Management', skillType: 'technical', aliases: ['mongodb', 'mongo'], orderWeight: 36 },
  { canonical: 'Database Design', category: 'Database Management', skillType: 'technical', aliases: ['database design', 'erd', 'normalization', 'rdbms', 'relational databases'], orderWeight: 21 },
  { canonical: 'ETL', category: 'Database Management', skillType: 'technical', aliases: ['etl', 'data pipeline', 'data warehousing'], orderWeight: 42 },

  // Data Analytics
  { canonical: 'Advanced Excel', category: 'Data Analytics', skillType: 'technical', aliases: ['advanced excel', 'vlookup', 'xlookup', 'pivot tables', 'power query', 'excel macros', 'vba'], orderWeight: 12 },
  { canonical: 'Excel', category: 'Data Analytics', skillType: 'technical', aliases: ['excel', 'microsoft excel', 'ms excel', 'spreadsheets'], orderWeight: 10 },
  { canonical: 'Power BI', category: 'Data Analytics', skillType: 'technical', aliases: ['power bi', 'powerbi', 'dax'], orderWeight: 45 },
  { canonical: 'Tableau', category: 'Data Analytics', skillType: 'technical', aliases: ['tableau', 'tableau desktop'], orderWeight: 46 },
  { canonical: 'Pandas', category: 'Data Analytics', skillType: 'technical', aliases: ['pandas'], orderWeight: 32 },
  { canonical: 'NumPy', category: 'Data Analytics', skillType: 'technical', aliases: ['numpy'], orderWeight: 31 },
  { canonical: 'Statistics', category: 'Data Analytics', skillType: 'technical', aliases: ['statistics', 'statistical analysis', 'hypothesis testing', 'probability', 'descriptive statistics', 'inferential statistics', 'a/b testing'], orderWeight: 38 },
  { canonical: 'Data Visualization', category: 'Data Analytics', skillType: 'technical', aliases: ['data visualization', 'matplotlib', 'seaborn', 'plotly', 'dashboarding', 'dashboards'], orderWeight: 44 },
  { canonical: 'Data Cleaning', category: 'Data Analytics', skillType: 'technical', aliases: ['data cleaning', 'data wrangling', 'data preprocessing', 'eda', 'exploratory data analysis'], orderWeight: 33 },

  // Artificial Intelligence and Machine Learning
  { canonical: 'Machine Learning', category: 'Artificial Intelligence and Machine Learning', skillType: 'technical', aliases: ['machine learning', 'ml', 'supervised learning', 'unsupervised learning', 'predictive modeling', 'regression', 'classification'], orderWeight: 55 },
  { canonical: 'Scikit-learn', category: 'Artificial Intelligence and Machine Learning', skillType: 'technical', aliases: ['scikit-learn', 'sklearn', 'scikit learn'], orderWeight: 56 },
  { canonical: 'Deep Learning', category: 'Artificial Intelligence and Machine Learning', skillType: 'technical', aliases: ['deep learning', 'neural networks', 'cnn', 'rnn', 'transformers'], orderWeight: 65 },
  { canonical: 'TensorFlow', category: 'Artificial Intelligence and Machine Learning', skillType: 'technical', aliases: ['tensorflow', 'keras'], orderWeight: 66 },
  { canonical: 'PyTorch', category: 'Artificial Intelligence and Machine Learning', skillType: 'technical', aliases: ['pytorch', 'torch'], orderWeight: 67 },
  { canonical: 'NLP', category: 'Artificial Intelligence and Machine Learning', skillType: 'technical', aliases: ['nlp', 'natural language processing', 'tf-idf', 'spacy', 'nltk', 'text mining'], orderWeight: 62 },
  { canonical: 'Generative AI', category: 'Artificial Intelligence and Machine Learning', skillType: 'technical', aliases: ['generative ai', 'genai', 'llm', 'llms', 'rag', 'prompt engineering', 'langchain'], orderWeight: 70 },
  { canonical: 'Computer Vision', category: 'Artificial Intelligence and Machine Learning', skillType: 'technical', aliases: ['computer vision', 'opencv', 'image processing'], orderWeight: 68 },

  // Web Development
  { canonical: 'HTML', category: 'Web Development', skillType: 'technical', aliases: ['html', 'html5'], orderWeight: 14 },
  { canonical: 'CSS', category: 'Web Development', skillType: 'technical', aliases: ['css', 'css3', 'flexbox', 'css grid'], orderWeight: 15 },
  { canonical: 'Tailwind CSS', category: 'Web Development', skillType: 'technical', aliases: ['tailwind', 'tailwind css', 'tailwindcss'], orderWeight: 26 },
  { canonical: 'React', category: 'Web Development', skillType: 'technical', aliases: ['react', 'reactjs', 'react.js'], orderWeight: 37 },
  { canonical: 'Flask', category: 'Web Development', skillType: 'technical', aliases: ['flask'], orderWeight: 40 },
  { canonical: 'Django', category: 'Web Development', skillType: 'technical', aliases: ['django'], orderWeight: 41 },
  { canonical: 'FastAPI', category: 'Web Development', skillType: 'technical', aliases: ['fastapi'], orderWeight: 43 },
  { canonical: 'Node.js', category: 'Web Development', skillType: 'technical', aliases: ['node.js', 'nodejs', 'express', 'express.js'], orderWeight: 39 },
  { canonical: 'REST APIs', category: 'Web Development', skillType: 'technical', aliases: ['rest api', 'rest apis', 'restful', 'api development', 'json apis'], orderWeight: 36 },

  // Tools and Technologies
  { canonical: 'Git', category: 'Tools and Technologies', skillType: 'technical', aliases: ['git', 'github', 'gitlab', 'version control'], orderWeight: 18 },
  { canonical: 'Docker', category: 'Tools and Technologies', skillType: 'technical', aliases: ['docker', 'containers', 'containerization'], orderWeight: 58 },
  { canonical: 'Kubernetes', category: 'Tools and Technologies', skillType: 'technical', aliases: ['kubernetes', 'k8s'], orderWeight: 69 },
  { canonical: 'Linux', category: 'Tools and Technologies', skillType: 'technical', aliases: ['linux', 'bash', 'shell scripting', 'ubuntu'], orderWeight: 27 },
  { canonical: 'AWS', category: 'Tools and Technologies', skillType: 'technical', aliases: ['aws', 'amazon web services', 's3', 'ec2'], orderWeight: 60 },
  { canonical: 'Azure', category: 'Tools and Technologies', skillType: 'technical', aliases: ['azure', 'microsoft azure'], orderWeight: 61 },
  { canonical: 'Google Cloud', category: 'Tools and Technologies', skillType: 'technical', aliases: ['gcp', 'google cloud', 'bigquery'], orderWeight: 61 },
  { canonical: 'Jupyter Notebook', category: 'Tools and Technologies', skillType: 'technical', aliases: ['jupyter', 'jupyter notebook', 'google colab'], orderWeight: 19 },
  { canonical: 'Postman', category: 'Tools and Technologies', skillType: 'technical', aliases: ['postman'], orderWeight: 34 },

  // Soft Skills
  { canonical: 'Communication', category: 'Soft Skills', skillType: 'soft', aliases: ['communication', 'verbal communication', 'written communication', 'presentation', 'storytelling'], orderWeight: 50 },
  { canonical: 'Teamwork', category: 'Soft Skills', skillType: 'soft', aliases: ['teamwork', 'collaboration', 'cross-functional', 'team player'], orderWeight: 51 },
  { canonical: 'Problem Solving', category: 'Soft Skills', skillType: 'soft', aliases: ['problem solving', 'problem-solving', 'analytical thinking', 'critical thinking', 'troubleshooting'], orderWeight: 48 },
  { canonical: 'Requirement Analysis', category: 'Soft Skills', skillType: 'soft', aliases: ['requirement analysis', 'requirements gathering', 'stakeholder management', 'user stories', 'brd', 'srs'], orderWeight: 49 },
  { canonical: 'Business Documentation', category: 'Soft Skills', skillType: 'soft', aliases: ['business documentation', 'documentation', 'technical writing', 'process mapping', 'reporting'], orderWeight: 52 },
  { canonical: 'Leadership', category: 'Soft Skills', skillType: 'soft', aliases: ['leadership', 'mentoring', 'project management', 'agile', 'scrum'], orderWeight: 54 },
  { canonical: 'Time Management', category: 'Soft Skills', skillType: 'soft', aliases: ['time management', 'prioritization', 'adaptability'], orderWeight: 53 },
];

export const LEVEL_SCORE: Record<ProficiencyLevel, number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function extractDocumentText(buffer: Buffer, fileExt: string): Promise<string> {
  const ext = fileExt.toLowerCase();
  if (ext === '.txt') {
    return buffer.toString('utf-8').replace(/\r\n/g, '\n').trim();
  }
  if (ext === '.docx') {
    const result = await mammoth.extractRawText({ buffer });
    return (result.value || '').replace(/\r\n/g, '\n').trim();
  }
  if (ext === '.pdf') {
    const result = await extractText(new Uint8Array(buffer), { mergePages: true });
    const text = Array.isArray(result.text) ? result.text.join('\n') : result.text || '';
    return text.replace(/\r\n/g, '\n').trim();
  }
  throw new Error('Unsupported document format. Please upload PDF, DOCX, or TXT.');
}

function splitIntoSections(text: string): Record<string, string[]> {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const sections: Record<string, string[]> = {
    general: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
    experience: [],
  };

  let current = 'general';
  const headerPatterns: Array<[string, RegExp]> = [
    ['education', /^(education|academic background|academics|qualifications)\b[:\-]?$/i],
    ['skills', /^(skills|technical skills|core competencies|tech stack|tools & technologies)\b[:\-]?$/i],
    ['projects', /^(projects|academic projects|personal projects|key projects)\b[:\-]?$/i],
    ['certifications', /^(certifications|certificates|licenses & certifications|courses|achievements)\b[:\-]?$/i],
    ['experience', /^(experience|work experience|internships|employment|professional experience)\b[:\-]?$/i],
  ];

  for (const line of lines) {
    let switched = false;
    if (line.length <= 45) {
      for (const [key, rx] of headerPatterns) {
        if (rx.test(line.replace(/[*#_]/g, '').trim())) {
          current = key;
          switched = true;
          break;
        }
      }
    }
    if (!switched) {
      sections[current].push(line);
    }
  }

  return sections;
}

function inferProficiencyFromContext(contextText: string, inProjectOrExp: boolean): {
  level: ProficiencyLevel;
  confidence: number;
} {
  const lower = contextText.toLowerCase();
  if (
    /\b(advanced|expert|proficient|mastery|architected|production|led|3\+ years|2\+ years|extensive experience)\b/.test(
      lower
    )
  ) {
    return { level: 'Advanced', confidence: 0.88 };
  }
  if (
    inProjectOrExp ||
    /\b(built|developed|implemented|analyzed|created|designed|deployed|intermediate|hands-on|working knowledge)\b/.test(
      lower
    )
  ) {
    return { level: 'Intermediate', confidence: 0.78 };
  }
  // Mentioning a skill in a bullet list without context should NOT assume high proficiency
  return { level: 'Beginner', confidence: 0.62 };
}

function findMatchingSkillsInText(
  text: string,
  sections?: Record<string, string[]>
): Array<{
  skill_name: string;
  skill_type: SkillType;
  category: string;
  inferred_level: ProficiencyLevel;
  confidence: number;
  evidence: string;
}> {
  const found = new Map<
    string,
    {
      skill_name: string;
      skill_type: SkillType;
      category: string;
      inferred_level: ProficiencyLevel;
      confidence: number;
      evidence: string;
    }
  >();

  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const projectExpText = sections
    ? [...sections.projects, ...sections.experience].join('\n').toLowerCase()
    : '';

  for (const def of SKILL_TAXONOMY) {
    // Sort aliases longest-first to catch "Advanced Excel" before "Excel"
    const sortedAliases = [...def.aliases].sort((a, b) => b.length - a.length);
    for (const alias of sortedAliases) {
      const pattern = new RegExp(`(^|[^a-z0-9+])${escapeRegExp(alias)}([^a-z0-9+]|$)`, 'i');
      const matchingLine = lines.find((line) => pattern.test(line));
      if (matchingLine) {
        const inProjOrExp = projectExpText ? pattern.test(projectExpText) : false;
        const { level, confidence } = inferProficiencyFromContext(matchingLine, inProjOrExp);
        found.set(def.canonical, {
          skill_name: def.canonical,
          skill_type: def.skillType,
          category: def.category,
          inferred_level: level,
          confidence,
          evidence:
            matchingLine.length > 140 ? `${matchingLine.slice(0, 137)}...` : matchingLine,
        });
        break;
      }
    }
  }

  // If Advanced Excel is detected, avoid double-counting generic Excel as a lower duplicate unless explicitly separate
  if (found.has('Advanced Excel') && found.has('Excel')) {
    const adv = found.get('Advanced Excel')!;
    if (adv.inferred_level === 'Beginner') {
      adv.inferred_level = 'Intermediate';
    }
  }

  return Array.from(found.values());
}

export async function analyzeResumeText(rawText: string) {
  const sections = splitIntoSections(rawText);
  const extractedSkills = findMatchingSkillsInText(rawText, sections);

  const allLines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const education =
    sections.education.length > 0
      ? sections.education.slice(0, 8)
      : allLines
          .filter((l) =>
            /\b(b\.tech|b\.e\.|b\.sc|m\.tech|bca|mca|bachelor|master|university|college|cgpa|gpa|institute)\b/i.test(
              l
            )
          )
          .slice(0, 6);

  const projects =
    sections.projects.length > 0
      ? sections.projects.slice(0, 10)
      : allLines
          .filter((l) =>
            /\b(project|built a|developed a|dashboard|prediction|system|application|model)\b/i.test(l)
          )
          .slice(0, 6);

  const certifications =
    sections.certifications.length > 0
      ? sections.certifications.slice(0, 8)
      : allLines
          .filter((l) =>
            /\b(certified|certification|coursera|nptel|udemy|edx|freecodecamp|microsoft|google cloud|aws)\b/i.test(
              l
            )
          )
          .slice(0, 6);

  const experience =
    sections.experience.length > 0
      ? sections.experience.slice(0, 8)
      : allLines
          .filter((l) =>
            /\b(intern|internship|analyst|developer|engineer|trainee|worked at|experience)\b/i.test(l)
          )
          .slice(0, 6);

  // Optional Gemini refinement when GEMINI_API_KEY is available and valid
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && apiKey !== 'MY_GEMINI_API_KEY' && rawText.length > 80) {
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Extract structured resume information strictly from the text below without inventing anything not present.\n\nRESUME TEXT:\n${rawText.slice(0, 8000)}`,
        config: {
          systemInstruction:
            'Return factual arrays for education, projects, certifications, experience extracted verbatim/concisely from the resume text.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              education: { type: Type.ARRAY, items: { type: Type.STRING } },
              projects: { type: Type.ARRAY, items: { type: Type.STRING } },
              certifications: { type: Type.ARRAY, items: { type: Type.STRING } },
              experience: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
      });
      if (response.text) {
        const parsed = JSON.parse(response.text);
        return {
          extractedSkills,
          education: parsed.education?.length ? parsed.education : education,
          projects: parsed.projects?.length ? parsed.projects : projects,
          certifications: parsed.certifications?.length ? parsed.certifications : certifications,
          experience: parsed.experience?.length ? parsed.experience : experience,
        };
      }
    } catch {
      // Deterministic local NLP fallback succeeds cleanly
    }
  }

  return {
    extractedSkills,
    education,
    projects,
    certifications,
    experience,
  };
}

export function analyzeJobDescriptionText(rawText: string) {
  const lines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  let currentSection: RequirementType = 'Mandatory';
  const requiredSkillsMap = new Map<
    string,
    {
      skill_name: string;
      category: string;
      skill_type: SkillType;
      requirement_type: RequirementType;
      required_level: ProficiencyLevel;
    }
  >();

  const educationReqs: string[] = [];
  const experienceReqs: string[] = [];

  for (const line of lines) {
    const lower = line.toLowerCase();

    if (/^(preferred|nice to have|good to have|bonus|optional|desired skills)\b/i.test(lower)) {
      currentSection = 'Preferred';
    } else if (/^(required|mandatory|must have|requirements|qualifications|key skills|skills required)\b/i.test(lower)) {
      currentSection = 'Mandatory';
    }

    if (/\b(b\.tech|b\.e\.|bachelor|master|degree|graduate|computer science|statistics|mathematics|mba|mca)\b/i.test(lower)) {
      if (line.length <= 220) educationReqs.push(line);
    }

    if (/\b(year|years|fresher|entry level|entry-level|internship|experience with|months)\b/i.test(lower)) {
      if (line.length <= 220) experienceReqs.push(line);
    }

    let lineRequirement: RequirementType = currentSection;
    if (/\b(preferred|nice to have|bonus|optional|plus|good to have)\b/i.test(lower)) {
      lineRequirement = 'Preferred';
    } else if (/\b(mandatory|required|must have|essential|strong)\b/i.test(lower)) {
      lineRequirement = 'Mandatory';
    }

    let inferredLevel: ProficiencyLevel = 'Intermediate';
    if (/\b(advanced|expert|deep knowledge|mastery|strong command|extensive)\b/i.test(lower)) {
      inferredLevel = 'Advanced';
    } else if (/\b(basic|beginner|familiar|familiarity|exposure|awareness)\b/i.test(lower)) {
      inferredLevel = 'Beginner';
    }

    for (const def of SKILL_TAXONOMY) {
      const sortedAliases = [...def.aliases].sort((a, b) => b.length - a.length);
      for (const alias of sortedAliases) {
        const pattern = new RegExp(`(^|[^a-z0-9+])${escapeRegExp(alias)}([^a-z0-9+]|$)`, 'i');
        if (pattern.test(line)) {
          const existing = requiredSkillsMap.get(def.canonical);
          if (!existing) {
            requiredSkillsMap.set(def.canonical, {
              skill_name: def.canonical,
              category: def.category,
              skill_type: def.skillType,
              requirement_type: lineRequirement,
              required_level: inferredLevel,
            });
          } else {
            if (lineRequirement === 'Mandatory') existing.requirement_type = 'Mandatory';
            if (LEVEL_SCORE[inferredLevel] > LEVEL_SCORE[existing.required_level]) {
              existing.required_level = inferredLevel;
            }
          }
          break;
        }
      }
    }
  }

  return {
    requiredSkills: Array.from(requiredSkillsMap.values()),
    educationRequirements: Array.from(new Set(educationReqs)).slice(0, 6),
    experienceRequirements: Array.from(new Set(experienceReqs)).slice(0, 6),
  };
}

function tokenizeForTfIdf(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

export function computeTfIdfCosineSimilarity(
  docATokens: string[],
  docBTokens: string[],
  corpusDocs: string[][]
): number {
  if (docATokens.length === 0 || docBTokens.length === 0) return 0;

  const allDocs = [docATokens, docBTokens, ...corpusDocs];
  const vocab = new Set<string>([...docATokens, ...docBTokens]);
  const df = new Map<string, number>();

  for (const term of vocab) {
    let count = 0;
    for (const doc of allDocs) {
      if (doc.includes(term)) count++;
    }
    df.set(term, count);
  }

  const N = allDocs.length;
  const buildVec = (tokens: string[]) => {
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
    const vec = new Map<string, number>();
    for (const term of vocab) {
      const freq = tf.get(term) || 0;
      if (freq > 0) {
        const idf = Math.log((N + 1) / ((df.get(term) || 0) + 1)) + 1;
        vec.set(term, (freq / tokens.length) * idf);
      }
    }
    return vec;
  };

  const vecA = buildVec(docATokens);
  const vecB = buildVec(docBTokens);

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const term of vocab) {
    const a = vecA.get(term) || 0;
    const b = vecB.get(term) || 0;
    dot += a * b;
    normA += a * a;
    normB += b * b;
  }

  if (normA === 0 || normB === 0) return 0;
  return Number(((dot / (Math.sqrt(normA) * Math.sqrt(normB))) * 100).toFixed(1));
}

export interface StudentSkillRecord {
  skill_name: string;
  category: string;
  proficiency_level: ProficiencyLevel;
}

export interface RequiredSkillItem {
  skill_name: string;
  category: string;
  skill_type: SkillType;
  requirement_type: RequirementType;
  required_level: ProficiencyLevel;
}

export interface GapSkillItem {
  skill_name: string;
  category: string;
  requirement_type: RequirementType;
  required_level: ProficiencyLevel;
  student_level: ProficiencyLevel | 'None';
  status: 'Matched' | 'Weak' | 'Missing';
  priority: PriorityLevel;
  gap_score: number;
}

export function performSkillGapAnalysis(
  studentSkills: StudentSkillRecord[],
  requiredSkills: RequiredSkillItem[],
  studentContextText = '',
  targetContextText = ''
) {
  const studentMap = new Map<string, StudentSkillRecord>();
  for (const s of studentSkills) {
    studentMap.set(s.skill_name.toLowerCase(), s);
  }

  // Handle "Advanced Excel" <-> "Excel" equivalency cleanly
  if (studentMap.has('advanced excel') && !studentMap.has('excel')) {
    studentMap.set('excel', {
      skill_name: 'Excel',
      category: 'Data Analytics',
      proficiency_level: studentMap.get('advanced excel')!.proficiency_level,
    });
  }

  const matched: GapSkillItem[] = [];
  const weak: GapSkillItem[] = [];
  const missing: GapSkillItem[] = [];

  let totalWeight = 0;
  let earnedWeight = 0;

  const categoryTotals = new Map<string, { required: number; studentScore: number; requiredScore: number }>();

  for (const req of requiredSkills) {
    const weight = req.requirement_type === 'Mandatory' ? 2.0 : 1.0;
    totalWeight += weight;

    let studentSkill = studentMap.get(req.skill_name.toLowerCase());
    if (!studentSkill && req.skill_name === 'Advanced Excel') {
      studentSkill = studentMap.get('excel');
    }

    const reqScore = LEVEL_SCORE[req.required_level];
    const stuScore = studentSkill ? LEVEL_SCORE[studentSkill.proficiency_level] : 0;

    if (!categoryTotals.has(req.category)) {
      categoryTotals.set(req.category, { required: 0, studentScore: 0, requiredScore: 0 });
    }
    const cat = categoryTotals.get(req.category)!;
    cat.required += 1;
    cat.requiredScore += reqScore;
    cat.studentScore += Math.min(stuScore, reqScore);

    if (!studentSkill) {
      const priority: PriorityLevel = req.requirement_type === 'Mandatory' ? 'High' : 'Medium';
      missing.push({
        skill_name: req.skill_name,
        category: req.category,
        requirement_type: req.requirement_type,
        required_level: req.required_level,
        student_level: 'None',
        status: 'Missing',
        priority,
        gap_score: reqScore,
      });
    } else if (stuScore >= reqScore) {
      earnedWeight += weight;
      matched.push({
        skill_name: req.skill_name,
        category: req.category,
        requirement_type: req.requirement_type,
        required_level: req.required_level,
        student_level: studentSkill.proficiency_level,
        status: 'Matched',
        priority: 'Low',
        gap_score: 0,
      });
    } else {
      earnedWeight += weight * (stuScore / reqScore);
      const priority: PriorityLevel = req.requirement_type === 'Mandatory' ? 'Medium' : 'Low';
      weak.push({
        skill_name: req.skill_name,
        category: req.category,
        requirement_type: req.requirement_type,
        required_level: req.required_level,
        student_level: studentSkill.proficiency_level,
        status: 'Weak',
        priority,
        gap_score: reqScore - stuScore,
      });
    }
  }

  const matchPercentage = totalWeight > 0 ? Number(((earnedWeight / totalWeight) * 100).toFixed(1)) : 0;

  const studentTokens = tokenizeForTfIdf(
    `${studentSkills.map((s) => `${s.skill_name} ${s.category} ${s.proficiency_level}`).join(' ')} ${studentContextText}`
  );
  const targetTokens = tokenizeForTfIdf(
    `${requiredSkills.map((r) => `${r.skill_name} ${r.category} ${r.required_level}`).join(' ')} ${targetContextText}`
  );

  const allRoles = db.prepare('SELECT description, required_skills_json FROM career_roles').all() as Array<{
    description: string;
    required_skills_json: string;
  }>;
  const corpus = allRoles.map((r) => tokenizeForTfIdf(`${r.description} ${r.required_skills_json}`));
  const cosineSimilarity = computeTfIdfCosineSimilarity(studentTokens, targetTokens, corpus);

  const categoryBreakdown = Array.from(categoryTotals.entries()).map(([category, vals]) => ({
    category,
    shortCategory: category
      .replace('Artificial Intelligence and Machine Learning', 'AI & ML')
      .replace('Programming Languages', 'Programming')
      .replace('Database Management', 'Databases')
      .replace('Tools and Technologies', 'Tools'),
    studentScore: Number(((vals.studentScore / Math.max(vals.requiredScore, 1)) * 100).toFixed(0)),
    requiredScore: 100,
    skillsCount: vals.required,
  }));

  return {
    matchPercentage,
    cosineSimilarity,
    matched,
    weak,
    missing,
    categoryBreakdown,
  };
}

export function buildPersonalizedRoadmapPhases(
  targetRole: string,
  weakSkills: GapSkillItem[],
  missingSkills: GapSkillItem[]
) {
  const taxonomyOrder = new Map<string, number>();
  for (const def of SKILL_TAXONOMY) {
    taxonomyOrder.set(def.canonical.toLowerCase(), def.orderWeight);
  }

  const priorityRank: Record<PriorityLevel, number> = { High: 1, Medium: 2, Low: 3 };

  // Only include skills that are Weak or Missing — never ask students to relearn already Matched skills!
  const gaps = [...missingSkills, ...weakSkills].sort((a, b) => {
    const pDiff = priorityRank[a.priority] - priorityRank[b.priority];
    if (pDiff !== 0) return pDiff;
    const orderA = taxonomyOrder.get(a.skill_name.toLowerCase()) ?? 50;
    const orderB = taxonomyOrder.get(b.skill_name.toLowerCase()) ?? 50;
    return orderA - orderB;
  });

  const allResources = db
    .prepare('SELECT id, course_name, platform, related_skill, course_level, pricing_type, course_url, duration FROM learning_resources')
    .all() as Array<{
    id: number;
    course_name: string;
    platform: string;
    related_skill: string;
    course_level: string;
    pricing_type: string;
    course_url: string;
    duration: string;
  }>;

  const phases = gaps.map((gap, idx) => {
    const isWeak = gap.status === 'Weak';
    const matchingResources = allResources.filter(
      (r) =>
        r.related_skill.toLowerCase() === gap.skill_name.toLowerCase() ||
        gap.skill_name.toLowerCase().includes(r.related_skill.toLowerCase())
    );

    const resources =
      matchingResources.length > 0
        ? matchingResources.map((r) => ({
            title: `${r.course_name} (${r.platform})`,
            url: r.course_url,
            type: r.pricing_type,
          }))
        : [
            {
              title: `${gap.skill_name} Curriculum on Microsoft Learn`,
              url: 'https://learn.microsoft.com/en-us/training/',
              type: 'Free',
            },
            {
              title: `${gap.skill_name} Courses on Coursera`,
              url: 'https://www.coursera.org/',
              type: 'Free / Audit',
            },
          ];

    const durationWeeks = gap.status === 'Missing' ? (gap.required_level === 'Advanced' ? 3 : 2) : 1;

    return {
      phase_number: idx + 1,
      skill_name: isWeak ? `${gap.skill_name} (Level Up to ${gap.required_level})` : gap.skill_name,
      learning_objectives: isWeak
        ? `Bridge ${gap.skill_name} from ${gap.student_level} to ${gap.required_level} proficiency with applied ${targetRole} workflows.`
        : `Build job-ready ${gap.required_level} competence in ${gap.skill_name} from fundamentals to ${targetRole} problem solving.`,
      priority: gap.priority,
      estimated_duration: `${durationWeeks} ${durationWeeks === 1 ? 'Week' : 'Weeks'}`,
      resources,
      exercises: [
        `Complete 10 structured ${gap.skill_name} practice challenges targeting ${gap.required_level} scenarios`,
        `Document key ${gap.skill_name} patterns and edge cases in a concise study repository`,
      ],
      projects: [
        `Mini-Project: Apply ${gap.skill_name} inside a focused ${targetRole} case study deliverable`,
      ],
      status: 'pending' as const,
      weeksNumeric: durationWeeks,
    };
  });

  // Always add capstone Real-World Projects & Interview Preparation phases tailored to the role
  const nextPhaseNum = phases.length + 1;
  phases.push({
    phase_number: nextPhaseNum,
    skill_name: 'Real-World Portfolio Projects',
    learning_objectives: `Synthesize your acquired skills into 2 end-to-end ${targetRole} portfolio projects with clean documentation and measurable outcomes.`,
    priority: 'High',
    estimated_duration: '2 Weeks',
    resources: [
      {
        title: 'freeCodeCamp Project Portfolio Guides',
        url: 'https://www.freecodecamp.org/learn/',
        type: 'Free',
      },
      {
        title: 'GitHub Portfolio & README Best Practices',
        url: 'https://docs.github.com/en/get-started',
        type: 'Free',
      },
    ],
    exercises: [
      `Build an end-to-end ${targetRole} capstone using a real public dataset or production requirement`,
      'Publish clean code, architecture notes, and metric summaries on GitHub',
    ],
    projects: [
      `Capstone 1: Industry-grade ${targetRole} solution addressing real business KPIs`,
      `Capstone 2: Automated evaluation or interactive dashboard for ${targetRole} workflows`,
    ],
    status: 'pending',
    weeksNumeric: 2,
  });

  phases.push({
    phase_number: nextPhaseNum + 1,
    skill_name: 'Technical & Behavioral Interview Preparation',
    learning_objectives: `Prepare for ${targetRole} technical screenings, case studies, resume walkthroughs, and structured STAR behavioral interviews.`,
    priority: 'Medium',
    estimated_duration: '1 Week',
    resources: [
      {
        title: 'freeCodeCamp Interview Prep Curriculum',
        url: 'https://www.freecodecamp.org/learn/coding-interview-prep/',
        type: 'Free',
      },
      {
        title: 'Google Cloud & Tech Career Readiness Resources',
        url: 'https://www.cloudskillsboost.google/',
        type: 'Free',
      },
    ],
    exercises: [
      `Practice 15 role-specific ${targetRole} technical questions and live scenario walkthroughs`,
      'Run 2 timed mock interviews covering your capstone projects and core fundamentals',
    ],
    projects: [
      'Deliverable: Finalized ATS-aligned resume and 3-minute project impact pitch deck',
    ],
    status: 'pending',
    weeksNumeric: 1,
  });

  const totalWeeks = phases.reduce((acc, p) => acc + p.weeksNumeric, 0);
  return { phases, totalWeeks };
}
