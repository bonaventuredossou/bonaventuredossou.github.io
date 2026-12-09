const byId = id => document.getElementById(id);
const read = id => Number(byId(id).value);
const write = (id, value) => { byId(id).textContent = value; };
const sigmoid = logit => 1 / (1 + Math.exp(-logit));
const nats = probability => probability === 0 ? 0 : -probability * Math.log(probability);
const binaryEntropy = probability => nats(probability) + nats(1 - probability);
const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
const fixed = (value, digits) => value.toFixed(digits).replace("-", "−");
const pct = (probability, digits = 1) => fixed(100 * probability, digits) + "%";

function metrics(id, entries) {
  byId(id).replaceChildren(...entries.map(([name, value]) => {
    const item = document.createElement("div");
    const label = document.createElement("dt");
    const display = document.createElement("dd");
    label.textContent = name;
    display.textContent = value;
    item.append(label, display);
    return item;
  }));
}

function bars(id, entries) {
  byId(id).replaceChildren(...entries.map(([name, probability]) => {
    const row = document.createElement("div");
    const label = document.createElement("span");
    const track = document.createElement("span");
    const bar = document.createElement("span");
    const display = document.createElement("strong");
    label.textContent = name;
    track.className = "recat-track";
    track.setAttribute("aria-hidden", "true");
    bar.style.width = (100 * probability) + "%";
    display.textContent = pct(probability, 2);
    track.append(bar);
    row.append(label, track, display);
    return row;
  }));
}

function signals() {
  const token = read("token") / 100;
  const verdict = read("verdict") / 100;
  const rest = 1 - token;
  const distribution = [token, rest / 4, rest / 2, rest / 4];
  write("token-value", pct(token, 0));
  write("verdict-value", pct(verdict, 0));
  metrics("signal-values", [
    ["Mean log-likelihood", fixed(Math.log(token), 4)],
    ["Mean entropy", fixed(distribution.reduce((sum, p) => sum + nats(p), 0), 4) + " nat"],
    ["Minimum token probability", pct(token)],
    ["P(True)", pct(verdict)]
  ]);
}

function logit() {
  const selected = [...byId("logit-terms").querySelectorAll("input:checked")];
  const total = selected.reduce((sum, input) => sum + Number(input.value), 0);
  write("logit-result", "Logit " + fixed(total, 2) + " · Probability " + pct(sigmoid(total)));
}

function bayes() {
  const prior = read("prior") / 100;
  const first = prior * .60;
  const second = (1 - prior) * .33;
  write("prior-value", pct(prior, 0));
  metrics("bayes-values", [
    ["Posterior weight on θ₁", pct(first / (first + second))],
    ["Posterior weight on θ₂", pct(second / (first + second))]
  ]);
}

function uncertaintyMetrics(id, probabilities) {
  const predictive = mean(probabilities);
  const disagreement = Math.max(0, binaryEntropy(predictive) - mean(probabilities.map(binaryEntropy)));
  const cautious = Math.max(0, predictive - Math.sqrt(disagreement / (2 * .1)));
  metrics(id, [
    ["Predictive mean", pct(predictive)],
    ["Epistemic mutual information", fixed(disagreement, 4) + " nat"],
    ["Cautious score (δ = 0.1)", pct(cautious)]
  ]);
}

function draws() {
  const center = read("center");
  const spread = read("spread");
  const logits = [-1, 1, -.3, .3].map(draw => center + spread * draw);
  const probabilities = logits.map(sigmoid);
  write("center-value", fixed(center, 2));
  write("spread-value", fixed(spread, 2));
  bars("draw-values", logits.map((value, index) => ["Draw " + (index + 1) + " · logit " + fixed(value, 2), probabilities[index]]));
  uncertaintyMetrics("draw-summary", probabilities);
}

function disagreement() {
  const distance = read("distance");
  const probabilities = [.25 - distance / 100, .25 + distance / 100];
  write("distance-value", distance + (distance === 1 ? " point" : " points"));
  bars("uncertainty-values", probabilities.map((p, index) => ["Draw " + (index + 1), p]));
  uncertaintyMetrics("uncertainty-summary", probabilities);
}

function risk() {
  const keep = read("keep");
  const errors = [0, 1, 0, 1].slice(0, keep).reduce((sum, error) => sum + error, 0);
  write("keep-value", String(keep));
  write("risk-result", "Coverage " + pct(keep / 4, 0) + " · Risk " + pct(errors / keep) + " (" + errors + " of " + keep + " incorrect).");
}

for (const [ids, update] of [
  [["token", "verdict"], signals], [["logit-terms"], logit], [["prior"], bayes],
  [["center", "spread"], draws], [["distance"], disagreement], [["keep"], risk]
]) {
  ids.forEach(id => byId(id).addEventListener("input", update));
  update();
}

byId("signal-reset").addEventListener("click", () => {
  byId("token").value = "80";
  byId("verdict").value = "90";
  signals();
});
byId("draw-reset").addEventListener("click", () => {
  byId("center").value = "-.90";
  byId("spread").value = ".60";
  draws();
});

const confidenceButton = byId("confidence-apply");
confidenceButton.hidden = false;
confidenceButton.addEventListener("click", () => {
  const comparison = confidenceButton.closest(".confidence-comparison");
  comparison.classList.remove("is-demonstrating");
  requestAnimationFrame(() => requestAnimationFrame(() => {
    comparison.classList.add("is-demonstrating");
  }));
  write("confidence-caption", "Still A. After recalibration, confidence falls from 90% to 29.7%.");
  confidenceButton.textContent = "Replay recalibration";
});
