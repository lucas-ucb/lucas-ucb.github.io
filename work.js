const sentences = [
  "All the personal data should come with protections, regardless of whether the content is sensitive or not.",
  "Our insights net us $21,325,962.33 over FY2024, where we were able to use them for predicting market behavior.",
  "Please justify your use of technology as a store for your daily activities.",
  "How can we best exploit the blindness of the human worker and maximize productivity?",
  "There is a power asymmetry in who collects and ultimately stores data, as they gain more control over your priorities.",
  "As the technical landscape changes, so too will the digital databases that contain sensitive data.",
  "On Monday, there will be renewed calls to make our data collection process more transparent.",
  "Let's create another category to group our existing categories by how many sub-categories they contain.",
];

let running = false;
let startedAt = 0;
let events = [];
let timer;
let msgTimer;
let mouseMoves = 0;
let lastInput = 0;
let idle = false;
let hiddenAt = -1;
let item = 0;
let itemBegan = 0;

function time() {
  return Date.now() - startedAt;
}

function addEvent(event) {
  event.t = time();
  events.push(event);
}

// message at top and event log
function flag(text) {
  setText("flag", text);
  clearTimeout(msgTimer);
  msgTimer = setTimeout(function () {
    setText("flag", "");
  }, 3000);

  let li = document.createElement("li");
  li.textContent = showTime(time() / 1000) + "  " + text;
  document.getElementById("event-log").prepend(li);
}

function startShift() {
  startedAt = Date.now();
  running = true;
  document.getElementById("setup-screen").classList.add("hidden");
  document.getElementById("shift-screen").classList.remove("hidden");
  showItem();
  update();
  timer = setInterval(tick, 1000);
}

function endShift() {
  if (!running) {
    return;
  }
  running = false;
  clearInterval(timer);
  let shift = {
    seconds: Math.round(time() / 1000),
    events: events
  };
  localStorage.setItem("lastShift", JSON.stringify(shift));
  window.location.href = "report.html";
}

// TODO per sec (mayvbe change later)
function tick() {
  if (mouseMoves > 0) {
    addEvent({ type: "mouse", count: mouseMoves });
    mouseMoves = 0;
  }
  if (!idle && !document.hidden && time() - lastInput >= defaults.idleLimit * 1000) {
    idle = true;
    flag("Idle " + defaults.idleLimit + "s reached, logging");
  }
  update();
  if (time() >= 60000) {
    endShift();
  }
}

function noteInput() {
  if (idle) {
    flag("Idle " + Math.round((time() - lastInput) / 1000) + "s, logged");
    idle = false;
  }
  lastInput = time();
}

function update() {
  let result = getScore(events, defaults, Math.floor(time() / 1000));
  let done = result.right + result.wrong;
  let keys = countType(events, "key");

  let mouse = mouseMoves;
  for (let i = 0; i < events.length; i++) {
    if (events[i].type === "mouse") {
      mouse = mouse + events[i].count;
    }
  }

  let timeLeft = Math.ceil(60 - time() / 1000);
  if (timeLeft < 0) {
    timeLeft = 0;
  }
  setText("timer", showTime(timeLeft));
  setText("live-score", result.score);
  setText("stat-tasks", done);
  if (done > 0) {
    setText("stat-accuracy", Math.round(result.right / done * 100) + "%");
  }
  setText("stat-keys", keys);
  if (time() > 0) {
    setText("stat-keyrate", Math.round(keys / (time() / 60000)));
  }
  setText("stat-clicks", countType(events, "click"));
  setText("stat-mouse", mouse);
  setText("stat-idle", result.idleSecs);
  setText("stat-leaves", result.tabLeaves);
}

document.addEventListener("mousemove", function () {
  if (running) {
    mouseMoves++;
    noteInput();
  }
});

document.addEventListener("click", function () {
  if (running) {
    addEvent({ type: "click" });
    noteInput();
  }
});

document.addEventListener("keydown", function (e) {
  if (running) {
    addEvent({ type: "key"});
    noteInput();
  }
});

document.addEventListener("visibilitychange", function () {
  if (!running) {
    return;
  }
  if (document.hidden) {
    hiddenAt = time();
  } else if (hiddenAt !== -1) {
    let length = time() - hiddenAt;
    events.push({ t: hiddenAt, type: "tab_leave", ms: length });
    flag("Left tab " + Math.round(length / 1000) + "s, logged");
    hiddenAt = -1;
    noteInput();
  }
});

function showItem() {
  itemBegan = time();
  setText("sentence", sentences[item]);
  document.getElementById("answer").value = "";
  document.getElementById("answer").focus();
}

function checkAnswer() {
  finishItem(document.getElementById("answer").value.trim() === sentences[item]);
}

function finishItem(correct) {
  addEvent({ type: "task_complete", correct: correct, ms: time() - itemBegan });
  if (correct) {
    flag("Item done, correct");
  } else {
    flag("Item done, wrong");
  }
  item++;
  if (item === sentences.length) {
    addEvent({ type: "all_tasks_done" });
    endShift();
  } else {
    showItem();
    update();
  }
}
