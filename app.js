const form = document.querySelector('#resume-form');
const experienceList = document.querySelector('#experience-list');
const educationList = document.querySelector('#education-list');
const projectsList = document.querySelector('#projects-list');
const achievementsList = document.querySelector('#achievements-list');
const certificatesList = document.querySelector('#certificates-list');
const storageKey = 'form-and-field-resume-v1';
let saveTimer;

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[character]);
}

function safeHttpUrl(value) {
    const input = String(value || '').trim();
    if (!input) return '';
    const candidate = /^https?:\/\//i.test(input) ? input : `https://${input}`;
    try {
        const url = new URL(candidate);
        return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch {
        return '';
    }
}

function renderLink(value) {
    const url = safeHttpUrl(value);
    return url
        ? `<a class="resume-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(value.trim())}</a>`
        : escapeHtml(value);
}

function addEntry(type, values = {}) {
    const template = document.querySelector(`#${type}-template`);
    const list = document.querySelector(`#${type}-list`);
    const entry = template.content.firstElementChild.cloneNode(true);
    for (const input of entry.querySelectorAll('[data-field]')) {
        const value = values[input.dataset.field];
        if (value !== undefined) input.value = value;
    }
    list.append(entry);
    if (type === 'education') syncEducationScore(entry);
    return entry;
}

function syncEducationScore(entry) {
    const gradeType = entry.querySelector('[data-field="gradeType"]').value;
    const scoreInput = entry.querySelector('[data-field="percentage"]');
    const isCgpa = gradeType === 'cgpa';
    if (isCgpa) {
        scoreInput.removeAttribute('max');
        scoreInput.placeholder = 'e.g. 8.5 or 3.8';
    } else {
        scoreInput.max = '100';
        scoreInput.placeholder = 'e.g. 85';
    }
    scoreInput.setAttribute('aria-label', isCgpa ? 'CGPA score' : 'Percentage score');
}

function readEntries(type) {
    return [...document.querySelectorAll(`[data-entry="${type}"]`)].map((entry) => {
        const values = {};
        for (const input of entry.querySelectorAll('[data-field]')) values[input.dataset.field] = input.value.trim();
        return values;
    });
}

function currentResume() {
    const values = Object.fromEntries(new FormData(form).entries());
    return {
        ...values,
        experience: readEntries('experience'),
        education: readEntries('education'),
        projects: readEntries('projects'),
        achievements: readEntries('achievements'),
        certificates: readEntries('certificates')
    };
}

function renderEntries(items, type) {
    const container = document.querySelector(`#preview-${type}`);
    const section = document.querySelector(`#preview-${type}-section`);
    const content = items.map((item) => {
        if (type === 'experience') {
            const title = item.title || item.company;
            const subtitle = [item.company, item.location].filter(Boolean).join(' · ');
            const bullets = (item.details || '').split('\n').map((line) => line.trim()).filter(Boolean);
            if (!title && !subtitle && bullets.length === 0) return '';
            return `<div class="resume-entry"><div class="resume-entry-top"><h4>${escapeHtml(title || 'Role')}</h4><time>${escapeHtml(item.dates)}</time></div>${subtitle ? `<p class="resume-entry-subtitle">${escapeHtml(subtitle)}</p>` : ''}${bullets.length ? `<ul>${bullets.map((bullet) => `<li>${escapeHtml(bullet)}</li>`).join('')}</ul>` : ''}</div>`;
        }
        if (type === 'projects') {
            const title = item.name;
            const subtitle = [item.role ? escapeHtml(item.role) : '', item.link ? renderLink(item.link) : ''].filter(Boolean).join(' · ');
            const bullets = (item.details || '').split('\n').map((line) => line.trim()).filter(Boolean);
            if (!title && !subtitle && bullets.length === 0) return '';
            return `<div class="resume-entry"><div class="resume-entry-top"><h4>${escapeHtml(title || 'Project')}</h4><time>${escapeHtml(item.dates)}</time></div>${subtitle ? `<p class="resume-entry-subtitle">${subtitle}</p>` : ''}${bullets.length ? `<ul>${bullets.map((bullet) => `<li>${escapeHtml(bullet)}</li>`).join('')}</ul>` : ''}</div>`;
        }
        if (type === 'achievements') {
            const title = item.title;
            const subtitle = item.context;
            const details = item.details.trim();
            if (!title && !subtitle && !details) return '';
            return `<div class="resume-entry"><div class="resume-entry-top"><h4>${escapeHtml(title || 'Achievement')}</h4></div>${subtitle ? `<p class="resume-entry-subtitle">${escapeHtml(subtitle)}</p>` : ''}${details ? `<p class="resume-summary">${escapeHtml(details)}</p>` : ''}</div>`;
        }
        if (type === 'certificates') {
            const title = item.name || item.issuer;
            const subtitle = [item.name && item.issuer && item.name !== item.issuer ? escapeHtml(item.issuer) : '', item.credentialId ? `Credential ID: ${escapeHtml(item.credentialId)}` : '', item.link ? renderLink(item.link) : ''].filter(Boolean).join(' · ');
            if (!title && !subtitle && !item.date) return '';
            return `<div class="resume-entry"><div class="resume-entry-top"><h4>${escapeHtml(title || 'Certificate')}</h4><time>${escapeHtml(item.date)}</time></div>${subtitle ? `<p class="resume-entry-subtitle">${subtitle}</p>` : ''}</div>`;
        }
        const title = item.degree || item.school;
        const score = item.percentage
            ? item.gradeType === 'cgpa' ? `CGPA: ${item.percentage}` : `${item.percentage}%`
            : '';
        const subtitle = [item.school, item.location, score].filter(Boolean).join(' · ');
        if (!title && !subtitle) return '';
        return `<div class="resume-entry"><div class="resume-entry-top"><h4>${escapeHtml(title || 'Program')}</h4><time>${escapeHtml(item.dates)}</time></div>${subtitle ? `<p class="resume-entry-subtitle">${escapeHtml(subtitle)}</p>` : ''}</div>`;
    }).filter(Boolean).join('');
    container.innerHTML = content;
    section.hidden = !content;
}

function render() {
    const resume = currentResume();
    document.querySelector('#preview-name').textContent = resume.name.trim() || 'Your Name';
    document.querySelector('#preview-role').textContent = resume.role.trim() || 'Your Professional Title';
    document.querySelector('#preview-footer-name').textContent = (resume.name.trim() || 'RESUME').toLocaleUpperCase();
    const summary = resume.summary.trim();
    document.querySelector('#preview-summary').textContent = summary;
    document.querySelector('#preview-summary-section').hidden = !summary;
    const contactMarkup = [];
    if (resume.phone.trim()) contactMarkup.push(`<span>Phone: ${escapeHtml(resume.phone.trim())}</span>`);
    if (resume.email.trim()) contactMarkup.push(`<span>Email: ${escapeHtml(resume.email.trim())}</span>`);
    if (resume.link.trim()) contactMarkup.push(`<span>${renderLink(resume.link)}</span>`);
    if (resume.github.trim()) contactMarkup.push(`<span>GitHub: ${renderLink(resume.github)}</span>`);
    if (resume.location.trim()) contactMarkup.push(`<span>${escapeHtml(resume.location.trim())}</span>`);
    document.querySelector('#preview-contact').innerHTML = contactMarkup.join('');
    renderEntries(resume.experience, 'experience');
    renderEntries(resume.education, 'education');
    renderEntries(resume.projects, 'projects');
    renderEntries(resume.achievements, 'achievements');
    renderEntries(resume.certificates, 'certificates');
    const skills = String(resume.skills || '').split(',').map((skill) => skill.trim()).filter(Boolean);
    document.querySelector('#preview-skills').innerHTML = skills.map((skill) => `<span class="skill-chip">${escapeHtml(skill)}</span>`).join('');
    document.querySelector('#preview-skills-section').hidden = skills.length === 0;
}

function save() {
    try {
        localStorage.setItem(storageKey, JSON.stringify(currentResume()));
        const status = document.querySelector('#save-status');
        status.textContent = 'Saved on this device';
        status.classList.remove('is-saving');
    } catch {
        document.querySelector('#save-status').textContent = 'Could not save in this browser';
    }
}

function scheduleSave() {
    const status = document.querySelector('#save-status');
    status.textContent = 'Saving…';
    status.classList.add('is-saving');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 250);
}

