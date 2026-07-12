const state = {
  dayIndex: Number(localStorage.getItem("scienceOpsDay") || "0"),
  answers: JSON.parse(localStorage.getItem("scienceOpsAnswers") || "{}"),
  wrongBank: JSON.parse(localStorage.getItem("scienceOpsWrongBank") || "{}"),
  zoom: 1
};

const REVIEW_INTERVALS = [1, 2, 4, 7];

const els = {
  dayLabel: document.getElementById("dayLabel"),
  scoreLabel: document.getElementById("scoreLabel"),
  xpLabel: document.getElementById("xpLabel"),
  missionTitle: document.getElementById("missionTitle"),
  missionBrief: document.getElementById("missionBrief"),
  topicLabel: document.getElementById("topicLabel"),
  sourceLabel: document.getElementById("sourceLabel"),
  typeLabel: document.getElementById("typeLabel"),
  dayNav: document.getElementById("dayNav"),
  targetLabel: document.getElementById("targetLabel"),
  correctLabel: document.getElementById("correctLabel"),
  shieldLabel: document.getElementById("shieldLabel"),
  radioFeed: document.getElementById("radioFeed"),
  paperTitle: document.getElementById("paperTitle"),
  imageAlert: document.getElementById("imageAlert"),
  questionImage: document.getElementById("questionImage"),
  answerArea: document.getElementById("answerArea"),
  checkAllBtn: document.getElementById("checkAllBtn"),
  zoomInBtn: document.getElementById("zoomInBtn"),
  zoomOutBtn: document.getElementById("zoomOutBtn"),
  resetZoomBtn: document.getElementById("resetZoomBtn")
};

function currentDay() {
  return window.SCIENCE_WEEK[state.dayIndex] || window.SCIENCE_WEEK[0];
}

function dayKey(day = currentDay()) {
  return `day${day.day}`;
}

function render() {
  const day = currentDay();
  const tasks = tasksForDay(day);
  localStorage.setItem("scienceOpsDay", String(state.dayIndex));
  els.dayLabel.textContent = `${day.day} / ${window.SCIENCE_WEEK.length}`;
  els.missionTitle.textContent = day.title;
  els.missionBrief.textContent = day.brief;
  els.topicLabel.textContent = day.topic;
  els.sourceLabel.textContent = day.source;
  els.typeLabel.textContent = `${tasks.filter((task) => task.type === "mcq").length} MCQ + ${tasks.filter((task) => task.type === "text").length} Fill-in`;
  els.paperTitle.textContent = day.source;
  els.imageAlert.hidden = true;
  els.questionImage.hidden = false;
  els.questionImage.src = day.image;
  els.questionImage.style.width = `${state.zoom * 100}%`;
  renderNav();
  renderTasks(day);
  updateScore();
  pushRadio("Radio: inspect the diagram, then answer.");
}

function renderNav() {
  els.dayNav.innerHTML = window.SCIENCE_WEEK.map((day, index) => (
    `<button type="button" class="${index === state.dayIndex ? "active" : ""}" data-day="${index}">Day ${day.day}</button>`
  )).join("");
  els.dayNav.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.dayIndex = Number(button.dataset.day);
      state.zoom = 1;
      render();
    });
  });
}

