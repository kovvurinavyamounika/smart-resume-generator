const form = document.querySelector('#resume-form');
const experienceList = document.querySelector('#experience-list');
const educationList = document.querySelector('#education-list');
const projectsList = document.querySelector('#projects-list');
const achievementsList = document.querySelector('#achievements-list');
const certificatesList = document.querySelector('#certificates-list');
const skillsList = document.querySelector('#skills-list');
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

function addSkill(value = '') {
    const row = document.createElement('div');
    row.className = 'skill-row';

    const label = document.createElement('label');
    label.className = 'field';
    const labelText = document.createElement('span');
    const input = document.createElement('input');
    input.type = 'text';
    input.dataset.skill = '';
    input.value = value;
    input.placeholder = 'e.g. Research';
    input.setAttribute('aria-describedby', 'skills-error');
    label.append(labelText, input);

    const removeButton = document.createElement('button');
    removeButton.className = 'remove-skill';
    removeButton.type = 'button';
    removeButton.textContent = '×';
    row.append(label, removeButton);
    skillsList.append(row);
    updateSkillLabels();
    return input;
}

function updateSkillLabels() {
    [...skillsList.querySelectorAll('.skill-row')].forEach((row, index) => {
        row.querySelector('label span').textContent = `Skill ${index + 1}`;
        row.querySelector('.remove-skill').setAttribute('aria-label', `Remove skill ${index + 1}`);
    });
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
        skills: [...skillsList.querySelectorAll('[data-skill]')]
            .map((input) => input.value.trim()).filter(Boolean).join(', '),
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
            const subtitle = [
                item.company && escapeHtml(item.company),
                item.dates && `<time>${escapeHtml(item.dates)}</time>`,
                item.location && escapeHtml(item.location)
            ].filter(Boolean).join(' · ');
            const bullets = (item.details || '').split('\n').map((line) => line.trim()).filter(Boolean);
            if (!title && !subtitle && bullets.length === 0) return '';
            return `<div class="resume-entry"><div class="resume-entry-top"><h4>${escapeHtml(title || 'Role')}</h4></div>${subtitle ? `<p class="resume-entry-subtitle">${subtitle}</p>` : ''}${bullets.length ? `<ul>${bullets.map((bullet) => `<li>${escapeHtml(bullet)}</li>`).join('')}</ul>` : ''}</div>`;
        }
        if (type === 'projects') {
            const title = item.name;
            const role = item.role.trim();
            const dates = item.dates.trim();
            const link = item.link.trim();
            const details = item.details.trim();
            if (!title && !role && !dates && !link && !details) return '';
            return `<div class="resume-entry project-entry"><h4>${escapeHtml(title || 'Project')}</h4>${role || dates ? `<div class="project-meta"><span>${escapeHtml(role)}</span><time>${escapeHtml(dates)}</time></div>` : ''}${link ? `<p class="project-link"><strong>Get link:</strong> ${renderLink(link)}</p>` : ''}${details ? `<p class="project-description"><strong>About the project:</strong> ${escapeHtml(details)}</p>` : ''}</div>`;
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
            const credential = item.credentialId
                ? `Credential ID: ${escapeHtml(item.credentialId)}${item.date ? ` · <time>${escapeHtml(item.date)}</time>` : ''}`
                : item.date ? `<time>${escapeHtml(item.date)}</time>` : '';
            const subtitle = [
                item.name && item.issuer && item.name !== item.issuer ? escapeHtml(item.issuer) : '',
                credential,
                item.link ? renderLink(item.link) : ''
            ].filter(Boolean).join(' · ');
            if (!title && !subtitle && !item.date) return '';
            return `<div class="resume-entry"><div class="resume-entry-top"><h4>${escapeHtml(title || 'Certificate')}</h4></div>${subtitle ? `<p class="resume-entry-subtitle">${subtitle}</p>` : ''}</div>`;
        }
        const title = item.degree || item.school;
        const score = item.percentage
            ? item.gradeType === 'cgpa' ? `CGPA: ${item.percentage}` : `${item.percentage}%`
            : '';
        const meta = [score, item.dates].filter(Boolean).join(' · ');
        const institute = [item.school && item.school !== title ? item.school : '', item.location].filter(Boolean).join(' · ');
        if (!title && !meta && !institute) return '';
        return `<div class="resume-entry education-entry"><h4>${escapeHtml(title || 'Program')}</h4>${institute ? `<p class="education-institute">${escapeHtml(institute)}</p>` : ''}${meta ? `<p class="education-meta">${escapeHtml(meta)}</p>` : ''}</div>`;
    }).filter(Boolean).join('');
    container.innerHTML = content;
    section.hidden = !content;
}

