import { jsPDF } from 'jspdf';

export function downloadRoadmapPdf(roadmap: any, tasks: any[], studentName: string) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 44;
  const maxWidth = 507;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > 790) {
      doc.addPage();
      y = 52;
    }
  };

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 595, 92, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('SkillNova AI — Personalized Learning Roadmap', margin, 40);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Student: ${studentName}   |   Target Role: ${roadmap?.target_role || 'Career Track'}   |   Est. Duration: ${roadmap?.total_weeks || 0} Weeks`,
    margin,
    64
  );

  y = 120;
  doc.setTextColor(15, 23, 42);

  for (const task of tasks) {
    ensureSpace(125);
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(margin, y, maxWidth, 24, 4, 4, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `Phase ${task.phase_number}: ${task.skill_name}  [${task.priority} Priority · ${task.estimated_duration} · ${task.status.toUpperCase()}]`,
      margin + 10,
      y + 16
    );
    y += 36;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(51, 65, 85);
    const objLines = doc.splitTextToSize(`Objective: ${task.learning_objectives}`, maxWidth - 10);
    doc.text(objLines, margin + 6, y);
    y += objLines.length * 14 + 4;

    if (Array.isArray(task.resources) && task.resources.length > 0) {
      const resText = `Resources: ${task.resources.map((r: any) => r.title).join(' | ')}`;
      const resLines = doc.splitTextToSize(resText, maxWidth - 10);
      ensureSpace(resLines.length * 14 + 10);
      doc.text(resLines, margin + 6, y);
      y += resLines.length * 14 + 4;
    }

    if (Array.isArray(task.projects) && task.projects.length > 0) {
      const projText = `Project: ${task.projects.join(' ')}`;
      const projLines = doc.splitTextToSize(projText, maxWidth - 10);
      ensureSpace(projLines.length * 14 + 10);
      doc.text(projLines, margin + 6, y);
      y += projLines.length * 14 + 14;
    }
  }

  doc.save(`SkillNova_Roadmap_${(roadmap?.target_role || 'Career').replace(/\s+/g, '_')}.pdf`);
}

export function downloadCareerReportPdf(dashboardData: any) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 44;
  const maxWidth = 507;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > 790) {
      doc.addPage();
      y = 52;
    }
  };

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 595, 98, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.text('SkillNova AI — Career Readiness & Skill Gap Report', margin, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Generated on ${new Date().toLocaleDateString()}`, margin, 64);

  y = 124;
  const { user, profile, selectedCareer, selectedJobTitle, selectedCompany, metrics } = dashboardData;

  const drawSectionHeading = (title: string) => {
    ensureSpace(34);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin, y);
    y += 8;
    doc.setDrawColor(109, 40, 217);
    doc.line(margin, y, margin + maxWidth, y);
    y += 16;
  };

  drawSectionHeading('1. Student Profile & Target Career');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  const profileLines = [
    `Full Name: ${user?.full_name || 'N/A'}   |   Email: ${user?.email || 'N/A'}`,
    `College: ${profile?.college_name || 'Not specified'}   |   Degree: ${profile?.degree || ''} ${profile?.branch || ''}`,
    `Academic Year: ${profile?.current_academic_year || 'N/A'}   |   Graduation: ${profile?.graduation_year || 'N/A'}`,
    `Selected Career Role: ${selectedCareer}`,
    `Evaluated Job Description: ${selectedJobTitle}${selectedCompany ? ` (${selectedCompany})` : ''}`,
  ];
  for (const line of profileLines) {
    ensureSpace(16);
    doc.text(line, margin, y);
    y += 16;
  }
  y += 10;

  drawSectionHeading('2. Readiness & Skill Matching Summary');
  const metricLines = [
    `Career Readiness Score: ${metrics.careerReadinessScore}%`,
    `Job Matching Percentage: ${metrics.jobMatchPercentage}%`,
    `Total Required Skills: ${metrics.totalRequiredSkills}   |   Matched: ${metrics.matchedCount}   |   Weak: ${metrics.weakCount}   |   Missing: ${metrics.missingCount}`,
    `Roadmap Progress: ${metrics.completedPhases} of ${metrics.totalPhases} phases completed (${metrics.roadmapProgressPercentage}%)`,
    `Completed Courses: ${metrics.completedCoursesCount}`,
  ];
  for (const line of metricLines) {
    ensureSpace(16);
    doc.text(line, margin, y);
    y += 16;
  }
  y += 10;

  const writeSkillList = (label: string, items: any[]) => {
    ensureSpace(28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(label, margin, y);
    y += 15;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    if (!items || items.length === 0) {
      doc.text('None identified.', margin + 10, y);
      y += 16;
      return;
    }
    const text = items
      .map(
        (s) =>
          `${s.skill_name} (Required: ${s.required_level}, Current: ${s.student_level}, Priority: ${s.priority})`
      )
      .join('  •  ');
    const wrapped = doc.splitTextToSize(text, maxWidth - 10);
    ensureSpace(wrapped.length * 13 + 8);
    doc.text(wrapped, margin + 10, y);
    y += wrapped.length * 13 + 10;
  };

  drawSectionHeading('3. Skill Gap Breakdown');
  writeSkillList('Matched Skills', dashboardData.matchedSkills);
  writeSkillList('Weak Skills (Needs Improvement)', dashboardData.weakSkills);
  writeSkillList('Missing Skills (Must Acquire)', dashboardData.missingSkills);

  drawSectionHeading('4. Personalized Learning Roadmap');
  const tasks = dashboardData.roadmapTasks || [];
  if (tasks.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('No personalized roadmap generated yet.', margin, y);
    y += 18;
  } else {
    for (const t of tasks) {
      ensureSpace(34);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(
        `Phase ${t.phase_number}: ${t.skill_name} (${t.priority} · ${t.estimated_duration} · ${t.status})`,
        margin,
        y
      );
      y += 14;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);
      const lines = doc.splitTextToSize(t.learning_objectives, maxWidth - 10);
      ensureSpace(lines.length * 13 + 6);
      doc.text(lines, margin + 10, y);
      y += lines.length * 13 + 8;
    }
  }

  doc.save(`SkillNova_Career_Report_${(user?.full_name || 'Student').replace(/\s+/g, '_')}.pdf`);
}
