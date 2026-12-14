let shift = JSON.parse(localStorage.getItem("lastShift"));
let settings = {};
let result;
const sliders = ["idleLimit", "idleCost", "tabCost", "taskPoints", "wrongPenalty", "finishBonus"];

function round(number) {
  return Math.round(number * 10) / 10;
}

function idleStretches() {
  let periods = [];
  let length = 0;
  // this goes 1 past the end to avoid annoying bug
  for (let s = 0; s <= result.timeline.length; s++) {
    if (result.timeline[s] === "idle") {
      length++;
    } else if (length > 0) {
      periods.push({ start: s - length, length: length });
      length = 0;
    }
  }
  return periods;
}

function sliderMoved(slider) {
  settings[slider.id] = Number(slider.value);
  showReport();
}

function resetSliders() {
  for (let i = 0; i < sliders.length; i++) {
    settings[sliders[i]] = defaults[sliders[i]];

    document.getElementById(sliders[i]).value = defaults[sliders[i]];
  }
  showReport();
}

function showReport() {
  let total = shift.seconds;
  result = getScore(shift.events, settings, total);

  setText("score", result.score);
  let rating = document.getElementById("rating");
  if (result.score >= 90) {
    rating.textContent = "Excellent";
  } else if (result.score >= 70) {
    rating.textContent = "Acceptable";
  } else if (result.score >= 50) {
    rating.textContent = "Needs improvement";
  } else {
    rating.textContent = "Unacceptable";
  }
//working text for the formula (fragile do not touch)
  let bonus = 0;
  if (result.finishedAll) {
    bonus = settings.finishBonus;
  }
  setText("formula", "Score = 100" +
    " - " + settings.idleCost + " x " + result.idleSecs + " idle seconds" +
    " - " + settings.tabCost + " x " + result.tabLeaves + " tab leaves" +
    " + " + settings.taskPoints + " x " + result.right + " correct tasks" +
    " - " + settings.wrongPenalty + " x " + result.wrong + " wrong tasks" +
    " + " + bonus + " completion bonus = " + result.score);

  for (let i = 0; i < sliders.length; i++) {
    setText(sliders[i] + "-value", settings[sliders[i]]);
  }

  let html = "";
  for (let s = 0; s < result.timeline.length; s++) {
    html += '<div class="seg-' + result.timeline[s] + '" title="' + showTime(s) + " " + result.timeline[s] + '"></div>';
  }
  document.getElementById("timeline").innerHTML = html;
  setText("timeline-end", showTime(total));

  showIncidents();
}

function showIncidents() {
  let incidents = [];
  let idlePeriods = idleStretches();
  for (let i = 0; i < idlePeriods.length; i++) {
    incidents.push({ t: idlePeriods[i].start, text: "Idle for " + idlePeriods[i].length + "s" });
  }
  for (let i = 0; i < shift.events.length; i++) {
    let e = shift.events[i];

    if (e.type === "tab_leave") {
      incidents.push({ t: e.t / 1000, text: "Left the tab for " + Math.round(e.ms / 1000) + "s" });
    }
    if (e.type === "task_complete" && !e.correct) {
      incidents.push({ t: e.t / 1000, text: "Wrong answer on a task" });
    }
  }
  incidents.sort(function (a, b) {
    return a.t - b.t;
  });

  let html = "";
  for (let i = 0; i < incidents.length; i++) {
    html += "<li>" + showTime(incidents[i].t) + " - " + incidents[i].text + "</li>";
  }
  
  if (incidents.length === 0) {
    html = "<li>No incidents</li>";
  }
  document.getElementById("incidents").innerHTML = html;
}

function showTaskTable() {
  let html = "<tr><th>#</th><th>Finished at</th><th>Time taken</th><th>Result</th></tr>"; //dont touch
  let number = 0;
  for (let i = 0; i < shift.events.length; i++) {
    let e = shift.events[i];
    if (e.type === "task_complete") {
      number++;
      let text = "Wrong";
      if (e.correct) {
        text = "Correct";
      }
      html += "<tr><td>" + number + "</td><td>" + showTime(e.t / 1000) + "</td><td>" + round(e.ms / 1000) + "s</td><td>" + text + "</td></tr>";
    }
  }
  if (number === 0) {
    html += '<tr><td colspan="4">No tasks were finished.</td></tr>';
  }
  document.getElementById("task-table").innerHTML = html;
}

if (shift === null) {
  document.getElementById("no-data").classList.remove("hidden");
} else {
  document.getElementById("report").classList.remove("hidden");
  showTaskTable();
  resetSliders();
}