function render() {
    const resume = currentResume();
    const preview = document.querySelector('#resume-preview');
    preview.classList.remove('template-classic', 'template-modern', 'template-compact');
    preview.classList.add(`template-${resume.template || 'classic'}`);
    document.querySelector('#preview-name').textContent = resume.name.trim() || 'Your Name';
    document.querySelector('#preview-role').textContent = resume.role.trim() || 'Your Professional Title';
    const location = resume.location.trim();
    const previewLocation = document.querySelector('#preview-location');
    previewLocation.textContent = location;
    previewLocation.hidden = !location;
    const summary = resume.summary.trim();
    document.querySelector('#preview-summary').textContent = summary;
    document.querySelector('#preview-summary-section').hidden = !summary;
    const contactMarkup = [];
    if (resume.phone.trim()) contactMarkup.push(`<span>Phone: ${escapeHtml(resume.phone.trim())}</span>`);
    if (resume.email.trim()) contactMarkup.push(`<span>Email: ${escapeHtml(resume.email.trim())}</span>`);
    if (resume.link.trim()) contactMarkup.push(`<span>${renderLink(resume.link)}</span>`);
    if (resume.github.trim()) contactMarkup.push(`<span>GitHub: ${renderLink(resume.github)}</span>`);
    document.querySelector('#preview-contact').innerHTML = contactMarkup.join('');
    renderEntries(resume.experience, 'experience');
    renderEntries(resume.education, 'education');
    renderEntries(resume.projects, 'projects');
    renderEntries(resume.achievements, 'achievements');
    renderEntries(resume.certificates, 'certificates');
    const skills = [...skillsList.querySelectorAll('[data-skill]')]
        .map((input) => input.value.trim()).filter(Boolean);
    document.querySelector('#preview-skills').innerHTML = skills.length
        ? skills.map((skill) => `<p class="skill-items">${escapeHtml(skill)}</p>`).join('')
        : '';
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
            if (name === 'template' && typeof value === 'string') {
                const option = [...form.querySelectorAll('input[name="template"]')]
                    .find((input) => input.value === value);
                if (option) option.checked = true;
            } else if (field && typeof value === 'string') {
                field.value = value;
            }
        }
        skillsList.replaceChildren();
        const skills = String(saved.skills || '').split(/[,\n]+/).map((skill) => skill.trim()).filter(Boolean);
        if (skills.length) skills.forEach((skill) => addSkill(skill));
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
const printButton = document.querySelector('#print-button');

function validateImportantDetails() {
    const fields = [
        { input: form.elements.namedItem('name'), message: 'Please enter your full name.' },
        { input: form.elements.namedItem('role'), message: 'Please enter your professional title.' },
        { input: form.elements.namedItem('email'), message: 'Please enter a valid email address.' },
        { input: form.elements.namedItem('phone'), message: 'Please enter your phone number.' },
        { input: form.elements.namedItem('summary'), message: 'Please add a short introduction to your profile.' }
    ];
    let firstInvalid = null;

    for (const { input, message } of fields) {
        const error = document.querySelector(`#${input.getAttribute('aria-describedby')}`);
        const valid = input.value.trim() && input.validity.valid;
        input.setAttribute('aria-invalid', String(!valid));
        error.textContent = valid ? '' : message;
        if (!valid && !firstInvalid) firstInvalid = input;
    }

    const skillInputs = [...skillsList.querySelectorAll('[data-skill]')];
    const hasSkills = skillInputs.some((input) => input.value.trim());
    document.querySelector('#skills-error').textContent = hasSkills ? '' : 'Please enter at least one skill.';
    for (const input of skillInputs) input.setAttribute('aria-invalid', String(!hasSkills));
    if (!hasSkills && !firstInvalid) firstInvalid = skillInputs[0];

    const projectInputs = [...document.querySelectorAll('[data-entry="projects"] [data-field="name"]')];
    const firstProject = projectInputs.find((input) => input.value.trim());
    const projectError = document.querySelector('#project-error');
    for (const input of projectInputs) {
        input.setAttribute('aria-invalid', String(!firstProject));
    }
    projectError.textContent = firstProject ? '' : 'Please add at least one project.';
    if (!firstProject && !firstInvalid) firstInvalid = projectInputs[0];

    if (firstInvalid) {
        firstInvalid.focus();
        firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return false;
    }
    return true;
}

