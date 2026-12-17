const { groups: demoGroups, teachers, lessons } = window.SCHEDULE_DATA;
let availableGroups = [...demoGroups];

const week = [
  { id: "mon", short: "Пн", name: "Понеділок" },
  { id: "tue", short: "Вт", name: "Вівторок" },
  { id: "wed", short: "Ср", name: "Середа" },
  { id: "thu", short: "Чт", name: "Четвер" },
  { id: "fri", short: "Пт", name: "П’ятниця" },
  { id: "sat", short: "Сб", name: "Субота" },
];
const cacheKey = "lpfc-schedule-cache-v1";
const groupKey = "lpfc-schedule-group-v1";
const teacherKey = "lpfc-schedule-teacher-v1";
const groupPicker = document.querySelector("#groupPicker");
const teacherPicker = document.querySelector("#teacherPicker");
const groupValue = document.querySelector("#groupValue");
const teacherValue = document.querySelector("#teacherValue");
const scheduleContent = document.querySelector("#scheduleContent");
const weekNav = document.querySelector("#weekNav");
const pickerSheet = document.querySelector("#pickerSheet");
const pickerTitle = document.querySelector("#pickerTitle");
const pickerSearch = document.querySelector("#pickerSearch");
const pickerOptions = document.querySelector("#pickerOptions");
const updateStatus = document.querySelector("#updateStatus");
const teacherOptions = ["Усі викладачі", ...teachers];
let selectedGroup = readPreference(groupKey, demoGroups[0]);
let selectedTeacher = readPreference(teacherKey, "Усі викладачі");
let selectedDay = Math.min(Math.max(new Date().getDay() - 1, 0), 5);
let pickerKind = "group";
let scheduleData = [];

if (!availableGroups.includes(selectedGroup)) selectedGroup = demoGroups[0];
if (!teacherOptions.includes(selectedTeacher)) selectedTeacher = "Усі викладачі";

function readPreference(key, fallback) {
  try { return localStorage.getItem(key) || fallback; } catch { return fallback; }
}

function savePreference(key, value) {
  try { localStorage.setItem(key, value); } catch { /* storage may be unavailable */ }
}

function dateForDay(index) {
  const now = new Date();
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + index);
  return new Intl.DateTimeFormat("uk-UA", { day: "numeric" }).format(monday);
}

function renderWeek() {
  weekNav.innerHTML = week.map((day, index) => `<button class="day-button" id="day-${day.id}" type="button" role="tab" aria-selected="${index === selectedDay}" aria-controls="scheduleContent" data-index="${index}"><span class="day-name">${day.short}</span><span class="day-date">${dateForDay(index)}</span></button>`).join("");
  weekNav.querySelectorAll("[data-index]").forEach((button) => button.addEventListener("click", () => {
    selectedDay = Number(button.dataset.index);
    renderWeek();
    renderSchedule();
  }));
}

function setFilterLabels() {
  groupValue.textContent = selectedGroup;
  teacherValue.textContent = selectedTeacher;
}

