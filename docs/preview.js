// Fictional figures only. The live tracker scores the complete dataset.
const examples = [
  { name: "Juniper", gross: 10000, travel: 900, care: 700, payout: 60, days: 16 },
  { name: "Bluebird", gross: 6600, travel: 400, care: 200, payout: 15, days: 8 },
  { name: "Orchard", gross: 5200, travel: 200, care: 0, payout: 25, days: 4 },
];
const choices = document.querySelector("#choices");
const rows = document.querySelector("#rows");
const money = value => "$" + Math.round(value).toLocaleString("en-US");
function rank(mode) {
  const studies = examples.map(study => {
    const net = study.gross - study.travel - study.care;
    return { ...study, net, value: [net, net * 30 / study.payout, net / study.days][mode] };
  }).sort((a,b) => b.value - a.value);
  const top = studies[0];
  rows.replaceChildren(...studies.map(study => {
    const row = document.createElement("li");
    const number = document.createElement("strong");
    number.textContent = money(study.value) + ["", "/mo", "/day"][mode];
    row.style.setProperty("--ratio", study.value / top.value);
    row.append(study.name, number);
    return row;
  }));
  document.querySelector("#explain").textContent = [
    `${top.name} keeps the most. Subtract ${money(top.travel)} travel and ${money(top.care)} care from ${money(top.gross)} gross.`,
    `${top.name} pays ${money(top.net)} net in ${top.payout} days. The 30-day rate compares speed. It isn’t recurring income.`,
    `${top.name} pays ${money(top.net)} net for ${top.days} committed days. That gives the most per day away.`,
  ][mode];
  for (const button of choices.children) button.setAttribute("aria-pressed", Number(button.dataset.mode) === mode);
}
choices.hidden = false;
for (const button of choices.children) button.addEventListener("click", () => rank(Number(button.dataset.mode)));
rank(0);
