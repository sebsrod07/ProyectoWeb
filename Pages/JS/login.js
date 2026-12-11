document.getElementById("loginForm").addEventListener("submit", async function (e) {
    e.preventDefault();
    const mensaje = document.getElementById("mensaje");
    mensaje.textContent = "Enviando…";

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    try {
        const res = await fetch(`${API_BASE_URL}/api/login`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email, password: password })
        });

        if (!res.ok) {
            const errText = await res.json();
            mensaje.textContent = errText.mensaje || "No se pudo iniciar sesión.";
            if(errText.clave=="sinVerificacion")
            {
                setTimeout(() => {
                    window.location.href = "enviarVerificacion.html";
                }, 1500);
            }
            return;
        }

        const data = await res.json();
        if (data.rol) {
            sessionStorage.setItem("rolUsuario", data.rol);
        }
        window.location.href = data.ruta;
        
    } catch (err) {
        mensaje.textContent = "Error de red: " + err.message;
    }
});

function redirectCreateAccount() {
    window.location.replace("SignIn.html");
}