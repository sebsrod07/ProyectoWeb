document.addEventListener("DOMContentLoaded", () => {
    const formFiltros = document.getElementById("formFiltrosUsuarios");
    const inputMail = document.getElementById("filtroMail");
    const inputCurp = document.getElementById("filtroCurp");
    const btnLimpiar = document.getElementById("btnLimpiar");
    const btnRecargarSidebar = document.getElementById("btnRecargarSidebar");
    const btnCerrarSesion = document.getElementById("btnCerrarSesion");

    const estadoCarga = document.getElementById("estadoCarga");
    const mensajeEstado = document.getElementById("mensajeEstado");
    const contenedorTabla = document.getElementById("contenedorTabla");
    const tbodyUsuarios = document.getElementById("tbodyUsuarios");
    const contadorUsuarios = document.getElementById("contadorUsuarios");

    btnCerrarSesion.addEventListener("click", async () => {
        try {
            await fetch("/api/logout", { method: "POST", credentials: "include" });
        } catch (err) {
            console.error("Error cerrando sesión en el servidor:", err);
        } finally {
            window.location.href = "login.html";
        }
    });

    btnRecargarSidebar.addEventListener("click", cargarUsuarios);

    formFiltros.addEventListener("submit", (e) => {
        e.preventDefault();
        cargarUsuarios();
    });

    btnLimpiar.addEventListener("click", () => {
        inputMail.value = "";
        inputCurp.value = "";
        cargarUsuarios();
    });

    cargarUsuarios();

    async function cargarUsuarios() {
        ocultarMensaje();
        estadoCarga.style.display = "block";
        estadoCarga.textContent = "Cargando usuarios...";
        contenedorTabla.style.display = "none";
        tbodyUsuarios.innerHTML = "";
        contadorUsuarios.textContent = "0";

        const params = new URLSearchParams();
        const mail = inputMail.value.trim();
        if (mail) {
            params.set("mail", mail);
        }

        const curp = inputCurp.value.trim().toUpperCase();
        inputCurp.value = curp;
        if (curp) {
            params.set("curp", curp);
        }

        const queryString = params.toString();
        const url = queryString ? `/Usuarios?${queryString}` : "/Usuarios";

        try {
            const res = await fetch(url, {
                method: "GET",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                }
            });

            if (res.status === 401 || res.status === 403) {
                alert("Tu sesión ha expirado o no tienes permisos de Administrador.");
                window.location.href = "login.html";
                return;
            }

            if (res.status === 204) {
                estadoCarga.style.display = "none";
                mostrarMensaje("No se encontraron usuarios con los criterios especificados.", false);
                return;
            }

            if (!res.ok) {
                const errText = await res.text();
                estadoCarga.style.display = "none";
                mostrarMensaje(errText || "No se pudo obtener el listado de usuarios.", true);
                return;
            }

            const usuarios = await res.json();
            estadoCarga.style.display = "none";

            if (!Array.isArray(usuarios) || usuarios.length === 0) {
                mostrarMensaje("No se encontraron usuarios.", false);
                return;
            }

            renderizarTabla(usuarios);
        } catch (err) {
            estadoCarga.style.display = "none";
            mostrarMensaje("Error de conexión: " + err.message, true);
        }
    }

    function renderizarTabla(usuarios) {
        contadorUsuarios.textContent = String(usuarios.length);
        const fragment = document.createDocumentFragment();

        usuarios.forEach((u) => {
            const tr = document.createElement("tr");

            const tdCorreo = document.createElement("td");
            tdCorreo.textContent = u.correo || "";

            const tdNombre = document.createElement("td");
            tdNombre.textContent = u.nombreCompleto || "";

            const tdCurp = document.createElement("td");
            tdCurp.className = "acceso-valor-mono";
            tdCurp.textContent = u.curp || "";

            const tdRol = document.createElement("td");
            const badgeRol = document.createElement("span");
            const rolTexto = u.rol || "Sin rol";
            badgeRol.className = obtenerClaseRol(rolTexto);
            badgeRol.textContent = rolTexto;
            tdRol.appendChild(badgeRol);

            const tdAccion = document.createElement("td");
            const btnEliminar = document.createElement("button");
            btnEliminar.type = "button";
            btnEliminar.className = "btn-cyber btn-accion-baja btn-eliminar-usuario";
            btnEliminar.innerHTML = 'Eliminar Usuario<span class="btn-cyber-border"></span>';

            btnEliminar.addEventListener("click", () => {
                alert(`Se presionó el botón "Eliminar Usuario" para ${u.correo || u.nombreCompleto || "este usuario"}.`);
            });

            tdAccion.appendChild(btnEliminar);

            tr.appendChild(tdCorreo);
            tr.appendChild(tdNombre);
            tr.appendChild(tdCurp);
            tr.appendChild(tdRol);
            tr.appendChild(tdAccion);

            fragment.appendChild(tr);
        });

        tbodyUsuarios.appendChild(fragment);
        contenedorTabla.style.display = "block";
    }

    function obtenerClaseRol(rol) {
        const rolNorm = rol.trim().toLowerCase();
        if (rolNorm.includes("seguridad")) return "badge-rol badge-rol-seguridad";
        if (rolNorm.includes("gestion")) return "badge-rol badge-rol-gestion";
        if (rolNorm.includes("admin")) return "badge-rol badge-rol-admin";
        return "badge-rol";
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
