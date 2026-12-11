using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using DTOs;
[ApiController]
[Route("/[controller]")]
public class LoginController:ControllerBase
{
    private readonly UserManager<IdentityUser> userManager;
    private readonly SignInManager<IdentityUser> signInManager;
    private readonly JwtService jwtService;

    public LoginController(UserManager<IdentityUser> userManager,
    SignInManager<IdentityUser> signInManager, JwtService jwtService)
    {
        this.userManager=userManager;
        this.signInManager=signInManager;
        this.jwtService=jwtService;
    }
        [HttpPost("/api/login")]
    public async Task<IActionResult> loginJwt([FromBody] AccountDTO account)
    {
        try
        {
            var user = await userManager.FindByEmailAsync(account.Email);
            if (user is null)
                return Unauthorized(new
                {
                    mensaje="Credencial no valida",
                    clave="emailInvalido"
                });
            
            var response = await signInManager.CheckPasswordSignInAsync(user, account.Password, lockoutOnFailure: false);
            if (!response.Succeeded)
                return Unauthorized(new{mensaje="Contraseña incorrecta.",clave="emailInvalido"});
            if(!await userManager.IsEmailConfirmedAsync(user))
                return Unauthorized(new
                {
                    mensaje="Tu Correo debe ser verificado para iniciar sesion",
                    clave="sinVerificacion"
                });
            var token = await jwtService.createJwt(user);
            var cookieOption = new CookieOptions
            {
                HttpOnly = true,
                Secure = false,
                SameSite = SameSiteMode.Strict,
                Expires = DateTime.UtcNow.AddHours(1)
            };
            Response.Cookies.Append("jwtToken", token, cookieOption);

            // 1. Obtenemos los roles del usuario desde ASP.NET Identity
            var roles = await userManager.GetRolesAsync(user);

            // 2. Evaluamos por jerarquía qué vista y rol principal le corresponde
            string rolPrincipal = "usuario";
            string rutaDestino = "/Pages/HTML/Home.html"; // Usuario estándar por defecto

            if (roles.Contains("Admin"))
            {
                rolPrincipal = "Admin";
                rutaDestino = "/Pages/HTML/HomeAdmin.html";
            }
            else if (roles.Contains("Gestion"))
            {
                rolPrincipal = "Gestion";
                rutaDestino = "/Pages/HTML/HomeGestion.html";
            }
            else if (roles.Contains("Seguridad"))
            {
                rolPrincipal = "Seguridad";
                rutaDestino = "/Pages/HTML/check.html";
            }

            // 3. Devolvemos la ruta y el rol principal en formato JSON
            return Ok(new { ruta = rutaDestino, rol = rolPrincipal });
        }
        catch (Exception ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpGet("/api/perfil")]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme)]
    public IActionResult ObtenerPerfil()
    {
        string rolPrincipal = "usuario";
        if (User.IsInRole("Admin"))
            rolPrincipal = "Admin";
        else if (User.IsInRole("Gestion"))
            rolPrincipal = "Gestion";
        else if (User.IsInRole("Seguridad"))
            rolPrincipal = "Seguridad";

        return Ok(new
        {
            correo = User.Identity?.Name,
            rol = rolPrincipal
        });
    }

    [HttpPost("/api/logout")]
    public IActionResult Logout()
    {
        Response.Cookies.Delete("jwtToken");
        return Ok();
    }
}