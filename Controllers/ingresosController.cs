using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Contextos;
using DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Caching.Memory;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
[ApiController]
[Route("[controller]")]
public class IngresosController:ControllerBase
{
    private sealed record CodigoAccesoPendiente(string Placa, string CorreoPropietario, DateTime FechaGeneracionUtc);

    private readonly DbProyectoWebContext dbD;
    private readonly IDataProtector _protector;
    private readonly IMemoryCache _cache;
    protected readonly IConfiguration config;

    public IngresosController(DbProyectoWebContext _dbd, IConfiguration _config, IDataProtectionProvider DP, IMemoryCache cache)
    {
        dbD=_dbd;
        config=_config;   
        _protector=DP.CreateProtector("QRAccesoVehicular");
        _cache = cache;
    }

    private static string CacheKey(string codigo) => $"codigo_acceso_{codigo}";
    [HttpGet]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles = "Admin,Gestion,Seguridad")]
    public async Task<IActionResult> GetIngresos([FromQuery] string? fecha, [FromQuery] string? curp, [FromQuery] bool todo = false)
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
            else if (!todo)
            {
                var fechaInicioSemana = DateOnly.FromDateTime(DateTime.Now.AddDays(-7));
                query = query.Where(i => i.FechaSalida >= fechaInicioSemana);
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

            var ingresos = await query
                .OrderByDescending(i => i.FechaSalida)
                .ThenByDescending(i => i.HoraSalida)
                .ToListAsync();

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
    public async Task<IActionResult> getUsuarioIngresos([FromQuery] string? fecha, [FromQuery] bool todo = false)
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
            else if (!todo)
            {
                var fechaInicioSemana = DateOnly.FromDateTime(DateTime.Now.AddDays(-7));
                query = query.Where(i => i.FechaSalida >= fechaInicioSemana);
            }

            var misIngresos = await query
                .OrderByDescending(i => i.FechaSalida)
                .ThenByDescending(i => i.HoraSalida)
                .ToListAsync();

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
    [HttpGet("/codigoAcceso")]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles ="usuario")] 
    public async Task<IActionResult> GenerarCodigoAcceso(string placa)
    {
        var correo = User.Identity?.Name;
        if (string.IsNullOrEmpty(correo))
            return Unauthorized("El token no contiene la información del usuario.");

        var placaLimpia = placa?.Trim();
        if (string.IsNullOrEmpty(placaLimpia))
            return BadRequest("Debe proporcionar la placa del vehículo.");

        var vehiculo = await dbD.VerVehiculosPropietarios
            .FirstOrDefaultAsync(v => v.Placas.Trim() == placaLimpia && v.Correo == correo);
        if (vehiculo == null) return Unauthorized();

        string codigoCorto = string.Empty;
        for (int intento = 0; intento < 10; intento++)
        {
            string candidato = RandomNumberGenerator.GetInt32(100000, 1000000).ToString();
            if (!_cache.TryGetValue(CacheKey(candidato), out _))
            {
                codigoCorto = candidato;
                break;
            }
        }

        if (string.IsNullOrEmpty(codigoCorto))
            return StatusCode(500, "No se pudo generar un código disponible. Intente nuevamente.");

        var registroPendiente = new CodigoAccesoPendiente(vehiculo.Placas.Trim(), correo, DateTime.UtcNow);
        _cache.Set(CacheKey(codigoCorto), registroPendiente, TimeSpan.FromMinutes(15));

        return Ok(new { codigoSeguro = codigoCorto, codigo = codigoCorto, expiraEnMinutos = 5 });
    }

    [HttpGet("consultar/{codigo}")]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles = "Seguridad")]
    public async Task<IActionResult> ConsultarCodigoAcceso(string codigo)
    {
        var codigoLimpio = codigo?.Trim() ?? string.Empty;
        if (!Regex.IsMatch(codigoLimpio, @"^\d{4,6}$"))
            return BadRequest("El código debe contener entre 4 y 6 dígitos numéricos.");

        if (!_cache.TryGetValue(CacheKey(codigoLimpio), out CodigoAccesoPendiente? pendiente) || pendiente is null)
            return NotFound("El código de acceso no existe o ha expirado.");

        if ((DateTime.UtcNow - pendiente.FechaGeneracionUtc).TotalMinutes > 15)
        {
            _cache.Remove(CacheKey(codigoLimpio));
            return BadRequest("El código de acceso ha expirado. Genere uno nuevo.");
        }

        var vehiculo = await dbD.VerVehiculosPropietarios
            .FirstOrDefaultAsync(v => v.Placas.Trim() == pendiente.Placa && v.Correo == pendiente.CorreoPropietario);

        if (vehiculo is null)
            return NotFound("No se encontró información del vehículo asociado a este código.");

        return Ok(new
        {
            codigo = codigoLimpio,
            placas = vehiculo.Placas.Trim(),
            vehiculo.Descripcion,
            vehiculo.Tipo,
            vehiculo.NumeroSerie,
            estatus = vehiculo.Estatus.Trim(),
            vehiculo.NombreCompleto,
            vehiculo.Curp,
            vehiculo.Correo,
            fechaGeneracionUtc = pendiente.FechaGeneracionUtc
        });
    }

    [HttpDelete("codigo/{codigo}")]
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme, Roles = "Seguridad")]
    public IActionResult RechazarCodigoAcceso(string codigo)
    {
        var codigoLimpio = codigo?.Trim() ?? string.Empty;
        if (!Regex.IsMatch(codigoLimpio, @"^\d{4,6}$"))
            return BadRequest("El código debe contener entre 4 y 6 dígitos numéricos.");

        _cache.Remove(CacheKey(codigoLimpio));
        return Ok("Acceso rechazado. No se registró la salida.");
    }

    [HttpPost()]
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
            if (string.IsNullOrEmpty(CURP))
                return BadRequest("No se encontró el CURP del elemento de seguridad.");

            var codigoLimpio = codigoEscaneado?.Trim() ?? string.Empty;
            if (!Regex.IsMatch(codigoLimpio, @"^\d{4,6}$"))
                return BadRequest("El código debe contener entre 4 y 6 dígitos numéricos.");

            if (!_cache.TryGetValue(CacheKey(codigoLimpio), out CodigoAccesoPendiente? pendiente) || pendiente is null)
                return BadRequest("El código de acceso no existe o ha expirado.");

            if ((DateTime.UtcNow - pendiente.FechaGeneracionUtc).TotalMinutes > 15)
            {
                _cache.Remove(CacheKey(codigoLimpio));
                return BadRequest("El código de acceso ha expirado. Genere uno nuevo.");
            }

            await dbD.Database.ExecuteSqlInterpolatedAsync(@$"
            EXEC crearIngreso @placa = {pendiente.Placa},
            @mailConductor={pendiente.CorreoPropietario},
            @curpA={CURP}");
            await dbD.SaveChangesAsync();

            _cache.Remove(CacheKey(codigoLimpio));
            return Created();
        }   
        catch (System.Security.Cryptography.CryptographicException)
        {
            return Unauthorized("Código de acceso inválido o corrupto.");
        }
        catch(Exception ex)
        {
            return BadRequest(ex.InnerException!=null? ex.InnerException.Message:ex.Message);
        }
    }
}