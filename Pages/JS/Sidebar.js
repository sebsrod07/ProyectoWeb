(function () {
    const SIDEBAR_POR_ROL = {
        Admin: [
            { label: "Inicio", href: "HomeAdmin.html" },
            { label: "Registrar Empleado", href: "RegistrarTrabajador.html" },
            { label: "Ver Todos los Usuarios", href: "Usuarios.html" },
            { label: "Gestión Vehicular", href: "HomeGestion.html" },
            { label: "Ver Vehículos", href: "Vehiculos.html" },
            { label: "Gestionar Vehículo", href: "GestionarVehiculo.html" },
            { label: "Validar Acceso", href: "check.html" },
            { label: "Ver Accesos", href: "Accesos.html" }
        ],
        Gestion: [
            { label: "Gestión Vehicular", href: "HomeGestion.html" },
            { label: "Ver Vehículos", href: "Vehiculos.html" },
            { label: "Gestionar Vehículo", href: "GestionarVehiculo.html" },
            { label: "Ver Accesos", href: "Accesos.html" }
        ],
        Seguridad: [
            { label: "Validar Acceso", href: "check.html" },
            { label: "Ver Accesos", href: "Accesos.html" }
        ],
        usuario: [
            { label: "Mis Vehículos", href: "Home.html" },
            { label: "Registrar un Vehiculo", href: "regVehiculo.html" },
            { label: "Ver mis solicitudes", href: "MisSolicitudes.html" },
            { label: "Ver mis accesos", href: "MisAccesos.html" }
        ]
    };

    const ETIQUETA_ROL = {
        Admin: "Administrador",
        Gestion: "Gestión",
        Seguridad: "Seguridad",
        usuario: "Usuario"
    };

    function obtenerPaginaActual() {
        const ruta = window.location.pathname || "";
        const partes = ruta.split("/");
        return (partes[partes.length - 1] || "").toLowerCase();
    }

    function crearBotonCyber(texto, onClick, esActivo = false, id = "") {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = esActivo
            ? "btn-cyber btn-sidebar btn-sidebar-activo"
            : "btn-cyber btn-sidebar";
        if (id) btn.id = id;
        btn.textContent = texto;

        const border = document.createElement("span");
        border.className = "btn-cyber-border";
        btn.appendChild(border);

        btn.addEventListener("click", onClick);
        return btn;
    }

    async function cerrarSesion() {
        const baseUrl = typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "";
        try {
            await fetch(`${baseUrl}/api/logout`, {
                method: "POST",
                credentials: "include"
            });
        } catch (err) {
            console.error("Error cerrando sesión en el servidor:", err);
        } finally {
            sessionStorage.removeItem("rolUsuario");
            sessionStorage.removeItem("origenVehiculos");
            sessionStorage.removeItem("origenAccesos");
            window.location.href = "login.html";
        }
    }

    function renderizarSidebar(aside, rol) {
        const opciones = SIDEBAR_POR_ROL[rol];
        if (!aside || !opciones) return;

        aside.innerHTML = "";

        const titulo = document.createElement("h2");
        titulo.textContent = "OPCIONES";
        aside.appendChild(titulo);

        const badgeRol = document.createElement("p");
        badgeRol.className = "sidebar-rol-badge";
        badgeRol.textContent = ETIQUETA_ROL[rol] || rol;
        aside.appendChild(badgeRol);

        const paginaActual = obtenerPaginaActual();

        opciones.forEach((item) => {
            const esActivo = paginaActual === item.href.toLowerCase();
            const btn = crearBotonCyber(
                item.label,
                () => {
                    if (!esActivo) {
                        window.location.href = item.href;
                    }
                },
                esActivo
            );
            aside.appendChild(btn);
        });

        aside.appendChild(crearBotonCyber("Cerrar Sesión", cerrarSesion, false, "btnCerrarSesion"));
    }

    document.addEventListener("DOMContentLoaded", async () => {
        const aside = document.querySelector("aside.sidebar-derecho");
        if (!aside) return;

        const rolCache = sessionStorage.getItem("rolUsuario");
        if (rolCache && SIDEBAR_POR_ROL[rolCache]) {
            renderizarSidebar(aside, rolCache);
        }

        const baseUrl = typeof API_BASE_URL !== "undefined" ? API_BASE_URL : "";
        try {
            const res = await fetch(`${baseUrl}/api/perfil`, {
                method: "GET",
                credentials: "include"
            });

            if (res.status === 401) {
                sessionStorage.removeItem("rolUsuario");
                window.location.href = "login.html";
                return;
            }

            if (!res.ok) return;

            const perfil = await res.json();
            if (perfil && perfil.rol && SIDEBAR_POR_ROL[perfil.rol]) {
                if (perfil.rol !== rolCache || aside.children.length === 0) {
                    sessionStorage.setItem("rolUsuario", perfil.rol);
                    renderizarSidebar(aside, perfil.rol);
                }
            }
        } catch (err) {
            console.error("No se pudo verificar el rol del usuario:", err);
        }
    });
})();