function restore() {
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
        if (!saved) return false;
        for (const [name, value] of Object.entries(saved)) {
            const field = form.elements.namedItem(name);
            if (field && typeof value === 'string') field.value = value;
        }
        experienceList.replaceChildren();
        educationList.replaceChildren();
        projectsList.replaceChildren();
        achievementsList.replaceChildren();
        certificatesList.replaceChildren();
        for (const item of saved.experience || []) addEntry('experience', item);
        for (const item of saved.education || []) addEntry('education', item);
        for (const item of saved.projects || []) addEntry('projects', item);
        for (const item of saved.achievements || []) addEntry('achievements', item);
        for (const item of saved.certificates || []) addEntry('certificates', item);
        return true;
    } catch {
        return false;
    }
}

function draftSummary() {
    const resume = currentResume();
    const role = resume.role.trim() || 'professional';
    const skills = String(resume.skills || '').split(',').map((skill) => skill.trim()).filter(Boolean).slice(0, 3);
    const years = resume.experience.filter((item) => item.title || item.company).length;
    const experiencePhrase = years > 1 ? 'with experience across multiple roles' : years === 1 ? 'with hands-on industry experience' : 'focused on thoughtful, high-quality work';
    const skillPhrase = skills.length ? ` Known for ${skills.join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : '';
    form.elements.namedItem('summary').value = `${role} ${experiencePhrase}, bringing a practical mindset and a strong sense of ownership to every project.${skillPhrase}`;
    render();
    scheduleSave();
}

function draftBullets(entry) {
    const resume = currentResume();
    const role = entry.querySelector('[data-field="title"]').value.trim() || resume.role.trim() || 'team';
    const skills = String(resume.skills || '').split(',').map((skill) => skill.trim()).filter(Boolean);
    const specialty = skills[0] || 'cross-functional collaboration';
    const suggestions = [
        `Led ${specialty} initiatives from early discovery through delivery, aligning priorities with team goals.`,
        `Partnered with stakeholders to improve workflows and deliver measurable outcomes for customers.`,
        `Used a ${role.toLowerCase()} perspective to turn complex needs into clear, actionable solutions.`
    ];
    const details = entry.querySelector('[data-field="details"]');
    const existing = details.value.trim();
    details.value = existing ? `${existing}\n${suggestions.join('\n')}` : suggestions.join('\n');
    render();
    scheduleSave();
}

form.addEventListener('input', () => { render(); scheduleSave(); });
form.addEventListener('change', (event) => {
    if (event.target.matches('[data-field="gradeType"]')) {
        syncEducationScore(event.target.closest('[data-entry="education"]'));
    }
    render();
    scheduleSave();
});
form.addEventListener('submit', (event) => event.preventDefault());
document.querySelector('#summary-button').addEventListener('click', draftSummary);
document.querySelector('#print-button').addEventListener('click', () => window.print());

document.addEventListener('click', (event) => {
    const addButton = event.target.closest('[data-add]');
    if (addButton) {
        const entry = addEntry(addButton.dataset.add);
        render();
        scheduleSave();
        entry.querySelector('input')?.focus();
        return;
    }
    const removeButton = event.target.closest('.remove-entry');
    if (removeButton) {
        const entry = removeButton.closest('[data-entry]');
        const type = entry.dataset.entry;
        entry.remove();
        if (!document.querySelector(`[data-entry="${type}"]`)) addEntry(type);
        render();
        scheduleSave();
        return;
    }
    const bulletButton = event.target.closest('.bullet-action');
    if (bulletButton) draftBullets(bulletButton.closest('[data-entry="experience"]'));
});

const restored = restore();
if (!document.querySelector('[data-entry="experience"]')) addEntry('experience');
if (!document.querySelector('[data-entry="education"]')) addEntry('education');
if (!document.querySelector('[data-entry="projects"]')) addEntry('projects');
if (!document.querySelector('[data-entry="achievements"]')) addEntry('achievements');
if (!document.querySelector('[data-entry="certificates"]')) addEntry('certificates');
render();
if (!restored) save();