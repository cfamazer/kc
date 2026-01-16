const inventoryBody = document.getElementById("inventory-body");
const fileInput = document.getElementById("file-input");
const resetBtn = document.getElementById("reset-btn");

const inputs = {
  productionDays: document.getElementById("production-days"),
  listingDays: document.getElementById("listing-days"),
  safetyDays: document.getElementById("safety-days"),
  safetyUnits: document.getElementById("safety-units"),
  urgentThreshold: document.getElementById("urgent-threshold"),
};

const defaultRows = [
  {
    store: "US",
    product: "Protein Bottle",
    size: "500ml",
    weeklySales: 210,
    totalStock: 820,
    sellable: 420,
    inbound: 180,
  },
  {
    store: "JP",
    product: "Kitchen Gloves",
    size: "M",
    weeklySales: 140,
    totalStock: 560,
    sellable: 200,
    inbound: 90,
  },
];

const defaultSettings = {
  productionDays: 7,
  listingDays: 12,
  safetyDays: 21,
  safetyUnits: 0,
  urgentThreshold: 3,
};

let currentRows = [...defaultRows];

const parseNumber = (value) => {
  const normalized = String(value || "").replace(/,/g, "").trim();
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
};

const computeRow = (row, settings) => {
  const dailySales = row.weeklySales / 7;
  const coverage = dailySales > 0 ? (row.sellable + row.inbound) / dailySales : 0;
  const target = dailySales * (settings.productionDays + settings.listingDays + settings.safetyDays)
    + settings.safetyUnits;
  const replenish = Math.max(0, Math.ceil(target - row.sellable - row.inbound));
  let status = "安全";
  let statusClass = "status-safe";

  if (coverage <= settings.urgentThreshold) {
    status = "紧急";
    statusClass = "status-urgent";
  } else if (coverage <= settings.urgentThreshold + 7) {
    status = "关注";
    statusClass = "status-warning";
  }

  return {
    coverage: Number.isFinite(coverage) ? coverage : 0,
    replenish,
    status,
    statusClass,
  };
};

const renderTable = () => {
  const settings = getSettings();
  inventoryBody.innerHTML = "";

  currentRows.forEach((row) => {
    const result = computeRow(row, settings);
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${row.store}</td>
      <td>${row.product}</td>
      <td>${row.size}</td>
      <td>${row.weeklySales}</td>
      <td>${row.totalStock}</td>
      <td>${row.sellable}</td>
      <td>${row.inbound}</td>
      <td>${result.coverage.toFixed(1)} 天</td>
      <td>${result.replenish}</td>
      <td><span class="status-pill ${result.statusClass}">${result.status}</span></td>
    `;
    inventoryBody.appendChild(tr);
  });
};

const getSettings = () => ({
  productionDays: parseNumber(inputs.productionDays.value),
  listingDays: parseNumber(inputs.listingDays.value),
  safetyDays: parseNumber(inputs.safetyDays.value),
  safetyUnits: parseNumber(inputs.safetyUnits.value),
  urgentThreshold: parseNumber(inputs.urgentThreshold.value),
});

const parseCsv = (text) => {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  return lines.slice(1).map((line) => {
    const cells = line
      .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
      .map((cell) => cell.replace(/^"|"$/g, "").trim());
    return {
      store: cells[0] || "-",
      product: cells[1] || "-",
      size: cells[2] || "-",
      weeklySales: parseNumber(cells[3]),
      totalStock: parseNumber(cells[4]),
      sellable: parseNumber(cells[5]),
      inbound: parseNumber(cells[6]),
    };
  });
};

const handleFileUpload = (event) => {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const rows = parseCsv(e.target.result);
    currentRows = rows.length > 0 ? rows : [...defaultRows];
    renderTable();
  };
  reader.readAsText(file, "utf-8");
};

const applyDefaults = () => {
  Object.entries(defaultSettings).forEach(([key, value]) => {
    inputs[key].value = value;
  });
  currentRows = [...defaultRows];
  renderTable();
};

fileInput.addEventListener("change", handleFileUpload);
Object.values(inputs).forEach((input) => {
  input.addEventListener("input", renderTable);
});
resetBtn.addEventListener("click", applyDefaults);

applyDefaults();
