document.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const emailParam = params.get("email");
    const inputEmail = document.getElementById("email");
    if (emailParam && inputEmail) {
        inputEmail.value = emailParam.trim();
    }
});

document.getElementById("resetPasswordForm").addEventListener("submit", async function (e) {
    e.preventDefault();

    const mensaje = document.getElementById("mensaje");
    const btnRestablecer = document.getElementById("btnRestablecer");
    const email = document.getElementById("email").value.trim();
    const resetCode = document.getElementById("resetCode").value.trim();
    const newPassword = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (!email || !resetCode || !newPassword) {
        mensaje.textContent = "Completa todos los campos requeridos.";
        return;
    }

    if (newPassword !== confirmPassword) {
        mensaje.textContent = "Las contraseñas no coinciden.";
        return;
    }

    mensaje.textContent = "Restableciendo contraseña…";
    btnRestablecer.disabled = true;

    try {
        const res = await fetch("/resetPassword", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                resetCode: resetCode,
                newPassword: newPassword
            })
        });

        if (!res.ok) {
            const errText = await res.text();
            mensaje.textContent = extraerErroresIdentity(errText, "No se pudo restablecer la contraseña.");
            btnRestablecer.disabled = false;
            return;
        }

        mensaje.textContent = "¡Contraseña restablecida correctamente! Redirigiendo al inicio de sesión...";
        setTimeout(() => {
            window.location.href = "login.html";
        }, 2000);
    } catch (err) {
        mensaje.textContent = "Error de red: " + err.message;
        btnRestablecer.disabled = false;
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
