// Fictional figures only, copied from the tracker's example data so the two always agree.
// The live tracker scores the complete dataset with your own profile.
const examples = [
  { name: "Juniper Research", gross: 9150, travel: 700, care: 0, payout: 20, days: 7.05 },
  { name: "Orchard Labs", gross: 11300, travel: 1050, care: 0, payout: 65, days: 8.1 },
  { name: "Bluebird Trials", gross: 6500, travel: 700, care: 0, payout: 30, days: 6.05 },
].map(study => ({ ...study, net: study.gross - study.travel - study.care }));
const choices = document.querySelector("#choices");
const rows = document.querySelector("#rows");
const explain = document.querySelector("#explain");
const money = value => "$" + Math.round(value).toLocaleString("en-US");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const unit = ["", "/mo", "/day"];
const score = (study, mode) => [study.net, study.net * 30 / study.payout, study.net / study.days][mode];

const items = new Map(examples.map(study => {
  const row = document.createElement("li");
  const name = document.createElement("span");
  const figure = document.createElement("strong");
  name.textContent = study.name;
  row.append(name, figure);
  return [study.name, { row, figure }];
}));

function rank(mode) {
  const ordered = [...examples].sort((a, b) => score(b, mode) - score(a, mode));
  const top = ordered[0];
  const before = new Map([...items].map(([key, { row }]) => [key, row.getBoundingClientRect().top]));
  for (const study of ordered) {
    const { row, figure } = items.get(study.name);
    figure.textContent = money(score(study, mode)) + unit[mode];
    row.style.setProperty("--ratio", score(study, mode) / score(top, mode));
    rows.append(row);
  }
  if (!reduced.matches) {
    for (const [key, { row }] of items) {
      const shift = before.get(key) - row.getBoundingClientRect().top;
      if (shift) row.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,.7,.2,1)" });
    }
  }
  explain.textContent = [
    `${top.name} keeps the most: ${money(top.gross)} gross, minus ${money(top.travel)} travel and ${money(top.care)} care.`,
    `${top.name} pays ${money(top.net)} net after ${top.payout} days. The 30-day rate compares speed; it isn’t recurring income.`,
    `${top.name} pays ${money(top.net)} net for about ${Math.round(top.days)} committed days: the most for each day away.`,
  ][mode];
  for (const button of choices.children) button.setAttribute("aria-pressed", Number(button.dataset.mode) === mode);
}
choices.hidden = false;
for (const button of choices.children) button.addEventListener("click", () => rank(Number(button.dataset.mode)));
rank(0);
