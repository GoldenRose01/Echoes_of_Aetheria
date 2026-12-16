// Vista "Regole": navigazione tra partita e regolamento, indice delle carte con ricerca.
// La logica di gioco e il rendering della partita stanno in ./game.js.
import { NODES, CATALYSTS, DISTORTIONS } from "./data.js";

const rulesView = document.getElementById("rules-view");
const gameViews = [document.getElementById("setup"), document.getElementById("game")];

function switchView(rules) {
  rulesView.classList.toggle("hidden", !rules);
  gameViews.forEach((view) => { view.style.display = rules ? "none" : ""; });
  document.getElementById("play-tab").setAttribute("aria-current", rules ? "false" : "page");
  document.getElementById("rules-tab").setAttribute("aria-current", rules ? "page" : "false");
  if (rules) rulesView.scrollIntoView({ block: "start" });
}

document.getElementById("rules-tab").addEventListener("click", () => switchView(true));
document.getElementById("play-tab").addEventListener("click", () => switchView(false));
document.getElementById("return-game").addEventListener("click", () => switchView(false));
document.getElementById("rules-button").addEventListener("click", () => {
  document.getElementById("rules-dialog").close();
  switchView(true);
});

const content = document.getElementById("rules-content");
document.querySelectorAll("#rules-dialog p").forEach((p) => content.append(p.cloneNode(true)));
content.insertAdjacentHTML("beforeend", `
  <p><strong>Limite mano.</strong> Alla fine del turno scarta fino a restare con 7 carte.</p>
  <p><strong>Mazzo esaurito.</strong> Gli scarti vengono rimescolati. Le carte ancora sui Nodi restano sul terreno.</p>
  <h2>Requisiti dei Nodi</h2>
  <ul>${NODES.map((node) => `<li><strong>${node.name}:</strong> ${node.universal ? "2 potenza in almeno 3 elementi diversi" : Object.entries(node.requirements).map(([element, value]) => element + " " + value).join(", ")}</li>`).join("")}</ul>
  <h2>Effetti delle carte</h2>
  ${[...CATALYSTS, ...DISTORTIONS].map((card) => `<details><summary>${card.id} · ${card.name}</summary><p>${card.effect}</p></details>`).join("")}
`);

const searchLabel = document.createElement("label");
searchLabel.textContent = "Cerca una carta o un effetto";
const searchInput = document.createElement("input");
searchInput.type = "search";
searchInput.placeholder = "Nome, elemento, effetto...";
searchLabel.append(searchInput);
content.querySelectorAll("h2")[1].after(searchLabel);
searchInput.addEventListener("input", () => {
  const query = searchInput.value.trim().toLocaleLowerCase("it");
  content.querySelectorAll("details").forEach((detail) => {
    detail.hidden = !detail.textContent.toLocaleLowerCase("it").includes(query);
  });
});
