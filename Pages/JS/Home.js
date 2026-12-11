document.addEventListener("DOMContentLoaded", () => {
    const formFiltros = document.getElementById("formFiltrosVehiculos");
    const inputPlaca = document.getElementById("filtroPlaca");
    const selectTipo = document.getElementById("filtroTipo");
    const btnLimpiar = document.getElementById("btnLimpiar");
    const btnCerrarSesion = document.getElementById("btnCerrarSesion");

    const contenedor = document.getElementById("contenedorVehiculos");
    const estado = document.getElementById("estadoCarga");
    const mensajeEstado = document.getElementById("mensajeEstado");
    const contadorVehiculos = document.getElementById("contadorVehiculos");

    btnCerrarSesion.addEventListener("click", async () => {
        try {
            await fetch("/api/logout", {
                method: "POST",
                credentials: "include"
            });
        } catch (err) {
            console.error("Error cerrando sesión en el servidor:", err);
        } finally {
            window.location.href = "login.html";
        }
    });

    formFiltros.addEventListener("submit", (e) => {
        e.preventDefault();
        cargarVehiculos();
    });

    btnLimpiar.addEventListener("click", () => {
        inputPlaca.value = "";
        selectTipo.value = "";
        cargarVehiculos();
    });

    cargarVehiculos();

    async function cargarVehiculos() {
        ocultarMensaje();
        estado.style.display = "block";
        estado.textContent = "Cargando vehículos...";
        contenedor.innerHTML = "";
        contadorVehiculos.textContent = "0";

        const params = new URLSearchParams();
        params.set("estatus", "ALTA");

        const placa = inputPlaca.value.trim().toUpperCase();
        inputPlaca.value = placa;
        if (placa) {
            params.set("placa", placa);
        }

        const tipo = selectTipo.value.trim();
        if (tipo) {
            params.set("tipo", tipo);
        }

        try {
            const res = await fetch(`/api/vehiculos/misVehiculos?${params.toString()}`, {
                method: "GET",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                }
            });

            if (res.status === 401 || res.status === 403) {
                alert("Tu sesión ha expirado o no estás autorizado. Por favor, inicia sesión de nuevo.");
                window.location.href = "login.html";
                return;
            }

            if (res.status === 204) {
                estado.style.display = "none";
                mostrarMensaje("No se encontraron vehículos activos con los filtros seleccionados.", false);
                return;
            }

            if (!res.ok) {
                const errText = await res.text();
                estado.style.display = "none";
                mostrarMensaje(errText || "Error en el servidor al obtener los vehículos.", true);
                return;
            }

            const vehiculos = await res.json();
            estado.style.display = "none";

            if (!Array.isArray(vehiculos) || vehiculos.length === 0) {
                mostrarMensaje("No tienes vehículos registrados actualmente.", false);
                return;
            }

            renderizarVehiculos(vehiculos);
        } catch (err) {
            estado.style.display = "none";
            mostrarMensaje("Error de conexión: " + err.message, true);
        }
    }

    function renderizarVehiculos(vehiculos) {
        contadorVehiculos.textContent = String(vehiculos.length);

        vehiculos.forEach((vehiculo) => {
            const card = document.createElement("div");
            card.className = "vehiculo-card";

            const placaLimpia = (vehiculo.placas || "").trim();

            card.innerHTML = `
                <div class="placa"></div>
                <p><strong>Descripción:</strong> <span class="val-descripcion"></span></p>
                <p><strong>Tipo:</strong> <span class="val-tipo"></span></p>
                <p><strong>No. Serie:</strong> <span class="val-serie"></span></p>
                <hr>
                <p><small>Propietario: <span class="val-propietario"></span></small></p>
                <button type="button" class="btn-cyber btn-solicitar-salida">
                    Solicitar Salida
                    <span class="btn-cyber-border"></span>
                </button>
                <p class="status-salida" role="status" style="font-weight: bold;"></p>
                <div class="codigo-salida"></div>
            `;

            card.querySelector(".placa").textContent = placaLimpia;
            card.querySelector(".val-descripcion").textContent = vehiculo.descripcion || "";
            card.querySelector(".val-tipo").textContent = vehiculo.tipo || "";
            card.querySelector(".val-serie").textContent = vehiculo.numeroSerie || "";
            card.querySelector(".val-propietario").textContent = vehiculo.nombreCompleto || "";

            const btnSolicitar = card.querySelector(".btn-solicitar-salida");
            const divSalida = card.querySelector(".codigo-salida");
            const statusSalida = card.querySelector(".status-salida");

            btnSolicitar.addEventListener("click", async () => {
                statusSalida.textContent = "Enviando Solicitud...";
                statusSalida.style.color = "#00d4ff";
                divSalida.innerHTML = "";

                try {
                    const peticionRes = await fetch(`/codigoAcceso?placa=${encodeURIComponent(placaLimpia)}`, {
                        method: "GET",
                        credentials: "include",
                        headers: {
                            "Content-Type": "application/json"
                        }
                    });

                    if (!peticionRes.ok) {
                        const errText = await peticionRes.text();
                        statusSalida.textContent = errText || "No se pudo solicitar acceso.";
                        statusSalida.style.color = "#f87171";
                        return;
                    }

                    const data = await peticionRes.json();

                    statusSalida.textContent = "¡Código generado correctamente!";
                    statusSalida.style.color = "#4ade80";

                    const codeBox = document.createElement("p");
                    codeBox.style.cssText = "font-size: 1.55rem; font-weight: 700; font-family: Consolas, monospace; letter-spacing: 6px; background: rgba(0, 212, 255, 0.15); color: #ffffff; padding: 12px; border-radius: 8px; border: 1px solid rgba(0, 212, 255, 0.45); margin: 8px 0 4px 0;";
                    codeBox.textContent = data.codigo || data.codigoSeguro || "";
                    divSalida.appendChild(codeBox);

                    const notaExpira = document.createElement("small");
                    notaExpira.style.color = "#bae6fd";
                    notaExpira.textContent = `Entrega este código al guardia (válido por ${data.expiraEnMinutos || 15} minutos)`;
                    divSalida.appendChild(notaExpira);
                } catch (err) {
                    statusSalida.textContent = "Error de red: " + err.message;
                    statusSalida.style.color = "#f87171";
                }
            });

            contenedor.appendChild(card);
        });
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

function redirectRegistrarV() {
    window.location.replace("regVehiculo.html");
}
