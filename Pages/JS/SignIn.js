document.getElementById("Registro").addEventListener("submit", async function (e) {
    e.preventDefault(); 

    const submitBtn = e.target.querySelector('button[type="submit"]');
    const mensaje = document.getElementById("mensaje");
    mensaje.textContent = "Registrando...";
    if (submitBtn) submitBtn.disabled = true;

    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());

    if (typeof data.RFC === "string" && data.RFC.trim() === "") {
        data.RFC = null;
    }

    Object.keys(data).forEach(key => {
        if (typeof data[key] === "string" && key !== "email" && key !== "password") {
            data[key] = data[key].trim().toUpperCase();
        }
    });

    if (typeof data.email === "string") {
        data.email = data.email.trim();
    }
    
    const nombresArray = data.nombres.trim().split(/\s+/);
    
    data.primerNombre = nombresArray[0];
    
    data.segundoNombre = nombresArray.length > 1 ? nombresArray.slice(1).join(" ") : null;
    
    delete data.nombres;

    try {
        const res = await fetch(`${API_BASE_URL}/api/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data) 
        });

        if (!res.ok) {
            const errText = await res.text();
            mensaje.textContent = "Error al registrar: " + errText;
            if (submitBtn) submitBtn.disabled = false;
            return;
        }

        mensaje.textContent = "Registro exitoso. Enviando correo de verificación...";

        try {
            const resVerificacion = await fetch(`${API_BASE_URL}/resendConfirmationEmail`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ Email: data.email })
            });

            if (resVerificacion.ok) {
                mensaje.textContent = "¡Registro exitoso! Tu cuenta debe ser verificada. Revisa tu correo electrónico para confirmarla. Redirigiendo al login...";
            } else {
                mensaje.textContent = "¡Registro exitoso! Tu cuenta debe ser verificada antes de iniciar sesión, pero no se pudo enviar el correo automáticamente. Redirigiendo al login...";
            }
        } catch {
            mensaje.textContent = "¡Registro exitoso! Tu cuenta debe ser verificada antes de iniciar sesión, pero ocurrió un error al enviar el correo. Redirigiendo al login...";
        }

        setTimeout(() => {
            window.location.href = "login.html";
        }, 2500);

    } catch (err) {
        mensaje.textContent = "Error de red: " + err.message;
        if (submitBtn) submitBtn.disabled = false;
    }
});
function redirectLogin()
{
    window.location.replace("login.html");
}