using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Contextos;
using DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.DataProtection;
using System.Text.RegularExpressions;
[ApiController]
[Route("[controller]")]
public class IngresosController:ControllerBase
{
    
    private readonly DbProyectoWebContext dbD;
    private readonly IDataProtector _protector;
    protected readonly IConfiguration config;

    public IngresosController( DbProyectoWebContext _dbd, IConfiguration _config, IDataProtectionProvider DP)
    {
        dbD=_dbd;
        config=_config;   
        _protector=DP.CreateProtector("QRAccesoVehicular");
    }
    [HttpGet]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles = "Admin,Gestion,Seguridad")]
    public async Task<IActionResult> GetIngresos([FromQuery] string? fecha, [FromQuery] string? curp)
    {
        try
        {
            var query = dbD.VerIngresos.AsQueryable();

            if (!string.IsNullOrWhiteSpace(fecha))
            {
                if (!DateOnly.TryParseExact(fecha.Trim(), "yyyy-MM-dd", out DateOnly fechaValida))
                {
                    throw new FormatException("Formato de fecha inválido. Usa el formato YYYY-MM-DD (ej. 2026-11-28).");
                }

                query = query.Where(i => i.FechaSalida == fechaValida);
            }

            if (!string.IsNullOrWhiteSpace(curp))
            {
                
                string patronCurp = @"^[A-Z]{1}[AEIOUX]{1}[A-Z]{2}[0-9]{2}(0[1-9]|1[0-2])(0[1-9]|1[0-9]|2[0-9]|3[0-1])[HMX]{1}(AS|BC|BS|CC|CS|CH|CL|CM|DF|DG|GT|GR|HG|JC|MC|MN|MS|NT|NL|OC|PL|QT|QR|SP|SL|SR|TC|TS|TL|VZ|YN|ZS|NE)[B-DF-HJ-NP-TV-Z]{3}[0-9A-Z]{1}[0-9]{1}$";

                if (!Regex.IsMatch(curp.ToUpper(), patronCurp, RegexOptions.IgnoreCase))
                {
                    throw new FormatException("El CURP ingresado no es válido, ingrese un CURP válido.");
                }

                var propietario = await dbD.Propietarios
                    .FirstOrDefaultAsync(p => p.CurpPropietario == curp.ToUpper());

                if (propietario is null)
                {
                    return NotFound("El CURP ingresado no está registrado en la aplicación.");
                }

                query = query.Where(i => i.Curp == curp.ToUpper());
            }

            var ingresos = await query.ToListAsync();

            if (ingresos.Count == 0)
                return NoContent();

            return Ok(ingresos);
        }
        catch (FormatException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            return BadRequest(ex.InnerException is null ? ex.Message : ex.InnerException.Message);
        }
    }
    [HttpGet("usuario")]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles ="usuario")]
    public async Task<IActionResult> getUsuarioIngresos([FromQuery] string? fecha)
    {
        try
        {
            
            var correo = User.Identity?.Name;

            if (string.IsNullOrEmpty(correo))
                return Unauthorized("El token no contiene la información del usuario.");

            var propietario = await dbD.Propietarios
                .FirstOrDefaultAsync(p => p.CorreoPropietario == correo); 

            if (propietario is null)
                return NotFound("No tienes un perfil de propietario vinculado.");

            var query = dbD.VerIngresos
                .Where(i => i.Curp == propietario.CurpPropietario)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(fecha))
            {
                if (!DateOnly.TryParseExact(fecha.Trim(), "yyyy-MM-dd", out DateOnly fechaValida))
                    throw new FormatException("Formato de fecha inválido. Usa el formato YYYY-MM-DD.");

                query = query.Where(i => i.FechaSalida == fechaValida);
            }

            var misIngresos = await query.ToListAsync();

            if (misIngresos.Count == 0)
                return NoContent();
            return Ok(misIngresos);
        }
        catch (FormatException ex)
        {
            return BadRequest(ex.Message);
        }
        catch (Exception ex)
        {
            return BadRequest(ex.InnerException is null ? ex.Message : ex.InnerException.Message);
        }
    }
    [HttpGet("/generar-acceso")]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles ="usuario")] 
    public async Task<IActionResult> GenerarCodigoAcceso(string placa)
    {
        var correo = User.Identity?.Name;

        var vehiculo = await dbD.VerVehiculosPropietarios.FirstOrDefaultAsync(v=>v.Placas==placa &&v.Correo==correo);
        if (vehiculo == null) return Unauthorized();
        string infoVital = $"{placa}|{correo}|{DateTime.UtcNow:O}";
        string codigoEncriptado = _protector.Protect(infoVital);
        return Ok(new { codigoSeguro = codigoEncriptado });
    }
    [HttpPost("/validar-acceso")]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles ="Seguridad")] // ESTO ES VITAL: Solo el rol de seguridad tiene acceso
    public async Task<IActionResult> ValidarAcceso([FromBody] string codigoEscaneado)
    {
        try
        {
            var correo = User.Identity?.Name;
            if (string.IsNullOrEmpty(correo))
                return Unauthorized("El token no contiene la información del usuario.");
            var CURP = await dbD.VerTrabajadores
                        .Where(p => p.Correo == correo)
                        .Select(a => a.Curp)
                        .FirstOrDefaultAsync();
            string infoDesencriptada = _protector.Unprotect(codigoEscaneado);
            var partes = infoDesencriptada.Split('|');
            var placa = partes[0];
            var propietario = partes[1];
            var fechaGeneracion = DateTime.Parse(partes[2]).ToUniversalTime();
            if ((DateTime.UtcNow - fechaGeneracion).TotalMinutes > 15)
            {
                return BadRequest("El código de acceso ha expirado. Genere uno nuevo.");
            }
            await dbD.Database.ExecuteSqlInterpolatedAsync(@$"
            EXEC crearIngreso @placa = {placa},
            @mailConductor={propietario},
            @curpA={CURP}");
            await dbD.SaveChangesAsync();
            return Ok("Acceso Creado Correctamente");
        }   
        catch (System.Security.Cryptography.CryptographicException)
        {
            return BadRequest("Código de acceso inválido o corrupto.");
        }
        catch(Exception ex)
        {
            return BadRequest(ex.InnerException!=null? ex.InnerException.Message:ex.Message);
        }
    }
}