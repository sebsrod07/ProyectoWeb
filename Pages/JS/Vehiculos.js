document.addEventListener("DOMContentLoaded", () => {
    const modo = document.body.dataset.modo === "solicitudes" ? "solicitudes" : "general";
    const endpointBase = modo === "solicitudes"
        ? `${API_BASE_URL}/api/vehiculos/misVehiculos`
        : `${API_BASE_URL}/api/vehiculos`;

    const formFiltros = document.getElementById("formFiltrosVehiculos");
    const inputCurp = document.getElementById("filtroCurp");
    const selectEstatus = document.getElementById("filtroEstatus");
    const inputPlaca = document.getElementById("filtroPlaca");
    const selectTipo = document.getElementById("filtroTipo");
    const btnLimpiar = document.getElementById("btnLimpiar");
    const btnRecargarSidebar = document.getElementById("btnRecargarSidebar");
    const btnVerAccesosSidebar = document.getElementById("btnVerAccesosSidebar");
    const btnRegresar = document.getElementById("btnRegresar");
    const btnCerrarSesion = document.getElementById("btnCerrarSesion");

    const estadoCarga = document.getElementById("estadoCarga");
    const mensajeEstado = document.getElementById("mensajeEstado");
    const gridVehiculos = document.getElementById("gridVehiculos");
    const contadorVehiculos = document.getElementById("contadorVehiculos");

    const rutasPermitidas = new Set([
        "HomeAdmin.html",
        "HomeGestion.html"
    ]);

    btnCerrarSesion.addEventListener("click", async () => {
        try {
            await fetch(`${API_BASE_URL}/api/logout`, { method: "POST", credentials: "include" });
        } catch (err) {
            console.error("Error cerrando sesión en el servidor:", err);
        } finally {
            sessionStorage.removeItem("origenVehiculos");
            sessionStorage.removeItem("origenAccesos");
            window.location.href = "login.html";
        }
    });

    if (btnVerAccesosSidebar) {
        btnVerAccesosSidebar.addEventListener("click", () => {
            const origen = sessionStorage.getItem("origenVehiculos");
            if (origen && rutasPermitidas.has(origen)) {
                sessionStorage.setItem("origenAccesos", origen);
            }
            window.location.href = "Accesos.html";
        });
    }

    if (btnRegresar) {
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
    }

    if (btnRecargarSidebar) {
        btnRecargarSidebar.addEventListener("click", cargarVehiculos);
    }

    formFiltros.addEventListener("submit", (e) => {
        e.preventDefault();
        cargarVehiculos();
    });

    btnLimpiar.addEventListener("click", () => {
        if (inputCurp) inputCurp.value = "";
        if (selectEstatus) selectEstatus.value = "";
        if (inputPlaca) inputPlaca.value = "";
        if (selectTipo) selectTipo.value = "";
        cargarVehiculos();
    });

    cargarVehiculos();

    async function cargarVehiculos() {
        ocultarMensaje();
        estadoCarga.style.display = "block";
        estadoCarga.textContent = modo === "solicitudes" ? "Cargando solicitudes..." : "Cargando vehículos...";
        gridVehiculos.innerHTML = "";
        contadorVehiculos.textContent = "0";

        const params = new URLSearchParams();

        if (modo === "solicitudes") {
            params.set("estatus", "BAJA");
        } else {
            if (inputCurp) {
                const curp = inputCurp.value.trim().toUpperCase();
                inputCurp.value = curp;
                if (curp) params.set("curp", curp);
            }
            if (selectEstatus) {
                const estatus = selectEstatus.value.trim();
                if (estatus) params.set("estatus", estatus);
            }
        }

        if (inputPlaca) {
            const placa = inputPlaca.value.trim().toUpperCase();
            inputPlaca.value = placa;
            if (placa) params.set("placa", placa);
        }

        if (selectTipo) {
            const tipo = selectTipo.value.trim();
            if (tipo) params.set("tipo", tipo);
        }

        const queryString = params.toString();
        const url = queryString ? `${endpointBase}?${queryString}` : endpointBase;

        try {
            const res = await fetch(url, {
                method: "GET",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                }
            });

            if (res.status === 401 || res.status === 403) {
                alert("Tu sesión ha expirado o no tienes permisos para ver esta sección.");
                window.location.href = "login.html";
                return;
            }

            if (res.status === 204) {
                estadoCarga.style.display = "none";
                mostrarMensaje(
                    modo === "solicitudes"
                        ? "No tienes vehículos dados de baja o pendientes con los filtros seleccionados."
                        : "No se encontraron vehículos con los filtros seleccionados.",
                    false
                );
                return;
            }

            if (!res.ok) {
                const errText = await res.text();
                estadoCarga.style.display = "none";
                mostrarMensaje(errText || "No se pudo obtener la lista de vehículos.", true);
                return;
            }

            const vehiculos = await res.json();
            estadoCarga.style.display = "none";

            if (!Array.isArray(vehiculos) || vehiculos.length === 0) {
                mostrarMensaje(
                    modo === "solicitudes"
                        ? "No tienes vehículos dados de baja o pendientes."
                        : "No se encontraron vehículos con los filtros seleccionados.",
                    false
                );
                return;
            }

            renderizarTarjetas(vehiculos);
        } catch (err) {
            estadoCarga.style.display = "none";
            mostrarMensaje("Error de conexión: " + err.message, true);
        }
    }

    function crearCampo(etiqueta, valor, esMono = false) {
        const div = document.createElement("div");
        div.className = "acceso-campo";

        const spanEtiqueta = document.createElement("span");
        spanEtiqueta.className = "acceso-etiqueta";
        spanEtiqueta.textContent = etiqueta;

        const spanValor = document.createElement("span");
        spanValor.className = esMono ? "acceso-valor acceso-valor-mono" : "acceso-valor";
        spanValor.textContent = valor || "-";

        div.appendChild(spanEtiqueta);
        div.appendChild(spanValor);
        return div;
    }

    function renderizarTarjetas(vehiculos) {
        contadorVehiculos.textContent = String(vehiculos.length);
        const fragment = document.createDocumentFragment();

        vehiculos.forEach((v) => {
            const card = document.createElement("article");
            card.className = "acceso-card";

            const header = document.createElement("div");
            header.className = "acceso-card-header";

            const placa = document.createElement("span");
            placa.className = "acceso-placa";
            placa.textContent = (v.placas || "").trim();

            const estatusNorm = (v.estatus || "").trim().toUpperCase();
            const badgeEstatus = document.createElement("span");
            badgeEstatus.className = estatusNorm === "ALTA"
                ? "badge-estatus badge-alta"
                : "badge-estatus badge-baja";
            badgeEstatus.textContent = estatusNorm || "N/A";

            header.appendChild(placa);
            header.appendChild(badgeEstatus);

            const hr = document.createElement("hr");

            card.appendChild(header);
            card.appendChild(crearCampo("Tipo de vehículo", v.tipo));
            card.appendChild(crearCampo("Descripción", v.descripcion));
            card.appendChild(crearCampo("Número de serie", v.numeroSerie, true));
            card.appendChild(hr);
            card.appendChild(crearCampo("Propietario", v.nombreCompleto));
            card.appendChild(crearCampo("CURP", v.curp, true));

            if (modo === "general") {
                if (v.correo) {
                    card.appendChild(crearCampo("Correo", v.correo));
                }

                const btnGestionar = document.createElement("button");
                btnGestionar.type = "button";
                btnGestionar.className = "btn-cyber";
                btnGestionar.style.marginTop = "auto";
                btnGestionar.textContent = "Modificar / Eliminar";
                const borderSpan = document.createElement("span");
                borderSpan.className = "btn-cyber-border";
                btnGestionar.appendChild(borderSpan);
                btnGestionar.addEventListener("click", () => {
                    const placaLimpia = (v.placas || "").trim();
                    window.location.href = `GestionarVehiculo.html?placa=${encodeURIComponent(placaLimpia)}`;
                });
                card.appendChild(btnGestionar);
            }

            fragment.appendChild(card);
        });

        gridVehiculos.appendChild(fragment);
    }

    function mostrarMensaje(texto, esError) {
        mensajeEstado.textContent = texto;
        mensajeEstado.className = esError
            ? "mensaje-estado mensaje-estado--error"
            : "mensaje-estado mensaje-estado--info";
        mensajeEstado.style.display = "block";
    }

    function ocultarMensaje() {
        mensajeEstado.style.display = "none";
        mensajeEstado.textContent = "";
    }
});
