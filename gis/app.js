const STORAGE_KEY = "webgis_smkn2_state_v1";

const DEFAULT_DATA = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Gedung Utama SMKN 2", category: "gedung" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [110.3652, -7.7751],
          [110.3658, -7.7751],
          [110.3658, -7.7756],
          [110.3652, -7.7756],
          [110.3652, -7.7751]
        ]]
      }
    },
    {
      type: "Feature",
      properties: { name: "Lapangan Sekolah", category: "lapangan" },
      geometry: {
        type: "Polygon",
        coordinates: [[
          [110.3646, -7.7753],
          [110.3651, -7.7753],
          [110.3651, -7.7758],
          [110.3646, -7.7758],
          [110.3646, -7.7753]
        ]]
      }
    }
  ]
};

const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 20,
  attribution: "&copy; OpenStreetMap contributors"
});

const googleSatellite = L.tileLayer("https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}", {
  maxZoom: 20,
  subdomains: ["mt0", "mt1", "mt2", "mt3"],
  attribution: "&copy; Google Satellite"
});

const gedungLayer = L.featureGroup();
const lapanganLayer = L.featureGroup();

const map = L.map("map", {
  center: [-7.7754, 110.3652],
  zoom: 18,
  layers: [osm, gedungLayer, lapanganLayer]
});

L.control.layers(
  {
    "OpenStreetMap": osm,
    "Google Satellite": googleSatellite
  },
  {
    "Bidang Gedung": gedungLayer,
    "Bidang Lapangan": lapanganLayer
  }
).addTo(map);

const drawControl = new L.Control.Draw({
  edit: {
    featureGroup: L.featureGroup().addTo(map)
  },
  draw: {
    polygon: true,
    polyline: false,
    rectangle: true,
    circle: false,
    marker: false,
    circlemarker: false
  }
});

// Pisahkan layer edit agar tidak menggandakan fitur di peta
const editableGroup = drawControl.options.edit.featureGroup;
map.addControl(drawControl);

let activeLayer = null;

function styleByCategory(category) {
  if (category === "lapangan") {
    return { color: "#2E8B57", fillColor: "#2E8B57", fillOpacity: 0.35, weight: 2 };
  }
  return { color: "#2463A6", fillColor: "#2463A6", fillOpacity: 0.35, weight: 2 };
}

function bindFeatureEvents(layer, props) {
  layer.feature = layer.feature || { type: "Feature", properties: {} };
  layer.feature.properties = { ...props };
  layer.setStyle(styleByCategory(props.category));
  layer.bindPopup(`<strong>${props.name || "Tanpa Nama"}</strong><br>Kategori: ${props.category}`);
  layer.on("click", () => openModal(layer));
}

function clearLayers() {
  gedungLayer.clearLayers();
  lapanganLayer.clearLayers();
  editableGroup.clearLayers();
}

function loadGeoJSON(geoJsonData) {
  clearLayers();
  L.geoJSON(geoJsonData, {
    onEachFeature: (feature, layer) => {
      const props = feature.properties || { name: "Objek", category: "gedung" };
      bindFeatureEvents(layer, props);
      if (props.category === "lapangan") {
        lapanganLayer.addLayer(layer);
      } else {
        gedungLayer.addLayer(layer);
      }
      editableGroup.addLayer(layer);
    }
  });
}

function exportGeoJSON() {
  const features = [];
  editableGroup.eachLayer((layer) => {
    const geo = layer.toGeoJSON();
    geo.properties = layer.feature?.properties || { name: "Objek", category: "gedung" };
    features.push(geo);
  });
  return { type: "FeatureCollection", features };
}

const modal = document.getElementById("attrModal");
const objNameInput = document.getElementById("objName");
const objCategorySelect = document.getElementById("objCategory");

function openModal(layer) {
  activeLayer = layer;
  const props = layer.feature?.properties || { name: "", category: "gedung" };
  objNameInput.value = props.name || "";
  objCategorySelect.value = props.category || "gedung";
  modal.hidden = false;
}

function closeModal() {
  modal.hidden = true;
  activeLayer = null;
}

document.getElementById("btnCancelModal").addEventListener("click", closeModal);

document.getElementById("btnSaveModal").addEventListener("click", () => {
  if (!activeLayer) return;
  const newProps = {
    name: objNameInput.value.trim() || "Objek Tanpa Nama",
    category: objCategorySelect.value
  };

  gedungLayer.removeLayer(activeLayer);
  lapanganLayer.removeLayer(activeLayer);
  bindFeatureEvents(activeLayer, newProps);

  if (newProps.category === "lapangan") {
    lapanganLayer.addLayer(activeLayer);
  } else {
    gedungLayer.addLayer(activeLayer);
  }
  editableGroup.addLayer(activeLayer);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(exportGeoJSON()));
  closeModal();
});

map.on(L.Draw.Event.CREATED, (event) => {
  const layer = event.layer;
  const defaultProps = { name: "Objek Baru", category: "gedung" };
  bindFeatureEvents(layer, defaultProps);
  gedungLayer.addLayer(layer);
  editableGroup.addLayer(layer);
  openModal(layer);
});

map.on(L.Draw.Event.EDITED, () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(exportGeoJSON()));
});

map.on(L.Draw.Event.DELETED, (event) => {
  event.layers.eachLayer((layer) => {
    gedungLayer.removeLayer(layer);
    lapanganLayer.removeLayer(layer);
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(exportGeoJSON()));
});

// Browser tidak dapat menimpa file app.js di disk secara langsung; tombol ini menyimpan state lokal dan mengunduh salinan app.js baru
document.getElementById("btnSave").addEventListener("click", () => {
  const currentGeoJSON = exportGeoJSON();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(currentGeoJSON));

  const updatedSource = `const STORAGE_KEY = ${JSON.stringify(STORAGE_KEY)};\n\nconst DEFAULT_DATA = ${JSON.stringify(currentGeoJSON, null, 2)};\n\n` +
    document.currentScript.textContent.slice(document.currentScript.textContent.indexOf("const osm ="));

  const blob = new Blob([updatedSource], { type: "application/javascript;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "app.js";
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById("btnReset").addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  loadGeoJSON(DEFAULT_DATA);
});

const savedState = localStorage.getItem(STORAGE_KEY);
if (savedState) {
  try {
    loadGeoJSON(JSON.parse(savedState));
  } catch {
    loadGeoJSON(DEFAULT_DATA);
  }
} else {
  loadGeoJSON(DEFAULT_DATA);
}