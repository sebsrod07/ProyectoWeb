document.addEventListener("DOMContentLoaded", () => {
    const formBuscar = document.getElementById("formBuscarVehiculo");
    const inputBuscarPlaca = document.getElementById("buscarPlaca");
    const btnVerTodos = document.getElementById("btnVerTodos");
    const btnVerVehiculosSidebar = document.getElementById("btnVerVehiculosSidebar");
    const btnRegresar = document.getElementById("btnRegresar");
    const btnCerrarSesion = document.getElementById("btnCerrarSesion");

    const mensajeEstado = document.getElementById("mensajeEstado");
    const estadoCarga = document.getElementById("estadoCarga");
    const resultadosBusqueda = document.getElementById("resultadosBusqueda");
    const capsulaVehiculo = document.getElementById("capsulaVehiculo");
    const formCapsula = document.getElementById("formCapsulaVehiculo");

    const capsulaPlaca = document.getElementById("capsulaPlaca");
    const capsulaEstatus = document.getElementById("capsulaEstatus");
    const capsulaModoBadge = document.getElementById("capsulaModoBadge");

    const campoDescripcion = document.getElementById("campoDescripcion");
    const campoTipo = document.getElementById("campoTipo");
    const campoNumeroSerie = document.getElementById("campoNumeroSerie");
    const campoFabricante = document.getElementById("campoFabricante");
    const campoModelo = document.getElementById("campoModelo");
    const campoColor = document.getElementById("campoColor");
    const campoPropietario = document.getElementById("campoPropietario");
    const campoCurp = document.getElementById("campoCurp");
    const campoCorreo = document.getElementById("campoCorreo");
    const notaEdicion = document.getElementById("notaEdicion");

    const accionesLectura = document.getElementById("accionesLectura");
    const accionesEdicion = document.getElementById("accionesEdicion");
    const btnModificar = document.getElementById("btnModificar");
    const btnEliminar = document.getElementById("btnEliminar");
    const btnCancelarEdicion = document.getElementById("btnCancelarEdicion");
    const btnEnviarEdicion = document.getElementById("btnEnviarEdicion");

    const confirmacionEliminar = document.getElementById("confirmacionEliminar");
    const textoConfirmacionEliminar = document.getElementById("textoConfirmacionEliminar");
    const btnCancelarEliminar = document.getElementById("btnCancelarEliminar");
    const btnConfirmarEliminar = document.getElementById("btnConfirmarEliminar");

    const rutasPermitidas = new Set([
        "HomeAdmin.html",
        "HomeGestion.html",
        "Vehiculos.html"
    ]);

    let vehiculoActual = null;
    let snapshotEdicion = null;
    let listaResultados = [];

    btnCerrarSesion.addEventListener("click", async () => {
        try {
            await fetch("/api/logout", { method: "POST", credentials: "include" });
        } catch (err) {
            console.error("Error cerrando sesión en el servidor:", err);
        } finally {
            sessionStorage.removeItem("origenVehiculos");
            window.location.href = "login.html";
        }
    });

    btnVerVehiculosSidebar.addEventListener("click", () => {
        window.location.href = "Vehiculos.html";
    });

    btnRegresar.addEventListener("click", () => {
        const origen = sessionStorage.getItem("origenVehiculos");
        if (origen && rutasPermitidas.has(origen)) {
            window.location.href = origen;
            return;
        }
        if (window.history.length > 1) {
            window.history.back();
            return;
        }
        window.location.href = "login.html";
    });

    formBuscar.addEventListener("submit", (e) => {
        e.preventDefault();
        const placa = inputBuscarPlaca.value.trim().toUpperCase();
        inputBuscarPlaca.value = placa;
        buscarVehiculos(placa);
    });

    btnVerTodos.addEventListener("click", () => {
        inputBuscarPlaca.value = "";
        buscarVehiculos("");
    });

    btnModificar.addEventListener("click", activarModoEdicion);
    btnCancelarEdicion.addEventListener("click", cancelarEdicion);
    formCapsula.addEventListener("submit", enviarModificacion);

    btnEliminar.addEventListener("click", () => {
        if (!vehiculoActual) return;
        ocultarMensaje();
        const placa = (vehiculoActual.placas || "").trim();
        textoConfirmacionEliminar.textContent =
            `¿Estás seguro de que deseas eliminar el vehículo con placas ${placa}? Esta acción no se puede deshacer.`;
        confirmacionEliminar.style.display = "block";
    });

    btnCancelarEliminar.addEventListener("click", () => {
        confirmacionEliminar.style.display = "none";
    });

    btnConfirmarEliminar.addEventListener("click", eliminarVehiculo);

    const placaInicial = new URLSearchParams(window.location.search).get("placa");
    if (placaInicial && placaInicial.trim()) {
        const placaNorm = placaInicial.trim().toUpperCase();
        inputBuscarPlaca.value = placaNorm;
        buscarVehiculos(placaNorm);
    } else {
        buscarVehiculos("");
    }

    async function buscarVehiculos(placaFiltro) {
        ocultarMensaje();
        confirmacionEliminar.style.display = "none";
        estadoCarga.style.display = "block";
        resultadosBusqueda.style.display = "none";
        resultadosBusqueda.innerHTML = "";

        const url = placaFiltro
            ? `/api/vehiculos?placa=${encodeURIComponent(placaFiltro)}`
            : "/api/vehiculos";

        try {
            const res = await fetch(url, {
                method: "GET",
                credentials: "include",
                headers: { "Content-Type": "application/json" }
            });

            if (res.status === 401 || res.status === 403) {
                alert("Tu sesión ha expirado o no tienes permisos para gestionar vehículos.");
                window.location.href = "login.html";
                return;
            }

            if (!res.ok) {
                const errText = await extraerMensajeRespuesta(res, "No se pudo consultar el vehículo.");
                estadoCarga.style.display = "none";
                mostrarMensaje(errText, "error");
                return;
            }

            const vehiculos = await res.json();
            estadoCarga.style.display = "none";

            if (!Array.isArray(vehiculos) || vehiculos.length === 0) {
                listaResultados = [];
                vehiculoActual = null;
                capsulaVehiculo.style.display = "none";
                mostrarMensaje("No se encontraron vehículos con esa placa.", "info");
                return;
            }

            listaResultados = vehiculos;

            const coincidenciaExacta = placaFiltro
                ? vehiculos.find((v) => (v.placas || "").trim().toUpperCase() === placaFiltro)
                : null;

            if (coincidenciaExacta) {
                cargarCapsula(coincidenciaExacta);
                if (vehiculos.length > 1) {
                    renderizarSelectorVehiculos(vehiculos);
                }
                return;
            }

            if (vehiculos.length === 1) {
                cargarCapsula(vehiculos[0]);
                return;
            }

            vehiculoActual = null;
            capsulaVehiculo.style.display = "none";
            renderizarSelectorVehiculos(vehiculos);
            mostrarMensaje("Selecciona un vehículo de la lista para ver su información.", "info");
        } catch (err) {
            estadoCarga.style.display = "none";
            mostrarMensaje("Error de conexión: " + err.message, "error");
        }
    }

    function renderizarSelectorVehiculos(vehiculos) {
        resultadosBusqueda.innerHTML = "";
        const fragment = document.createDocumentFragment();

        vehiculos.forEach((v) => {
            const placa = (v.placas || "").trim();
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn-cyber resultado-chip";
            btn.textContent = `${placa} · ${(v.tipo || "").trim()}`;
            btn.addEventListener("click", () => {
                ocultarMensaje();
                cargarCapsula(v);
            });
            fragment.appendChild(btn);
        });

        resultadosBusqueda.appendChild(fragment);
        resultadosBusqueda.style.display = "flex";
    }

    function cargarCapsula(vehiculo) {
        vehiculoActual = vehiculo;
        confirmacionEliminar.style.display = "none";

        const placa = (vehiculo.placas || "").trim();
        const estatus = (vehiculo.estatus || "").trim().toUpperCase();
        const tipo = (vehiculo.tipo || "").trim().toUpperCase();

        capsulaPlaca.textContent = placa;
        capsulaEstatus.textContent = estatus || "N/A";
        capsulaEstatus.className = estatus === "ALTA"
            ? "badge-estatus badge-alta"
            : "badge-estatus badge-baja";

        campoDescripcion.value = vehiculo.descripcion || "";
        campoTipo.value = tipo || "SEDAN";
        campoNumeroSerie.value = vehiculo.numeroSerie || "";
        campoFabricante.value = "";
        campoModelo.value = "";
        campoColor.value = "";
        campoPropietario.value = vehiculo.nombreCompleto || "";
        campoCurp.value = vehiculo.curp || "";
        campoCorreo.value = vehiculo.correo || "";

        establecerEstadoSoloLectura();
        capsulaVehiculo.style.display = "block";
    }

    function establecerEstadoSoloLectura() {
        capsulaVehiculo.classList.remove("vehiculo-capsula--editando");
        capsulaModoBadge.textContent = "Solo lectura";

        campoTipo.disabled = true;
        campoFabricante.readOnly = true;
        campoModelo.readOnly = true;
        campoColor.readOnly = true;

        notaEdicion.style.display = "none";
        accionesLectura.style.display = "flex";
        accionesEdicion.style.display = "none";
    }

    function activarModoEdicion() {
        if (!vehiculoActual) return;
        ocultarMensaje();
        confirmacionEliminar.style.display = "none";

        snapshotEdicion = {
            tipo: campoTipo.value,
            fabricante: campoFabricante.value,
            modelo: campoModelo.value,
            color: campoColor.value
        };

        capsulaVehiculo.classList.add("vehiculo-capsula--editando");
        capsulaModoBadge.textContent = "Modificando";

        campoTipo.disabled = false;
        campoFabricante.readOnly = false;
        campoModelo.readOnly = false;
        campoColor.readOnly = false;

        notaEdicion.style.display = "block";
        accionesLectura.style.display = "none";
        accionesEdicion.style.display = "flex";
    }

    function cancelarEdicion() {
        if (snapshotEdicion) {
            campoTipo.value = snapshotEdicion.tipo;
            campoFabricante.value = snapshotEdicion.fabricante;
            campoModelo.value = snapshotEdicion.modelo;
            campoColor.value = snapshotEdicion.color;
            snapshotEdicion = null;
        }
        ocultarMensaje();
        establecerEstadoSoloLectura();
    }

    async function enviarModificacion(e) {
        e.preventDefault();
        if (!vehiculoActual) return;

        ocultarMensaje();
        const placa = (vehiculoActual.placas || "").trim();
        const tipo = campoTipo.value.trim().toUpperCase();
        const fabricante = campoFabricante.value.trim().toUpperCase();
        const modelo = campoModelo.value.trim().toUpperCase();
        const color = campoColor.value.trim().toUpperCase();

        const params = new URLSearchParams();
        params.set("Placa", placa);
        params.set("Tipo", tipo);
        if (fabricante) params.set("Fabricante", fabricante);
        if (modelo) params.set("Modelo", modelo);
        if (color) params.set("Color", color);

        btnEnviarEdicion.disabled = true;
        btnCancelarEdicion.disabled = true;

        try {
            const res = await fetch(`/api/vehiculos/vehiculo?${params.toString()}`, {
                method: "PUT",
                credentials: "include"
            });

            if (res.status === 401 || res.status === 403) {
                alert("Tu sesión ha expirado o no tienes permisos para modificar vehículos.");
                window.location.href = "login.html";
                return;
            }

            if (!res.ok) {
                const errText = await extraerMensajeRespuesta(res, "No se pudieron guardar los cambios.");
                mostrarMensaje(errText, "error");
                return;
            }

            const data = await res.json().catch(() => null);
            const okMsg = data?.mensaje || "Los cambios se realizaron con éxito.";

            snapshotEdicion = null;
            await buscarVehiculos(placa);
            mostrarMensaje(okMsg, "success");
        } catch (err) {
            mostrarMensaje("Error de conexión: " + err.message, "error");
        } finally {
            btnEnviarEdicion.disabled = false;
            btnCancelarEdicion.disabled = false;
        }
    }

    async function eliminarVehiculo() {
        if (!vehiculoActual) return;

        ocultarMensaje();
        const placa = (vehiculoActual.placas || "").trim();

        btnConfirmarEliminar.disabled = true;
        btnCancelarEliminar.disabled = true;

        try {
            const res = await fetch(`/api/vehiculos/Vehiculo?placa=${encodeURIComponent(placa)}`, {
                method: "DELETE",
                credentials: "include"
            });

            if (res.status === 401 || res.status === 403) {
                alert("Tu sesión ha expirado o no tienes permisos para eliminar vehículos.");
                window.location.href = "login.html";
                return;
            }

            confirmacionEliminar.style.display = "none";

            if (res.status === 409) {
                const warnMsg = await extraerMensajeRespuesta(
                    res,
                    `No se puede eliminar el vehículo con placas ${placa} debido a un conflicto.`
                );
                mostrarMensaje(`Advertencia: ${warnMsg}`, "warning");
                return;
            }

            if (res.status === 404) {
                mostrarMensaje(`El vehículo con placas ${placa} no fue encontrado.`, "error");
                return;
            }

            if (!res.ok) {
                const errText = await extraerMensajeRespuesta(res, "No se pudo eliminar el vehículo.");
                mostrarMensaje(errText, "error");
                return;
            }

            vehiculoActual = null;
            capsulaVehiculo.style.display = "none";
            listaResultados = listaResultados.filter((v) => (v.placas || "").trim() !== placa);
            if (listaResultados.length > 0) {
                renderizarSelectorVehiculos(listaResultados);
            } else {
                resultadosBusqueda.style.display = "none";
                resultadosBusqueda.innerHTML = "";
            }
            mostrarMensaje(`Vehículo con placas ${placa} eliminado correctamente.`, "success");
        } catch (err) {
            confirmacionEliminar.style.display = "none";
            mostrarMensaje("Error de conexión: " + err.message, "error");
        } finally {
            btnConfirmarEliminar.disabled = false;
            btnCancelarEliminar.disabled = false;
        }
    }

    async function extraerMensajeRespuesta(res, respaldo) {
        const texto = await res.text();
        if (!texto) return respaldo;
        try {
            const json = JSON.parse(texto);
            return json.mensaje || json.message || json.title || texto;
        } catch {
            return texto;
        }
    }

    function mostrarMensaje(texto, tipo) {
        mensajeEstado.textContent = texto;
        mensajeEstado.className = `mensaje-estado mensaje-estado--${tipo}`;
        mensajeEstado.style.display = "block";
    }

    function ocultarMensaje() {
        mensajeEstado.style.display = "none";
        mensajeEstado.textContent = "";
    }
});
