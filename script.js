const defaults = {
  idleLimit: 5,
  idleCost: 0.5,
  tabCost: 3,
  taskPoints: 1,
  wrongPenalty: 2,
  finishBonus: 5
};

function setText(id, text) {
  document.getElementById(id).textContent = text;
}

function showTime(secs) {
  let minutes = Math.floor(secs / 60);
  let seconds = Math.floor(secs % 60);
  if (seconds < 10) {
    return minutes + ":0" + seconds;
  }
  return minutes + ":" + seconds;
}

function countType(events, type) {
  let count = 0;

  for (let i = 0; i < events.length; i++) {
    if (events[i].type === type) {
      count++;
    }
  }
  return count;
}

//still not sure if this entire works - test
function fill(timeline, start, end, label) {
  for (let s = Math.floor(start / 1000); s < Math.ceil(end / 1000) && s < timeline.length; s++) {
    timeline[s] = label;
  }
}
function makeTimeline(events, settings, totalSeconds) {
  let timeline = [];
  for (let s = 0; s < totalSeconds; s++) {
    timeline.push("active");
  }
  let times = [0];
  for (let i = 0; i < events.length; i++) {
    let type = events[i].type;
    if (type === "mouse"|| type === "key" || type === "click") {
      times.push(events[i].t);
    }
  }
  times.push(totalSeconds * 1000);
  for (let i = 1; i < times.length; i++) {
    if (times[i] - times[i - 1] >= settings.idleLimit * 1000) {
      fill(timeline, times[i - 1], times[i], "idle");
    }
  }
  for (let i = 0; i < events.length;i++) {
    if (events[i].type === "tab_leave") {
      fill(timeline, events[i].t, events[i].t + events[i].ms, "away");
    }
  }
  return timeline;
}

//working
function getScore(events, settings, totalSeconds) {
  let timeline = makeTimeline(events, settings, totalSeconds);

  let idleSecs = 0;
  let awaySecs = 0;

  for (let s = 0; s < timeline.length; s++) {
    if (timeline[s] === "idle") {
      idleSecs++;
    }
    if (timeline[s] === "away") {
      awaySecs++;
    }
  }

  let correct = 0;
  for (let i = 0; i < events.length; i++) {
    if (events[i].type === "task_complete" && events[i].correct) {
      correct++;
    }
  }
  let wrong = countType(events, "task_complete") - correct;
  let tabLeaves = countType(events, "tab_leave");
  let finishedAll = countType(events, "all_tasks_done") > 0;
  let score = 100;
  score = score - settings.idleCost * idleSecs;
  score = score - settings.tabCost * tabLeaves;
  score = score + settings.taskPoints * correct;
  score = score - settings.wrongPenalty * wrong;
  if (finishedAll) {
    score = score + settings.finishBonus;
  }
  if (score < 0) {
    score = 0;
  }

  return {
    score: Math.round(score * 10) / 10,
    idleSecs: idleSecs,
    awaySecs: awaySecs,
    tabLeaves: tabLeaves,
    right: correct,
    wrong: wrong,
    finishedAll: finishedAll,
    timeline: timeline
  };
}