function renderTasks(day) {
  const tasks = tasksForDay(day);
  const saved = state.answers[dayKey(day)] || {};
  els.answerArea.innerHTML = tasks.map((task) => {
    const value = saved[task.id]?.value || "";
    if (task.type === "mcq") {
      const options = task.options || ["1", "2", "3", "4"];
      return `
        <article class="task-card" data-task="${task.id}">
          <div class="task-head">
            <h3>${escapeHtml(task.label)}</h3>
            <span class="badge">${task.review ? "REVIEW" : "READY"}</span>
          </div>
          ${task.prompt ? `<p class="task-prompt">${escapeHtml(task.prompt)}</p>` : ""}
          <div class="mcq-grid">
            ${options.map((option, index) => {
              const optionValue = String(index + 1);
              return `
              <button type="button" class="target-btn ${value === optionValue ? "selected" : ""}" data-value="${optionValue}">
                <strong>${optionValue}</strong>
                <span>${escapeHtml(option)}</span>
              </button>`;
            }).join("")}
          </div>
          <p class="feedback">${escapeHtml(task.explanation)}</p>
        </article>`;
    }
    return `
      <article class="task-card" data-task="${task.id}">
        <div class="task-head">
          <h3>${escapeHtml(task.label)}</h3>
          <span class="badge">${task.review ? "REVIEW" : "SELF-CHECK"}</span>
        </div>
        ${task.prompt ? `<p class="task-prompt">${escapeHtml(task.prompt)}</p>` : ""}
        <input class="text-answer" value="${escapeHtml(value)}" placeholder="Type your answer">
        <button type="button" class="secondary-btn reveal-btn">Show reference answer</button>
        <p class="feedback">Reference: ${escapeHtml(task.answer)}. ${escapeHtml(task.explanation)}</p>
      </article>`;
  }).join("");

  els.answerArea.querySelectorAll(".task-card").forEach((card) => {
    const task = tasks.find((item) => item.id === card.dataset.task);
    if (task.type === "mcq") {
      card.querySelectorAll(".target-btn").forEach((button) => {
        button.addEventListener("click", () => answerMcq(day, task, button.dataset.value, card));
      });
    } else {
      const input = card.querySelector(".text-answer");
      input.addEventListener("input", () => saveTextAnswer(day, task, input.value, false));
      input.addEventListener("blur", () => saveTextAnswer(day, task, input.value, true));
      card.querySelector(".reveal-btn").addEventListener("click", () => card.classList.toggle("show-feedback"));
    }
    restoreTaskState(day, task, card);
  });
}

function answerMcq(day, task, value, card) {
  saveAnswer(day, task.id, value, value === task.answer);
  updateWrongBank(day, task, value === task.answer);
  card.querySelectorAll(".target-btn").forEach((button) => button.classList.toggle("selected", button.dataset.value === value));
  restoreTaskState(day, task, card);
  const correct = value === task.answer;
  pushRadio(correct ? `Confirmed: ${task.label} hit.` : `Miss on ${task.label}. Review the diagram and option wording.`);
  updateScore();
}

function saveTextAnswer(day, task, value, trackWrong = true) {
  const normalized = normalize(value);
  const accepted = (task.accepted || [task.answer]).map(normalize);
  const correct = accepted.includes(normalized);
  saveAnswer(day, task.id, value, correct);
  if (trackWrong && value.trim()) updateWrongBank(day, task, correct);
  updateScore();
}

function saveAnswer(day, taskId, value, correct) {
  const key = dayKey(day);
  state.answers[key] ||= {};
  state.answers[key][taskId] = { value, correct };
  localStorage.setItem("scienceOpsAnswers", JSON.stringify(state.answers));
}

function restoreTaskState(day, task, card) {
  const saved = state.answers[dayKey(day)]?.[task.id];
  card.classList.remove("correct", "incorrect");
  const badge = card.querySelector(".badge");
  if (!saved || !saved.value) {
    if (badge) badge.textContent = task.review ? "REVIEW" : (task.type === "mcq" ? "READY" : "SELF-CHECK");
    return;
  }
  if (task.type === "text") {
    card.classList.toggle("correct", saved.correct);
    if (badge) badge.textContent = saved.correct ? "MATCH" : "CHECK";
    return;
  }
  card.classList.add(saved.correct ? "correct" : "incorrect");
  card.classList.add("show-feedback");
  if (badge) badge.textContent = saved.correct ? "HIT" : "MISS";
}

function updateScore() {
  const day = currentDay();
  const tasks = tasksForDay(day);
  const saved = state.answers[dayKey(day)] || {};
  const total = tasks.length;
  const correct = tasks.filter((task) => saved[task.id]?.correct).length;
  const answered = tasks.filter((task) => saved[task.id]?.value).length;
  const score = total ? Math.round((correct / total) * 100) : 0;
  els.scoreLabel.textContent = `${score}%`;
  els.targetLabel.textContent = `${answered}/${total}`;
  els.correctLabel.textContent = String(correct);
  els.shieldLabel.textContent = `${Math.max(0, 100 - (answered - correct) * 18)}%`;
  els.xpLabel.textContent = String(totalScore());
}

function tasksForDay(day) {
  return [...day.tasks, ...reviewTasksForDay(day)];
}

