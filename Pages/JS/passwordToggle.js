document.addEventListener("DOMContentLoaded", () => {
    const botones = document.querySelectorAll(".btn-toggle-password[data-target]");

    botones.forEach((boton) => {
        boton.addEventListener("click", () => {
            const input = document.getElementById(boton.dataset.target);
            if (!input) return;

            const mostrar = input.type === "password";
            input.type = mostrar ? "text" : "password";

            const iconoAbierto = boton.querySelector(".icon-eye-open");
            const iconoCerrado = boton.querySelector(".icon-eye-closed");

            if (iconoAbierto) iconoAbierto.style.display = mostrar ? "none" : "block";
            if (iconoCerrado) iconoCerrado.style.display = mostrar ? "block" : "none";

            boton.setAttribute("aria-pressed", String(mostrar));
            boton.setAttribute("aria-label", mostrar ? "Ocultar contraseña" : "Mostrar contraseña");
        });
    });
});

