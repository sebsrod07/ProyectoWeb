document.getElementById("verificacionForm").addEventListener("submit", async function (e) {
    e.preventDefault();

    const mensaje = document.getElementById("mensaje");
    const btnEnviar = document.getElementById("btnEnviar");
    const email = document.getElementById("email").value.trim();

    if (!email) {
        mensaje.textContent = "Por favor, ingresa un correo válido.";
        return;
    }

    mensaje.textContent = "Enviando…";
    btnEnviar.disabled = true;

    try {
        const res = await fetch(`${API_BASE_URL}/resendConfirmationEmail`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ Email: email })
        });

        if (!res.ok) {
            const errText = await res.text();
            let detalle = "No se pudo enviar el correo de verificación.";
            if (errText) {
                try {
                    const errJson = JSON.parse(errText);
                    detalle = errJson.mensaje || errJson.title || errJson.detail || errText;
                } catch {
                    detalle = errText;
                }
            }
            mensaje.textContent = detalle;
            return;
        }

        mensaje.textContent = "Correo de verificación enviado. Revisa tu bandeja de entrada o carpeta de spam.";
    } catch (err) {
        mensaje.textContent = "Error de red: " + err.message;
    } finally {
        btnEnviar.disabled = false;
    }
});