function reviewTasksForDay(day) {
  return Object.values(state.wrongBank)
    .filter((item) => item.dueDay <= day.day && item.originDay < day.day && item.stage < REVIEW_INTERVALS.length)
    .sort((a, b) => a.dueDay - b.dueDay || a.originDay - b.originDay)
    .slice(0, 5)
    .map((item) => ({
      ...item.task,
      id: `review_${item.key}`,
      label: `Review: ${item.task.label}`,
      review: true,
      originKey: item.key,
      explanation: `${item.task.explanation} Review interval: ${item.stage + 1}/${REVIEW_INTERVALS.length}.`
    }));
}

function updateWrongBank(day, task, correct) {
  const baseId = task.originKey || `${day.day}_${task.id}`;
  const taskSnapshot = {
    id: task.id.replace(/^review_/, ""),
    label: task.label.replace(/^Review:\s*/, ""),
    type: task.type,
    prompt: task.prompt,
    options: task.options,
    answer: task.answer,
    accepted: task.accepted,
    concept: task.concept || day.topic,
    explanation: task.explanation.replace(/\s*Review interval:.*$/, "")
  };

  if (!correct) {
    const existing = state.wrongBank[baseId];
    state.wrongBank[baseId] = {
      key: baseId,
      originDay: existing?.originDay || day.day,
      dueDay: Math.min(7, day.day + REVIEW_INTERVALS[0]),
      stage: 0,
      misses: (existing?.misses || 0) + 1,
      lastSeenDay: day.day,
      task: taskSnapshot
    };
  } else if (task.review && state.wrongBank[task.originKey]) {
    const item = state.wrongBank[task.originKey];
    item.stage += 1;
    item.lastSeenDay = day.day;
    if (item.stage >= REVIEW_INTERVALS.length || day.day >= 7) {
      delete state.wrongBank[task.originKey];
    } else {
      item.dueDay = Math.min(7, day.day + REVIEW_INTERVALS[item.stage]);
    }
  } else if (state.wrongBank[baseId]) {
    const item = state.wrongBank[baseId];
    item.stage = Math.min(item.stage + 1, REVIEW_INTERVALS.length);
    item.lastSeenDay = day.day;
    if (item.stage >= 2) delete state.wrongBank[baseId];
    else item.dueDay = Math.min(7, day.day + REVIEW_INTERVALS[item.stage]);
  }
  localStorage.setItem("scienceOpsWrongBank", JSON.stringify(state.wrongBank));
}

function totalScore() {
  return Object.values(state.answers).reduce((sum, dayAnswers) => {
    return sum + Object.values(dayAnswers).filter((answer) => answer.correct).length * 10;
  }, 0);
}

function normalize(value) {
  return String(value).toLowerCase().replace(/\s+/g, " ").replace(/[.;]/g, "").trim();
}

function pushRadio(message) {
  els.radioFeed.textContent = `Radio: ${message.replace(/^Radio:\s*/i, "")}`;
  els.radioFeed.classList.remove("pulse");
  void els.radioFeed.offsetWidth;
  els.radioFeed.classList.add("pulse");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

els.checkAllBtn.addEventListener("click", () => {
  const day = currentDay();
  const tasks = tasksForDay(day);
  document.querySelectorAll(".task-card").forEach((card) => {
    const task = tasks.find((item) => item.id === card.dataset.task);
    if (task?.type === "text") {
      const input = card.querySelector(".text-answer");
      saveTextAnswer(day, task, input.value, true);
      restoreTaskState(day, task, card);
    }
  });
  document.querySelectorAll(".task-card").forEach((card) => card.classList.add("show-feedback"));
  updateScore();
  pushRadio("Review complete. Check explanations before moving to the next day.");
});

els.zoomInBtn.addEventListener("click", () => {
  state.zoom = Math.min(1.8, state.zoom + 0.15);
  els.questionImage.style.width = `${state.zoom * 100}%`;
});

els.zoomOutBtn.addEventListener("click", () => {
  state.zoom = Math.max(0.7, state.zoom - 0.15);
  els.questionImage.style.width = `${state.zoom * 100}%`;
});

els.resetZoomBtn.addEventListener("click", () => {
  state.zoom = 1;
  els.questionImage.style.width = "100%";
});

els.questionImage.addEventListener("load", () => {
  els.imageAlert.hidden = true;
  els.questionImage.hidden = false;
});

els.questionImage.addEventListener("error", () => {
  els.questionImage.hidden = true;
  els.imageAlert.hidden = false;
  els.imageAlert.textContent = `Question image could not load: ${els.questionImage.getAttribute("src")}. Check that the assets/pages folder was uploaded to the GitHub repository root.`;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  });
}

render();
