/*
 * Visor web de incidencias urbanas de Huancayo.
 * Este archivo contiene los datos iniciales y toda la lógica del mapa.
 */

// Datos proporcionados para la práctica. Las coordenadas están expresadas en grados.
const reportesBase = [
  { id: "01", tipo: "Bache", lat: -12.0650, lng: -75.2050, prioridad: "Alta", estado: "Atendido", nivelAtencion: 3 },
  { id: "02", tipo: "Fuga", lat: -12.0680, lng: -75.2030, prioridad: "Alta", estado: "Pendiente", nivelAtencion: 3 },
  { id: "03", tipo: "Luminaria", lat: -12.0700, lng: -75.2055, prioridad: "Media", estado: "Pendiente", nivelAtencion: 2 },
  { id: "04", tipo: "Bache", lat: -12.0760, lng: -75.2120, prioridad: "Baja", estado: "Pendiente", nivelAtencion: 1 },
  { id: "05", tipo: "Fuga", lat: -12.0520, lng: -75.2200, prioridad: "Media", estado: "Pendiente", nivelAtencion: 2 },
  { id: "06", tipo: "Luminaria", lat: -12.0610, lng: -75.2040, prioridad: "Baja", estado: "Pendiente", nivelAtencion: 1 }
];

// Se reutiliza el mismo color para los marcadores, popups y la leyenda.
const COLORES_TIPO = {
  Bache: "#8B4513",
  Fuga: "#1E90FF",
  Luminaria: "#FFD700"
};

// Centro y zoom originales, utilizados también por el botón de vista inicial.
const VISTA_INICIAL = {
  centro: [-12.0667, -75.2049],
  zoom: 15
};

// Aquí se guardan los reportes que agrega el usuario durante la sesión.
const nuevosReportes = [];

// Crear el mapa y añadir la capa base de OpenStreetMap con atribución.
const mapa = L.map("mapa").setView(VISTA_INICIAL.centro, VISTA_INICIAL.zoom);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  maxZoom: 19
}).addTo(mapa);

// Todos los marcadores, iniciales y nuevos, pertenecen a este único grupo.
const grupoReportes = L.featureGroup().addTo(mapa);

// Elementos del panel que se actualizan durante el uso de la página.
const selectorTipo = document.getElementById("tipoIncidencia");
const elementoContador = document.getElementById("contador");
const elementoMensaje = document.getElementById("mensaje");

// Construye una tabla emergente con todos los atributos de un reporte base.
function crearPopupBase(reporte) {
  return `
    <strong>Reporte ${reporte.id}</strong>
    <table class="tabla-popup">
      <tbody>
        <tr><th>ID</th><td>${reporte.id}</td></tr>
        <tr><th>Tipo</th><td>${reporte.tipo}</td></tr>
        <tr><th>Prioridad</th><td>${reporte.prioridad}</td></tr>
        <tr><th>Estado</th><td>${reporte.estado}</td></tr>
        <tr><th>Nivel de atención</th><td>${reporte.nivelAtencion}</td></tr>
        <tr><th>Latitud</th><td>${reporte.lat.toFixed(4)}</td></tr>
        <tr><th>Longitud</th><td>${reporte.lng.toFixed(4)}</td></tr>
      </tbody>
    </table>`;
}

// Agrega un marcador circular con borde negro y el color correspondiente al tipo.
function agregarMarcador(reporte, contenidoPopup) {
  const marcador = L.circleMarker([reporte.lat, reporte.lng], {
    radius: 9,
    color: "#000000",
    weight: 1.5,
    fillColor: COLORES_TIPO[reporte.tipo],
    fillOpacity: 0.9
  });
  marcador.bindPopup(contenidoPopup);
  grupoReportes.addLayer(marcador);
  return marcador;
}

// Dibujar los seis reportes base en el grupo compartido.
reportesBase.forEach((reporte) => {
  agregarMarcador(reporte, crearPopupBase(reporte));
});

// La leyenda se presenta en la esquina inferior derecha del mapa.
const controlLeyenda = L.control({ position: "bottomright" });
controlLeyenda.onAdd = function () {
  const contenedor = L.DomUtil.create("div", "leyenda");
  contenedor.innerHTML = `
    <h2>Tipos de incidencia</h2>
    <div><span class="muestra-color" style="background:${COLORES_TIPO.Bache}"></span>Bache</div>
    <div><span class="muestra-color" style="background:${COLORES_TIPO.Fuga}"></span>Fuga</div>
    <div><span class="muestra-color" style="background:${COLORES_TIPO.Luminaria}"></span>Luminaria</div>`;
  return contenedor;
};
controlLeyenda.addTo(mapa);

// El contador siempre refleja reportes base más reportes agregados en esta sesión.
function actualizarContador() {
  elementoContador.textContent = `Total de reportes: ${reportesBase.length + nuevosReportes.length}`;
}
actualizarContador();

// Al hacer clic se valida el tipo y, si corresponde, se registra una nueva incidencia.
mapa.on("click", (evento) => {
  const tipo = selectorTipo.value;

  if (!tipo) {
    elementoMensaje.textContent = "Primero seleccione el tipo de incidencia";
    return;
  }

  elementoMensaje.textContent = "";
  const siguienteNumero = reportesBase.length + nuevosReportes.length + 1;
  const fecha = new Date().toLocaleString("es-PE");
  const nuevoReporte = {
    id: String(siguienteNumero).padStart(2, "0"),
    tipo: tipo,
    lat: evento.latlng.lat,
    lng: evento.latlng.lng,
    fecha: fecha
  };

  nuevosReportes.push(nuevoReporte);

  const popupNuevo = `
    <strong>Nuevo reporte</strong>
    <table class="tabla-popup">
      <tbody>
        <tr><th>ID</th><td>${nuevoReporte.id}</td></tr>
        <tr><th>Tipo</th><td>${nuevoReporte.tipo}</td></tr>
        <tr><th>Latitud</th><td>${nuevoReporte.lat.toFixed(5)}</td></tr>
        <tr><th>Longitud</th><td>${nuevoReporte.lng.toFixed(5)}</td></tr>
        <tr><th>Fecha/hora</th><td>${nuevoReporte.fecha}</td></tr>
      </tbody>
    </table>`;

  const marcadorNuevo = agregarMarcador(nuevoReporte, popupNuevo);
  actualizarContador();
  console.log(nuevosReportes);
  marcadorNuevo.openPopup();
});

// Encuadrar todos los puntos existentes dentro del área visible.
document.getElementById("verTodos").addEventListener("click", () => {
  mapa.fitBounds(grupoReportes.getBounds(), { padding: [40, 40] });
});

// Volver al centro y zoom definidos al inicio del archivo.
document.getElementById("vistaInicial").addEventListener("click", () => {
  mapa.flyTo(VISTA_INICIAL.centro, VISTA_INICIAL.zoom);
});
