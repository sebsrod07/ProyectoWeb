document.addEventListener("DOMContentLoaded", () => {
    const modo = document.body.dataset.modo === "usuario" ? "usuario" : "general";
    const endpointBase = modo === "usuario"
        ? `${API_BASE_URL}/Ingresos/usuario`
        : `${API_BASE_URL}/Ingresos`;

    const formFiltros = document.getElementById("formFiltrosAccesos");
    const inputCurp = document.getElementById("filtroCurp");
    const inputFecha = document.getElementById("filtroFecha");
    const btnLimpiar = document.getElementById("btnLimpiar");
    const btnRecargarSidebar = document.getElementById("btnRecargarSidebar");
    const btnRegresar = document.getElementById("btnRegresar");
    const btnCerrarSesion = document.getElementById("btnCerrarSesion");

    const estadoCarga = document.getElementById("estadoCarga");
    const mensajeEstado = document.getElementById("mensajeEstado");
    const gridAccesos = document.getElementById("gridAccesos");
    const contadorAccesos = document.getElementById("contadorAccesos");

    const rutasPermitidas = new Set([
        "HomeAdmin.html",
        "HomeGestion.html",
        "HomeSeguridad.html",
        "check.html"
    ]);

    btnCerrarSesion.addEventListener("click", async () => {
        try {
            await fetch(`${API_BASE_URL}/api/logout`, { method: "POST", credentials: "include" });
        } catch (err) {
            console.error("Error cerrando sesión en el servidor:", err);
        } finally {
            sessionStorage.removeItem("origenAccesos");
            window.location.href = "login.html";
        }
    });

    if (btnRegresar) {
        btnRegresar.addEventListener("click", () => {
            const origen = sessionStorage.getItem("origenAccesos");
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
        btnRecargarSidebar.addEventListener("click", cargarIngresos);
    }

    formFiltros.addEventListener("submit", (e) => {
        e.preventDefault();
        cargarIngresos();
    });

    btnLimpiar.addEventListener("click", () => {
        if (inputCurp) inputCurp.value = "";
        inputFecha.value = "";
        cargarIngresos();
    });

    cargarIngresos();

    async function cargarIngresos() {
        ocultarMensaje();
        estadoCarga.style.display = "block";
        estadoCarga.textContent = "Cargando historial de accesos...";
        gridAccesos.innerHTML = "";
        contadorAccesos.textContent = "0";

        const params = new URLSearchParams();
        const fecha = inputFecha.value.trim();
        if (fecha) {
            params.set("fecha", fecha);
        }

        if (modo === "general" && inputCurp) {
            const curp = inputCurp.value.trim().toUpperCase();
            inputCurp.value = curp;
            if (curp) {
                params.set("curp", curp);
            }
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
                alert("Tu sesión ha expirado o no tienes permisos para ver este historial.");
                window.location.href = "login.html";
                return;
            }

            if (res.status === 204) {
                estadoCarga.style.display = "none";
                mostrarMensaje("No se encontraron registros de acceso con los criterios especificados.", false);
                return;
            }

            if (!res.ok) {
                const errText = await res.text();
                estadoCarga.style.display = "none";
                mostrarMensaje(errText || "No se pudo obtener el historial de accesos.", true);
                return;
            }

            const ingresos = await res.json();
            estadoCarga.style.display = "none";

            if (!Array.isArray(ingresos) || ingresos.length === 0) {
                mostrarMensaje("No se encontraron registros de acceso.", false);
                return;
            }

            renderizarTarjetas(ingresos);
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

    function crearPill(etiqueta, valor) {
        const pill = document.createElement("div");
        pill.className = "acceso-dato-pill";

        const spanEtiqueta = document.createElement("span");
        spanEtiqueta.className = "acceso-etiqueta";
        spanEtiqueta.textContent = etiqueta;

        const spanValor = document.createElement("span");
        spanValor.className = "acceso-valor acceso-valor-mono";
        spanValor.textContent = valor || "-";

        pill.appendChild(spanEtiqueta);
        pill.appendChild(spanValor);
        return pill;
    }

    function renderizarTarjetas(ingresos) {
        contadorAccesos.textContent = String(ingresos.length);
        const fragment = document.createDocumentFragment();

        ingresos.forEach((item) => {
            const card = document.createElement("article");
            card.className = "acceso-card";

            const header = document.createElement("div");
            header.className = "acceso-card-header";

            const placa = document.createElement("span");
            placa.className = "acceso-placa";
            placa.textContent = (item.placas || "").trim();

            const tipo = document.createElement("span");
            tipo.className = "acceso-tipo-badge";
            tipo.textContent = item.tipo || "";

            header.appendChild(placa);
            header.appendChild(tipo);

            const fechaHora = document.createElement("div");
            fechaHora.className = "acceso-fecha-hora";
            const horaFormateada = typeof item.horaSalida === "string"
                ? item.horaSalida.slice(0, 8)
                : "";
            fechaHora.appendChild(crearPill("Fecha", item.fechaSalida || ""));
            fechaHora.appendChild(crearPill("Hora", horaFormateada));

            const hr = document.createElement("hr");

            card.appendChild(header);
            card.appendChild(fechaHora);
            card.appendChild(crearCampo("Descripción del vehículo", item.descripcion));
            card.appendChild(crearCampo("Número de serie", item.numeroSerie, true));
            card.appendChild(hr);
            card.appendChild(crearCampo("Propietario", item.nombreCompleto));
            card.appendChild(crearCampo("CURP", item.curp, true));

            const autorizador = document.createElement("div");
            autorizador.className = "acceso-autorizador";
            autorizador.textContent = `Autorizó: ${item.autorizador || "-"}`;
            card.appendChild(autorizador);

            fragment.appendChild(card);
        });

        gridAccesos.appendChild(fragment);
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
