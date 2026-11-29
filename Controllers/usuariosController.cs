using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using DTOs;
using Contextos;
using Microsoft.EntityFrameworkCore;
[ApiController]
[Route("/[controller]")]
public class UsuariosController:ControllerBase
{
    private readonly UserManager<IdentityUser> userManager;
    private readonly SignInManager<IdentityUser> signInManager;
    private readonly JwtService jwtService;
    private readonly DbProyectoWebContext dbD;
    protected readonly IConfiguration config;
    public UsuariosController(UserManager<IdentityUser> userManager,
    SignInManager<IdentityUser> signInManager, JwtService jwtService, DbProyectoWebContext _dbd, IConfiguration _config)
    {
        this.userManager=userManager;
        this.signInManager=signInManager;
        this.jwtService=jwtService;
        dbD = _dbd;
        config = _config;
    }
    [HttpGet("")]
    [Authorize(AuthenticationSchemes =JwtBearerDefaults.AuthenticationScheme, Roles ="Admin")]
    public async Task<IActionResult> getUsuarios(string? mail, string? curp)
    {
        try
        {
            var query = dbD.VerUsuarios.AsQueryable();
            if(!string.IsNullOrEmpty(mail))
                query=query.Where(U=>U.Correo==mail);
            if(!string.IsNullOrEmpty(curp))
                query=query.Where(U=>U.Curp==curp);
            var usuarios = await query.ToListAsync();
            if (usuarios.Count == 0)
                return NoContent();

            var resultado = new List<object>(usuarios.Count);
            foreach (var u in usuarios)
            {
                var identityUser = await userManager.FindByEmailAsync(u.Correo);
                var roles = identityUser is not null
                    ? await userManager.GetRolesAsync(identityUser)
                    : new List<string>();

                resultado.Add(new
                {
                    u.Curp,
                    u.Correo,
                    u.NombreCompleto,
                    u.Rfc,
                    Rol = roles.Count > 0 ? string.Join(", ", roles) : "Sin rol"
                });
            }

            return Ok(resultado);
        }
        catch (Exception ex)
        {
            return BadRequest(ex.InnerException != null ? ex.InnerException.Message : ex.Message);
            
        }
        
    }

}