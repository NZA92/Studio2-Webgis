window.addEventListener("load", () => {
  if (typeof map === "undefined" || typeof ol === "undefined") return;

  const initialExtent = [12233537.600949, -892226.448652, 12296531.666381, -851691.246318];

  // 1. Basemap Group (OSM, Google Satellite, Google Hybrid, CartoDB Light)
  const basemapGroup = new ol.layer.Group({
    title: "Basemap",
    fold: "open",
    layers: [
      new ol.layer.Tile({
        title: "CartoDB Light",
        type: "base",
        visible: false,
        source: new ol.source.XYZ({
          url: "https://{a-d}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
          attributions: "&copy; CartoDB &copy; OpenStreetMap"
        })
      }),
      new ol.layer.Tile({
        title: "Google Hybrid",
        type: "base",
        visible: false,
        source: new ol.source.XYZ({
          url: "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
          attributions: "&copy; Google"
        })
      }),
      new ol.layer.Tile({
        title: "Google Satellite",
        type: "base",
        visible: false,
        source: new ol.source.XYZ({
          url: "https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
          attributions: "&copy; Google"
        })
      }),
      new ol.layer.Tile({
        title: "OpenStreetMap",
        type: "base",
        visible: true,
        source: new ol.source.OSM()
      })
    ]
  });

  // Sisipkan basemap di bawah layer KPALL
  map.getLayers().insertAt(0, basemapGroup);

  // Atur transparansi awal layer KPALL agar basemap terlihat
  if (typeof lyr_KPALL_0 !== "undefined") {
    lyr_KPALL_0.setOpacity(0.75);
  }

  // 2. Layer Switcher + Legenda bawaan KPALL
  if (typeof LayerSwitcher !== "undefined") {
    map.addControl(
      new LayerSwitcher({
        tipLabel: "Layer & Legenda",
        collapseTipLabel: "Tutup Panel",
        activationMode: "click",
        startActive: false,
        groupSelectStyle: "children"
      })
    );
  }

  // 3. Kontrol Pelengkap: Skala, Fullscreen, Koordinat Kursor
  map.addControl(new ol.control.ScaleLine({ units: "metric" }));
  map.addControl(new ol.control.FullScreen());
  map.addControl(
    new ol.control.MousePosition({
      coordinateFormat: ol.coordinate.createStringXY(5),
      projection: "EPSG:4326",
      className: "custom-mouse-position",
      undefinedHTML: "&nbsp;"
    })
  );

  // 4. Judul Peta & Toolbar (Home, Lokasi Saya, Opacity)
  const mapEl = document.getElementById("map");

  const titleBox = document.createElement("div");
  titleBox.className = "map-title-box";
  titleBox.textContent = "Peta Penggunaan Lahan Kabupaten Kulon Progo";
  mapEl.appendChild(titleBox);

  const tools = document.createElement("div");
  tools.className = "custom-tools";
  tools.innerHTML = `
    <button type="button" id="btnHome" title="Kembali ke Tampilan Awal"><i class="fas fa-home"></i> Home</button>
    <button type="button" id="btnLocate" title="Lokasi Saya"><i class="fas fa-crosshairs"></i> Lokasi</button>
    <label class="opacity-box" title="Transparansi Layer">
      Opasitas
      <input type="range" id="opacitySlider" min="0" max="1" step="0.05" value="0.75">
    </label>
  `;
  mapEl.appendChild(tools);

  // Layer titik lokasi pengguna
  const locSource = new ol.source.Vector();
  const locLayer = new ol.layer.Vector({
    source: locSource,
    displayInLayerSwitcher: false,
    style: new ol.style.Style({
      image: new ol.style.Circle({
        radius: 7,
        fill: new ol.style.Fill({ color: "#e11d48" }),
        stroke: new ol.style.Stroke({ color: "#ffffff", width: 2 })
      })
    })
  });
  map.addLayer(locLayer);

  document.getElementById("btnHome").addEventListener("click", () => {
    map.getView().fit(initialExtent, { size: map.getSize(), duration: 400 });
  });

  document.getElementById("btnLocate").addEventListener("click", () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const coord = ol.proj.fromLonLat([pos.coords.longitude, pos.coords.latitude]);
      locSource.clear();
      locSource.addFeature(new ol.Feature(new ol.geom.Point(coord)));
      map.getView().animate({ center: coord, zoom: 16, duration: 400 });
    });
  });

  document.getElementById("opacitySlider").addEventListener("input", (e) => {
    if (typeof lyr_KPALL_0 !== "undefined") {
      lyr_KPALL_0.setOpacity(parseFloat(e.target.value));
    }
  });

  // Pastikan ukuran peta menyesuaikan iframe
  map.updateSize();
});