function minutes(time) {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

function currentLesson(lesson) {
  if (selectedDay !== Math.min(Math.max(new Date().getDay() - 1, 0), 5)) return false;
  const now = new Date();
  const current = now.getHours() * 60 + now.getMinutes();
  return current >= minutes(lesson.start) && current < minutes(lesson.end);
}

function typeClass(type) {
  if (type === "Лекція") return "lecture";
  if (type === "Практична") return "practice";
  return "generic";
}

function renderSchedule() {
  const day = week[selectedDay];
  const visible = scheduleData
    .filter((lesson) => lesson.group === selectedGroup)
    .filter((lesson) => lesson.day === day.id)
    .filter((lesson) => selectedTeacher === "Усі викладачі" || lesson.teacher === selectedTeacher)
    .sort((a, b) => a.period - b.period);

  if (!visible.length) {
    const saturday = day.id === "sat";
    scheduleContent.innerHTML = `<section class="empty-state"><h2>${saturday ? "У суботу пар немає" : "На цей день пар немає"}</h2><p>Оберіть інший день тижня.</p></section>`;
    return;
  }

  const rows = [];
  visible.forEach((lesson, index) => {
    const active = currentLesson(lesson);
    const [start, end] = [lesson.start, lesson.end];
    if (index > 0) {
      const gap = minutes(start) - minutes(visible[index - 1].end);
      if (gap > 0) rows.push(`<div class="break-row" aria-label="Перерва ${gap} хвилин"><span class="break-spacer"></span><span>Перерва ${gap} хв</span><span class="break-line"></span></div>`);
    }
    rows.push(`<article class="lesson-row${active ? " is-current" : ""}"><div class="lesson-time"><div class="lesson-start">${start}</div><div class="lesson-end">${end}</div><div class="lesson-number">${lesson.period} пара</div></div><div class="lesson-main">${active ? `<p class="now-label">Зараз, до ${end}</p>` : ""}<h2 class="lesson-subject">${lesson.subject}</h2><div class="lesson-type ${typeClass(lesson.type)}">${lesson.type}</div><div class="lesson-details"><span class="lesson-teacher">${lesson.teacher}</span><span class="lesson-room">${lesson.room}</span></div></div></article>`);
  });
  scheduleContent.innerHTML = rows.join("");
}

function openPicker(kind) {
  pickerKind = kind;
  const isGroup = kind === "group";
  pickerTitle.textContent = isGroup ? "Оберіть групу" : "Оберіть викладача";
  pickerSearch.placeholder = isGroup ? "Пошук групи" : "Пошук за прізвищем";
  pickerSearch.setAttribute("aria-label", pickerSearch.placeholder);
  pickerSearch.value = "";
  renderPickerOptions();
  pickerSheet.showModal();
  requestAnimationFrame(() => pickerSearch.focus());
}

function renderPickerOptions() {
  const isGroup = pickerKind === "group";
  const options = isGroup ? availableGroups : ["Усі викладачі", ...new Set(scheduleData.filter((lesson) => lesson.group === selectedGroup).map((lesson) => lesson.teacher))];
  const active = isGroup ? selectedGroup : selectedTeacher;
  const query = pickerSearch.value.trim().toLocaleLowerCase("uk-UA");
  const filtered = options.filter((option) => option.toLocaleLowerCase("uk-UA").includes(query));
  if (!filtered.length) {
    pickerOptions.innerHTML = `<p class="no-options">Нічого не знайдено</p>`;
    return;
  }
  pickerOptions.innerHTML = filtered.map((option) => `<button class="option-button" type="button" role="option" aria-selected="${option === active}" data-option="${option}">${option}</button>`).join("");
  pickerOptions.querySelectorAll("[data-option]").forEach((button) => button.addEventListener("click", () => {
    const value = button.dataset.option;
    if (pickerKind === "group") {
      selectedGroup = value;
      savePreference(groupKey, value);
      selectedTeacher = "Усі викладачі";
      savePreference(teacherKey, selectedTeacher);
      setFilterLabels();
      loadSchedule();
    } else {
      selectedTeacher = value;
      savePreference(teacherKey, value);
    }
    setFilterLabels();
    renderSchedule();
    pickerSheet.close();
  }));
}

function showLoading() {
  scheduleContent.innerHTML = `<div class="skeleton-row"><div class="skeleton-time"></div><div class="skeleton-lines"><div class="skeleton-line"></div><div class="skeleton-line short"></div></div></div><div class="skeleton-row"><div class="skeleton-time"></div><div class="skeleton-lines"><div class="skeleton-line"></div><div class="skeleton-line short"></div></div></div>`;
}

async function loadSchedule() {
  showLoading();
  const loadingDatabase = Boolean(window.scheduleDb);
  if (loadingDatabase) window.scheduleLoading?.begin();
  try {
    if (window.scheduleDb) {
      const remoteGroups = await window.scheduleDb.getGroups();
      if (remoteGroups.length) availableGroups = remoteGroups.map((group) => group.name || group.id);
      if (availableGroups.length && !availableGroups.includes(selectedGroup)) {
        selectedGroup = availableGroups[0];
        savePreference(groupKey, selectedGroup);
      }
      const remoteLessons = await window.scheduleDb.getLessons(selectedGroup);
      scheduleData = remoteLessons.length ? remoteLessons : (remoteGroups.length ? [] : lessons);
      updateStatus.textContent = remoteLessons.length ? "Розклад завантажено з Firebase" : "Для групи ще немає розкладу";
    } else {
      scheduleData = lessons;
      updateStatus.textContent = "Демо-розклад";
    }
    setFilterLabels();
    try { localStorage.setItem(`${cacheKey}:${selectedGroup}`, JSON.stringify(scheduleData)); } catch { /* storage may be unavailable */ }
    renderSchedule();
  } catch (error) {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(`${cacheKey}:${selectedGroup}`) || "null"); } catch { cached = null; }
    scheduleData = Array.isArray(cached) && cached.length ? cached : lessons;
    renderSchedule();
    updateStatus.textContent = cached ? "Офлайн-кеш розкладу" : "Демо-розклад · Firebase недоступний";
    console.warn("Could not load schedule from Firestore.", error);
  } finally {
    if (loadingDatabase) window.scheduleLoading?.end();
  }
}
groupPicker.addEventListener("click", () => openPicker("group"));
teacherPicker.addEventListener("click", () => openPicker("teacher"));
document.querySelector("#closePicker").addEventListener("click", () => pickerSheet.close());
pickerSearch.addEventListener("input", renderPickerOptions);
pickerSheet.addEventListener("click", (event) => { if (event.target === pickerSheet) pickerSheet.close(); });
window.addEventListener("online", () => { updateStatus.textContent = "Оновлено сьогодні о 07:45"; });
window.addEventListener("offline", () => { updateStatus.textContent = "Немає зв’язку · показано збережений розклад сьогодні о 07:45"; });

setFilterLabels();
renderWeek();
loadSchedule();