for (const name of ['name', 'role', 'email', 'phone', 'summary']) {
    const input = form.elements.namedItem(name);
    const messages = {
        name: 'Please enter your full name.',
        role: 'Please enter your professional title.',
        email: 'Please enter a valid email address.',
        phone: 'Please enter your phone number.',
        summary: 'Please add a short introduction to your profile.'
    };

    const validateField = () => {
        const error = document.querySelector(`#${input.getAttribute('aria-describedby')}`);
        const valid = input.value.trim() && input.validity.valid;
        input.setAttribute('aria-invalid', String(!valid));
        error.textContent = valid ? '' : messages[name];
    };

    input.addEventListener('blur', validateField);
    input.addEventListener('input', () => {
        if (input.getAttribute('aria-invalid') === 'true') validateField();
    });
}

document.addEventListener('focusout', (event) => {
    if (!event.target.matches('[data-skill]')) return;
    const skillInputs = [...skillsList.querySelectorAll('[data-skill]')];
    const hasSkills = skillInputs.some((input) => input.value.trim());
    const error = document.querySelector('#skills-error');
    error.textContent = hasSkills ? '' : 'Please enter at least one skill.';
    for (const input of skillInputs) input.setAttribute('aria-invalid', String(!hasSkills));
});

form.addEventListener('input', (event) => {
    if (!event.target.matches('[data-skill]') || !document.querySelector('#skills-error').textContent) return;
    const hasSkills = [...skillsList.querySelectorAll('[data-skill]')].some((input) => input.value.trim());
    if (hasSkills) {
        document.querySelector('#skills-error').textContent = '';
        for (const input of skillsList.querySelectorAll('[data-skill]')) input.setAttribute('aria-invalid', 'false');
    }
});

form.addEventListener('input', (event) => {
    if (!event.target.matches('[data-entry="projects"] [data-field="name"]')) return;
    const projectInputs = [...document.querySelectorAll('[data-entry="projects"] [data-field="name"]')];
    const hasProject = projectInputs.some((input) => input.value.trim());
    document.querySelector('#project-error').textContent = hasProject
        ? ''
        : 'Please add at least one project.';
    for (const input of projectInputs) {
        input.setAttribute('aria-invalid', String(!hasProject));
    }
});

printButton.addEventListener('click', () => {
    if (validateImportantDetails()) window.print();
});

document.addEventListener('click', (event) => {
    const removeSkill = event.target.closest('.remove-skill');
    if (removeSkill) {
        removeSkill.closest('.skill-row').remove();
        if (!skillsList.children.length) addSkill();
        updateSkillLabels();
        render();
        scheduleSave();
        return;
    }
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

document.querySelector('#add-skill').addEventListener('click', () => {
    const input = addSkill();
    render();
    scheduleSave();
    input.focus();
});

const restored = restore();
if (!skillsList.children.length) addSkill();
if (!document.querySelector('[data-entry="experience"]')) addEntry('experience');
if (!document.querySelector('[data-entry="education"]')) addEntry('education');
if (!document.querySelector('[data-entry="projects"]')) addEntry('projects');
if (!document.querySelector('[data-entry="achievements"]')) addEntry('achievements');
if (!document.querySelector('[data-entry="certificates"]')) addEntry('certificates');
render();
if (!restored) save();