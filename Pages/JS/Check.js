document.addEventListener("DOMContentLoaded", () => {
    const formBuscarCodigo = document.getElementById("formBuscarCodigo");
    const inputCodigo = document.getElementById("inputCodigo");
    const btnBuscarCodigo = document.getElementById("btnBuscarCodigo");
    const divResultado = document.getElementById("resultadoValidacion");
    const panelVehiculo = document.getElementById("panelVehiculo");
    const btnAutorizar = document.getElementById("btnAutorizarAcceso");
    const btnRechazar = document.getElementById("btnRechazarAcceso");

    const vehiculoPlaca = document.getElementById("vehiculoPlaca");
    const vehiculoEstatus = document.getElementById("vehiculoEstatus");
    const vehiculoTipo = document.getElementById("vehiculoTipo");
    const vehiculoDescripcion = document.getElementById("vehiculoDescripcion");
    const vehiculoSerie = document.getElementById("vehiculoSerie");
    const vehiculoPropietario = document.getElementById("vehiculoPropietario");
    const vehiculoCurp = document.getElementById("vehiculoCurp");
    const vehiculoCorreo = document.getElementById("vehiculoCorreo");

    let codigoConsultado = "";

    document.getElementById("btnCerrarSesion").addEventListener("click", async () => {
        try {
            await fetch("/api/logout", { method: "POST", credentials: "include" });
        } catch (err) {
            console.error("Error al salir", err);
        } finally {
            window.location.href = "login.html";
        }
    });

    inputCodigo.addEventListener("input", () => {
        inputCodigo.value = inputCodigo.value.replace(/\D/g, "").slice(0, 6);
    });

    formBuscarCodigo.addEventListener("submit", async (e) => {
        e.preventDefault();
        const codigo = inputCodigo.value.trim();

        ocultarPanelVehiculo();
        mostrarResultado("", "oculto");

        if (!/^\d{4,6}$/.test(codigo)) {
            mostrarResultado("Ingrese un código válido de 4 a 6 dígitos numéricos.", "error");
            return;
        }

        btnBuscarCodigo.disabled = true;
        mostrarResultado("Consultando información del vehículo...", "info");

        try {
            const res = await fetch(`/Ingresos/consultar/${encodeURIComponent(codigo)}`, {
                method: "GET",
                credentials: "include",
                headers: { "Content-Type": "application/json" }
            });

            if (res.status === 401 || res.status === 403) {
                mostrarResultado("Acceso denegado. No tienes permisos de guardia.", "error");
                return;
            }

            if (!res.ok) {
                const errText = await res.text();
                mostrarResultado(errText || "No se encontró información para el código ingresado.", "error");
                return;
            }

            const data = await res.json();
            codigoConsultado = data.codigo || codigo;
            mostrarInfoVehiculo(data);
            mostrarResultado("Revisa los datos del vehículo y decide si validas o rechazas la salida.", "info");
        } catch (err) {
            mostrarResultado("Error de red: " + err.message, "error");
        } finally {
            btnBuscarCodigo.disabled = false;
        }
    });

    btnAutorizar.addEventListener("click", async () => {
        if (!codigoConsultado) return;

        setDecisionButtonsDisabled(true);
        mostrarResultado("Validando acceso...", "info");

        try {
            const res = await fetch("/Ingresos", {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(codigoConsultado)
            });

            if (res.status === 401 || res.status === 403) {
                mostrarResultado("Acceso denegado. No tienes permisos de guardia.", "error");
                return;
            }

            if (!res.ok) {
                const errText = await res.text();
                mostrarResultado(`Código inválido o rechazado: ${errText}`, "error");
                return;
            }

            const mensaje = await res.text();
            mostrarResultado(`✅ ${mensaje || "Acceso validado correctamente."}`, "exito");
            ocultarPanelVehiculo();
            inputCodigo.value = "";
        } catch (err) {
            mostrarResultado("Error de red: " + err.message, "error");
        } finally {
            setDecisionButtonsDisabled(false);
        }
    });

    btnRechazar.addEventListener("click", async () => {
        if (!codigoConsultado) return;

        setDecisionButtonsDisabled(true);
        mostrarResultado("Rechazando acceso...", "info");

        try {
            const res = await fetch(`/Ingresos/codigo/${encodeURIComponent(codigoConsultado)}`, {
                method: "DELETE",
                credentials: "include"
            });

            if (res.status === 401 || res.status === 403) {
                mostrarResultado("Acceso denegado. No tienes permisos de guardia.", "error");
                return;
            }

            const mensaje = res.ok ? await res.text() : "Acceso rechazado. No se registró la salida.";
            mostrarResultado(`❌ ${mensaje}`, "error");
            ocultarPanelVehiculo();
            inputCodigo.value = "";
        } catch (err) {
            mostrarResultado("Error de red: " + err.message, "error");
        } finally {
            setDecisionButtonsDisabled(false);
        }
    });

    function mostrarInfoVehiculo(data) {
        vehiculoPlaca.textContent = (data.placas || "").trim();

        const estatusNorm = (data.estatus || "").trim().toUpperCase();
        vehiculoEstatus.textContent = estatusNorm || "N/A";
        vehiculoEstatus.className = estatusNorm === "ALTA"
            ? "badge-estatus badge-alta"
            : "badge-estatus badge-baja";

        vehiculoTipo.textContent = data.tipo || "-";
        vehiculoDescripcion.textContent = data.descripcion || "-";
        vehiculoSerie.textContent = data.numeroSerie || "-";
        vehiculoPropietario.textContent = data.nombreCompleto || "-";
        vehiculoCurp.textContent = data.curp || "-";
        vehiculoCorreo.textContent = data.correo || "-";

        panelVehiculo.style.display = "block";
    }

    function ocultarPanelVehiculo() {
        codigoConsultado = "";
        panelVehiculo.style.display = "none";
    }

    function setDecisionButtonsDisabled(disabled) {
        btnAutorizar.disabled = disabled;
        btnRechazar.disabled = disabled;
    }

    function mostrarResultado(texto, tipo) {
        if (tipo === "oculto" || !texto) {
            divResultado.style.display = "none";
            divResultado.textContent = "";
            return;
        }

        divResultado.textContent = texto;
        divResultado.className = `resultado-check resultado-check--${tipo}`;
        divResultado.style.display = "block";
    }
});
