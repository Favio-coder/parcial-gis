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
const grupoAreas = L.featureGroup().addTo(mapa);
const marcadoresReportes = [];

// Elementos del panel que se actualizan durante el uso de la página.
const selectorTipo = document.getElementById("tipoIncidencia");
const selectorFiltro = document.getElementById("filtroTipo");
const elementoContador = document.getElementById("contador");
const elementoContadorAreas = document.getElementById("contadorAreas");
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
  marcadoresReportes.push({ marcador: marcador, tipo: reporte.tipo });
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
  elementoContador.textContent = reportesBase.length + nuevosReportes.length;
}
actualizarContador();

// El filtro oculta o muestra marcadores sin quitarlos del grupo de reportes.
function aplicarFiltro() {
  const tipoElegido = selectorFiltro.value;
  let cantidadVisible = 0;

  marcadoresReportes.forEach((elemento) => {
    const mostrar = tipoElegido === "Todos" || elemento.tipo === tipoElegido;
    if (mostrar) {
      cantidadVisible += 1;
      if (!mapa.hasLayer(elemento.marcador)) {
        mapa.addLayer(elemento.marcador);
      }
    } else if (mapa.hasLayer(elemento.marcador)) {
      mapa.removeLayer(elemento.marcador);
    }
  });

  const nombreFiltro = tipoElegido === "Todos" ? "todos los tipos" : tipoElegido;
  elementoMensaje.textContent = `Filtro: ${nombreFiltro}. Se muestran ${cantidadVisible} de ${marcadoresReportes.length} reportes.`;
}

selectorFiltro.addEventListener("change", aplicarFiltro);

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
  aplicarFiltro();
  console.log(nuevosReportes);
  if (mapa.hasLayer(marcadorNuevo)) {
    marcadorNuevo.openPopup();
  }
});

// Traducir al español los controles y mensajes de Leaflet.draw.
L.drawLocal.draw.toolbar.actions.title = "Cancelar el dibujo";
L.drawLocal.draw.toolbar.actions.text = "Cancelar";
L.drawLocal.draw.toolbar.buttons.polygon = "Dibujar un área poligonal";
L.drawLocal.draw.toolbar.buttons.rectangle = "Dibujar un área rectangular";
L.drawLocal.draw.toolbar.buttons.circle = "Dibujar un área circular";
L.drawLocal.draw.handlers.polygon.tooltip.start = "Haz clic para iniciar el área.";
L.drawLocal.draw.handlers.polygon.tooltip.cont = "Haz clic para agregar vértices al área.";
L.drawLocal.draw.handlers.polygon.tooltip.end = "Haz clic en el primer punto para cerrar el área.";
L.drawLocal.draw.handlers.rectangle.tooltip.start = "Haz clic y arrastra para dibujar el rectángulo.";
L.drawLocal.draw.handlers.rectangle.tooltip.end = "Suelta el botón para terminar el rectángulo.";
L.drawLocal.draw.handlers.circle.tooltip.start = "Haz clic y arrastra para dibujar el círculo.";
L.drawLocal.draw.handlers.circle.tooltip.end = "Suelta el botón para terminar el círculo.";
L.drawLocal.edit.toolbar.actions.save.title = "Guardar los cambios";
L.drawLocal.edit.toolbar.actions.save.text = "Guardar";
L.drawLocal.edit.toolbar.actions.cancel.title = "Cancelar la edición";
L.drawLocal.edit.toolbar.actions.cancel.text = "Cancelar";
L.drawLocal.edit.toolbar.actions.clearAll.title = "Cancelar la eliminación";
L.drawLocal.edit.toolbar.actions.clearAll.text = "Cancelar";
L.drawLocal.edit.toolbar.buttons.edit = "Editar las áreas";
L.drawLocal.edit.toolbar.buttons.editDisabled = "No hay áreas para editar";
L.drawLocal.edit.toolbar.buttons.remove = "Eliminar áreas";
L.drawLocal.edit.toolbar.buttons.removeDisabled = "No hay áreas para eliminar";
L.drawLocal.edit.handlers.edit.tooltip.text = "Arrastra los puntos para cambiar la forma.";
L.drawLocal.edit.handlers.edit.tooltip.subtext = "Selecciona Guardar o Cancelar al terminar.";
L.drawLocal.edit.handlers.remove.tooltip.text = "Selecciona las áreas que quieras eliminar.";
L.drawLocal.edit.handlers.remove.tooltip.subtext = "Selecciona Eliminar para confirmar.";

// Añadir las herramientas para dibujar, editar y borrar áreas del mapa.
const controlDibujo = new L.Control.Draw({
  position: "topleft",
  draw: {
    polyline: false,
    marker: false,
    circlemarker: false,
    polygon: { allowIntersection: false, showArea: true },
    rectangle: true,
    circle: true
  },
  edit: {
    featureGroup: grupoAreas,
    edit: true,
    remove: true
  }
});
mapa.addControl(controlDibujo);

// Cada área nueva queda guardada en un grupo editable y recibe una etiqueta.
mapa.on(L.Draw.Event.CREATED, (evento) => {
  const capa = evento.layer;
  const numeroArea = grupoAreas.getLayers().length + 1;
  const nombresFormas = {
    polygon: "poligonal",
    rectangle: "rectangular",
    circle: "circular"
  };
  const forma = nombresFormas[evento.layerType] || "dibujada";

  capa.bindPopup(
    `<div class="popup-area"><strong>Área ${numeroArea}</strong><br>` +
    `Forma: ${forma}<br>Usa la herramienta de edición para modificarla.</div>`
  );
  grupoAreas.addLayer(capa);
  elementoContadorAreas.textContent = grupoAreas.getLayers().length;
  elementoMensaje.textContent = `Área ${numeroArea} creada. Puedes mover sus vértices con la herramienta de edición.`;
});

// Mantener el contador y el aviso sincronizados después de editar o borrar áreas.
mapa.on(L.Draw.Event.EDITED, () => {
  elementoMensaje.textContent = "Los cambios de las áreas se guardaron.";
});
mapa.on(L.Draw.Event.DELETED, () => {
  elementoContadorAreas.textContent = grupoAreas.getLayers().length;
  elementoMensaje.textContent = "Las áreas seleccionadas se eliminaron.";
});

// Encuadrar todos los puntos existentes dentro del área visible.
document.getElementById("verTodos").addEventListener("click", () => {
  mapa.fitBounds(grupoReportes.getBounds(), { padding: [40, 40] });
});

// Volver al centro y zoom definidos al inicio del archivo.
document.getElementById("vistaInicial").addEventListener("click", () => {
  mapa.flyTo(VISTA_INICIAL.centro, VISTA_INICIAL.zoom);
});
