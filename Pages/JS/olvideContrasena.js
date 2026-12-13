document.getElementById("forgotPasswordForm").addEventListener("submit", async function (e) {
    e.preventDefault();

    const mensaje = document.getElementById("mensaje");
    const btnEnviar = document.getElementById("btnEnviarCodigo");
    const btnIrRestablecer = document.getElementById("btnIrRestablecer");
    const email = document.getElementById("email").value.trim();

    if (!email) {
        mensaje.textContent = "Por favor, ingresa un correo válido.";
        return;
    }

    mensaje.textContent = "Enviando código de recuperación…";
    btnEnviar.disabled = true;

    try {
        const res = await fetch("/forgotPassword", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email: email })
        });

        if (!res.ok) {
            const errText = await res.text();
            mensaje.textContent = extraerErroresIdentity(errText, "No se pudo procesar la solicitud.");
            return;
        }

        mensaje.textContent = "Si tu correo está registrado, enviamos un código de recuperación. Revisa tu bandeja de entrada o carpeta de spam.";
        if (btnIrRestablecer) {
            btnIrRestablecer.onclick = () => {
                window.location.href = `restablecerContrasena.html?email=${encodeURIComponent(email)}`;
            };
        }
    } catch (err) {
        mensaje.textContent = "Error de red: " + err.message;
    } finally {
        btnEnviar.disabled = false;
    }
});

function extraerErroresIdentity(rawText, fallback) {
    if (!rawText) return fallback;
    try {
        const json = JSON.parse(rawText);
        if (json.errors && typeof json.errors === "object") {
            const lista = Object.values(json.errors).flat();
            if (lista.length > 0) return lista.join("\n");
        }
        return json.mensaje || json.title || json.detail || rawText;
    } catch {
        return rawText;
    }
}
