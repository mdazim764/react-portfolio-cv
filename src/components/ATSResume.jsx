import { forwardRef } from 'react';
import collegeLogo from '../assets/iitp-logo.png';
import { resumeSectionOrder } from '../utils/resumeSelection';
import './ATSResume.css';

const getYear = (duration = '') => Number.parseInt(String(duration).match(/\d{4}/)?.[0] || '0', 10);

const formatDuration = (duration = '') =>
  duration
    .replace(/(\d{4})-(\d{4}|Present)/g, '$1 – $2')
    .replace(/([A-Z][a-z]{2} \d{4}) - ([A-Z][a-z]{2} \d{4})/g, '$1 – $2');

const sortByResumeOrder = (items, order, getLabel) =>
  items.slice().sort((a, b) => {
    const aOrder = order.indexOf(getLabel(a));
    const bOrder = order.indexOf(getLabel(b));
    if (aOrder < 0 && bOrder < 0) return getLabel(a).localeCompare(getLabel(b));
    if (aOrder < 0) return 1;
    if (bOrder < 0) return -1;
    return aOrder - bOrder;
  });

const ATSResume = forwardRef(function ATSResume({ data, selection }, ref) {
  const profile = Array.isArray(data.profile) ? data.profile[0] || {} : data.profile || {};
  const selectedItems = (category, items = []) =>
    selection ? items.filter((item) => selection[category]?.includes(item._id)) : items;
  const education = selectedItems('education', data.education)
    .slice()
    .sort((a, b) => getYear(b.duration) - getYear(a.duration) || getYear(b.duration.slice(5)) - getYear(a.duration.slice(5)));
  const experience = selectedItems('experience', data.experience)
    .slice()
    .sort((a, b) => getYear(b.durationMeta) - getYear(a.durationMeta));
  const projects = selectedItems('projects', data.projects)
    .slice()
    .sort((a, b) => {
      const aOrder = resumeSectionOrder.projects.indexOf(a.title);
      const bOrder = resumeSectionOrder.projects.indexOf(b.title);
      if (aOrder >= 0 && bOrder >= 0) return aOrder - bOrder;
      if (aOrder >= 0) return -1;
      if (bOrder >= 0) return 1;
      return Number(b.year) - Number(a.year);
    });
  const skills = sortByResumeOrder(selectedItems('skills', data.skills), resumeSectionOrder.skills, (item) => item.category);
  const courses = sortByResumeOrder(selectedItems('courses', data.courses), resumeSectionOrder.courses, (item) => item.name);
  const achievements = selectedItems('achievements', data.achievements);
  const certifications = selectedItems('certifications', data.certifications);
  const phone = profile.phone?.replace(/^\+91\s*/, '+91-');

  return (
    <article className="ats-resume" ref={ref}>
      <header className="ats-header">
        <div className="ats-header-left">
          <img className="ats-crest" src={collegeLogo} alt="IIT Patna emblem" />
          <div className="ats-identity">
            <h1>{profile.name || 'Azim Khairdi'}</h1>
            <div className="ats-roll">Roll No.: 2611CS05</div>
            <div className="ats-program">{profile.resumeProgram || profile.currentProgram || 'M.Tech in Computer Science & Engineering'}</div>
            <div className="ats-institute">Indian Institute of Technology, Patna</div>
          </div>
        </div>
        <div className="ats-contact">
          {phone && <div>{phone}</div>}
          {profile.emailAcademic && <div><a href={`mailto:${profile.emailAcademic}`}>{profile.emailAcademic}</a></div>}
          {profile.emailPersonal && <div><a href={`mailto:${profile.emailPersonal}`}>{profile.emailPersonal}</a></div>}
          <div className="ats-contact-links">
            {profile.github && <a href={profile.github}>GitHub</a>}
            {profile.github && profile.linkedin && <span> | </span>}
            {profile.linkedin && <a href={profile.linkedin}>LinkedIn</a>}
            {(profile.github || profile.linkedin) && profile.resumeUrl && <span> | </span>}
            {profile.resumeUrl && <a href={profile.resumeUrl}>Portfolio</a>}
          </div>
        </div>
      </header>

      {education.length > 0 && (
        <section className="ats-section">
          <h2 className="ats-section-title">Education</h2>
          <table className="ats-education-table">
            <thead>
              <tr><th>Degree / Certificate</th><th>Institute / Board</th><th className="ats-number">CGPA / %</th><th className="ats-year">Year</th></tr>
            </thead>
            <tbody>
              {education.map((item) => (
                <tr key={item._id}>
                  <td><strong>{item.degree}</strong></td>
                  <td>{item.institute}</td>
                  <td className="ats-number">{item.grade}</td>
                  <td className="ats-year">{formatDuration(item.duration)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {experience.length > 0 && (
        <section className="ats-section">
          <h2 className="ats-section-title">Experience</h2>
          {experience.map((item) => (
            <article className="ats-entry" key={item._id}>
              <div className="ats-entry-header">
                <strong className="ats-entry-title">• {item.company} — {item.role}</strong>
                <span className="ats-entry-meta">{formatDuration(item.durationMeta || '')}</span>
              </div>
              <div className="ats-entry-description">
                {(item.bullets || []).map((paragraph, index) => <p key={`${item._id}-${index}`}>{paragraph}</p>)}
              </div>
            </article>
          ))}
        </section>
      )}

      {projects.length > 0 && (
        <section className="ats-section">
          <h2 className="ats-section-title">Projects</h2>
          {projects.map((project) => (
            <article className="ats-entry" key={project._id}>
              <div className="ats-entry-header">
                <strong className="ats-entry-title">
                  • {project.title}
                  {(project.liveUrl || project.githubUrl) && <> &nbsp;[</>}
                  {project.liveUrl && <a href={project.liveUrl}>Live App</a>}
                  {project.liveUrl && project.githubUrl && <span> | </span>}
                  {project.githubUrl && <a href={project.githubUrl}>{project.liveUrl ? 'GitHub' : 'GitHub Repo'}</a>}
                  {(project.liveUrl || project.githubUrl) && <>]</>}
                </strong>
                <span className="ats-entry-meta">{project.year}</span>
              </div>
              {project.technologies?.length > 0 && (
                <div className="ats-entry-sub"><span className="ats-tech-stack">{project.technologies.join(', ')}</span></div>
              )}
              <div className="ats-entry-description">
                {String(project.description || '').split(/\r?\n/).filter(Boolean).map((paragraph, index) => (
                  <p key={`${project._id}-${index}`}>{paragraph}</p>
                ))}
              </div>
            </article>
          ))}
        </section>
      )}

      {skills.length > 0 && (
        <section className="ats-section">
          <h2 className="ats-section-title">Technical Skills</h2>
          <ul className="ats-skills-list">
            {skills.map((skill) => (
              <li key={skill._id}><strong>{skill.category}:</strong> {(skill.items || []).join(', ')}</li>
            ))}
          </ul>
        </section>
      )}

      {courses.length > 0 && (
        <section className="ats-section">
          <h2 className="ats-section-title">Key Courses Taken</h2>
          <p className="ats-courses-text">{courses.map((course) => course.name).join(', ')}</p>
        </section>
      )}

      {certifications.length > 0 && (
        <section className="ats-section">
          <h2 className="ats-section-title">Certifications</h2>
          <div className="ats-entry-description">
            {certifications.map((item) => <p key={item._id}><strong>{item.title}</strong> — {item.issuer} ({item.year})</p>)}
          </div>
        </section>
      )}

      {achievements.length > 0 && (
        <section className="ats-section">
          <h2 className="ats-section-title">Achievements</h2>
          <div className="ats-entry-description">
            {achievements.map((item) => <p key={item._id}><strong>{item.title}</strong> ({item.year}) — {item.description}</p>)}
          </div>
        </section>
      )}
    </article>
  );
});

export default ATSResume;